/** Runs in Chrome: draws every frame of the new scenes with WebGL and hands the pixels back. */
import { RIDE, STAIN, camp } from "./shaders.js";

const [W, H] = [2560, 1440];
/** Frame of eye-to-map in which the pupil begins to run, and the lead of the map over the frame count. */
const SPILL = 90;
const MAP = 100;

const image = async (url) => {
  const picture = new Image();
  picture.src = url;
  await picture.decode();
  return picture;
};
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (t) => Math.min(1, Math.max(0, t));

export async function prepare({ cameras, split, flagsAtEnd, border, campCode }) {
  const canvas = new OffscreenCanvas(W, H);
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  const plain = "#version 300 es\nin vec2 corner; void main() { gl_Position = vec4(corner, 0, 1); }";

  const program = (vertex, fragment) => {
    const made = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(made, shader);
    }
    gl.bindAttribLocation(made, 0, "corner");
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
    return made;
  };
  const texture = (source, mips = true) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return made;
  };
  const target = (format = gl.RGBA8) => {
    const made = texture(null, false);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, W, H);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
    return { texture: made, buffer };
  };

  const programs = {
    ride: program(plain, RIDE),
    stain: program(plain, STAIN),
    camp: program(plain, camp(campCode)),
  };
  const [countryPicture, lakePicture, campPicture, flagsPicture] = await Promise.all(
    ["media/stills/map-country.jpg", "media/stills/map-lake.jpg", "media/stills/camp.jpg", "public/media/images/flags.webp"].map((file) => image(`/${file}`)),
  );
  // The border once sharp and once with a wide soft edge, so the paint knows how far it is from the country.
  const shape = new OffscreenCanvas(1920, 1080);
  const pen = shape.getContext("2d");
  const outline = new Path2D(border);
  const paint = (style, filter) => {
    pen.save();
    pen.globalCompositeOperation = "lighter";
    pen.filter = filter;
    pen.scale(0.5, 0.5);
    pen.fillStyle = style;
    pen.fill(outline, "evenodd");
    pen.restore();
  };
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, 1920, 1080);
  paint("#f00", "blur(1px)");
  paint("#0f0", "blur(90px)");

  const pictures = {
    country: texture(countryPicture),
    lake: texture(lakePicture),
    camp: texture(campPicture),
    flags: texture(flagsPicture),
    shape: texture(shape),
    source: texture(null, false),
  };
  const [first, second] = [target(), target()];

  const square = gl.createVertexArray();
  gl.bindVertexArray(square);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, W, H);

  const fill = (made, into, values, textures) => {
    gl.useProgram(made);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into.buffer);
    Object.entries(textures).forEach(([name, item], unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, item);
      gl.uniform1i(gl.getUniformLocation(made, name), unit);
    });
    for (const [name, value] of Object.entries(values)) {
      const list = [value].flat();
      gl[`uniform${list.length}f`](gl.getUniformLocation(made, name), ...list);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const scenes = {
    "muras-horse"(frame) {
      fill(programs.ride, first, cameras[frame], { source: pictures.source });
    },

    "eye-to-map"(index) {
      const camera = cameras[Math.min(cameras.length - 1, split + index)];
      const frame = index + MAP;
      if (index < SPILL) return fill(programs.ride, first, camera, { source: pictures.source });
      if (index < SPILL + 90) fill(programs.ride, second, camera, { source: pictures.source });
      // From the whole country down to the lake.
      const travel = ease(clamp((frame - 392) / 116));
      const zoom = (1 + 0.05 * clamp((frame - 300) / 92)) * (11.936 / 1.05) ** travel;
      const song = [0.53422, 0.40153];
      const seen = [0, 1].map((i) => 0.5 + (song[i] - 0.5) * (zoom < 1.051 ? zoom : 1.05) * (1 - ease(clamp(travel * 1.25))));
      const view = [...song.map((value, i) => value - (seen[i] - 0.5) / zoom), zoom];
      fill(programs.stain, first, { pupil: [0.518 * W, 0.49 * H], spill: index - SPILL, frame, view }, { source: second.texture, country: pictures.country, lake: pictures.lake, shape: pictures.shape });
    },

    "song-kol"(frame, length) {
      const time = flagsAtEnd - (length - 1 - frame) / 60;
      fill(programs.camp, first, { frame, time: Math.max(0, time) }, { lake: pictures.lake, scene: pictures.camp, atlas: pictures.flags });
    },
  };

  const pixels = new Uint8Array(W * H * 4);
  return {
    /** @param {Uint8Array | null} footage null keeps the last frame */
    draw(scene, frame, length, footage) {
      if (footage) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, pictures.source);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 3840, 2160, 0, gl.RGBA, gl.UNSIGNED_BYTE, footage);
      }
      scenes[scene](frame, length);
      gl.bindFramebuffer(gl.FRAMEBUFFER, first.buffer);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const error = gl.getError();
      if (error) throw new Error(`WebGL ${error} in ${scene} ${frame}`);
      return pixels;
    },
  };
}
