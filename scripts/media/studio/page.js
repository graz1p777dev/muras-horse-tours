/** Runs in Chrome: draws every frame of the new scenes with WebGL and hands the pixels back. */
import { COPY, LANDING, LAYER, PLATE, SPIN, STAIN, VINE, VINE_VERTEX, camp } from "./shaders.js";
import { growVine, throwSoil } from "./vine.js";

const [W, H] = [2560, 1440];
const IMPACT = 118;
const HELD = 172;

const image = async (url) => {
  const picture = new Image();
  picture.src = url;
  await picture.decode();
  return picture;
};
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (t) => Math.min(1, Math.max(0, t));

export async function prepare({ track, border, campCode }) {
  const canvas = new OffscreenCanvas(W, H);
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  gl.getExtension("EXT_color_buffer_float");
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
    gl.bindAttribLocation(made, 0, vertex === plain ? "corner" : "place");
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
    copy: program(plain, COPY),
    plate: program(plain, PLATE),
    spin: program(plain, SPIN),
    vine: program(VINE_VERTEX, VINE),
    layer: program(plain, LAYER),
    landing: program(plain, LANDING),
    stain: program(plain, STAIN),
    camp: program(plain, camp(campCode)),
  };
  const [arrowPicture, vinePicture, countryPicture, lakePicture, campPicture, flagsPicture] = await Promise.all(
    ["media/stills/arrow.png", "media/stills/vine.png", "media/stills/map-country.jpg", "media/stills/map-lake.jpg", "media/stills/camp.jpg", "public/media/images/flags.webp"].map((file) => image(`/${file}`)),
  );
  // The leaves were cut from a magenta backdrop; a rest of it would show on their edges.
  const vineClean = new OffscreenCanvas(756, 1344);
  const cleaner = vineClean.getContext("2d");
  cleaner.drawImage(vinePicture, 0, 0);
  const leafy = cleaner.getImageData(0, 0, 756, 1344);
  for (let i = 0; i < leafy.data.length; i += 4) {
    if (Math.abs(((i / 4) % 756) - 378) < 14) continue;
    leafy.data[i] = Math.min(leafy.data[i], leafy.data[i + 1] * 1.02);
    leafy.data[i + 2] = Math.min(leafy.data[i + 2], leafy.data[i + 1] * 0.55);
    if (leafy.data[i + 3] < 130) leafy.data[i + 3] = 0;
  }
  cleaner.putImageData(leafy, 0, 0);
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
    arrow: texture(arrowPicture),
    vine: texture(vineClean),
    country: texture(countryPicture),
    lake: texture(lakePicture),
    camp: texture(campPicture),
    flags: texture(flagsPicture),
    shape: texture(shape),
    source: texture(null, false),
    bits: texture(null, false),
  };
  const [first, second, step] = [target(), target(), target()];
  const sum = target(gl.RGBA16F);

  const square = gl.createVertexArray();
  gl.bindVertexArray(square);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ribbon = gl.createVertexArray();
  gl.bindVertexArray(ribbon);
  const knots = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, knots);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, W, H);

  const apply = (made, into, values, textures) => {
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
  };
  const fill = (made, into, values, textures) => {
    apply(made, into, values, textures);
    gl.bindVertexArray(square);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const blended = (draw, ...mode) => {
    gl.enable(gl.BLEND);
    gl.blendFunc(...mode);
    draw();
    gl.disable(gl.BLEND);
  };

  const forestAt = (frame) => track.forest[Math.round(frame) - track.first];
  const placed = (arrow) => ({ arrow: [arrow.x, arrow.y, arrow.dx, arrow.dy], arrowLength: arrow.length });
  const vine = growVine((frame) => {
    const low = Math.floor(frame);
    const [a, b] = [track.forest[low - track.first], track.forest[Math.min(track.forest.length - 1, low + 1 - track.first)]];
    return { ...a, x: a.x + (b.x - a.x) * (frame - low), length: a.length + (b.length - a.length) * (frame - low) };
  });

  // Turns of the arrow: it leaves the bow side on, gathers speed and keeps it until it meets the ground.
  const angles = [0];
  for (let i = 1; i < 620; i++) angles.push(angles[i - 1] + 0.172 * clamp((i - 4) / 46) ** 1.4);
  const spin = (since) => ({ angle: angles[since], turn: (angles[since + 1] - angles[since]) * 0.7, time: since / 60 });

  const sheet = new OffscreenCanvas(W, H);
  const brush = sheet.getContext("2d");
  const loose = (draw) => {
    brush.clearRect(0, 0, W, H);
    draw(brush);
    gl.bindTexture(gl.TEXTURE_2D, pictures.bits);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  };

  const scenes = {
    "eye-to-arrow"(frame) {
      const arrow = forestAt(Math.max(track.first, frame));
      const amount = clamp((frame - 200) / 8);
      if (frame < track.first || !amount) return fill(programs.copy, first, {}, { source: pictures.source });
      fill(programs.plate, first, { ...placed(arrow), amount }, { source: pictures.source });
      const parts = vine.parts(frame);
      if (parts.length) {
        loose((context) => vine.leaves(frame, context, vineClean));
        gl.bindFramebuffer(gl.FRAMEBUFFER, sum.buffer);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const exposures = 8;
        for (let i = 0; i < exposures; i++) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, step.buffer);
          gl.clear(gl.COLOR_BUFFER_BIT);
          const shift = [-vine.speed * 0.6 * (i / (exposures - 1) - 0.5), 0];
          for (const { side, points } of parts) {
            apply(programs.vine, step, { shift, side, cut: vine.cut }, { vine: pictures.vine });
            gl.bindVertexArray(ribbon);
            gl.bindBuffer(gl.ARRAY_BUFFER, knots);
            gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
            blended(() => gl.drawArrays(gl.TRIANGLE_STRIP, 0, points.length / 4), gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          }
          blended(() => fill(programs.layer, step, { amount: 1, shift }, { source: pictures.bits }), gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          blended(() => fill(programs.layer, sum, { amount: 1 / exposures, shift: [0, 0] }, { source: step.texture }), gl.ONE, gl.ONE);
        }
        blended(() => fill(programs.layer, first, { amount: 1, shift: [0, 0] }, { source: sum.texture }), gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      blended(() => fill(programs.spin, first, { ...placed(arrow), ...spin(frame - 200), amount }, { cutout: pictures.arrow }), gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },

    "arrow-to-map"(frame) {
      const flying = track.meadow[frame];
      const amount = 1 - clamp((frame - 101) / 9);
      const landed = track.landed[Math.min(HELD, frame)];
      if (flying && amount) {
        fill(programs.plate, first, { ...placed(flying), amount }, { source: pictures.source });
        blended(() => fill(programs.spin, first, { ...placed(flying), ...spin(278 + frame), amount }, { cutout: pictures.arrow }), gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        return;
      }
      if (frame < IMPACT) return fill(programs.copy, first, {}, { source: pictures.source });
      const since = frame - IMPACT;
      const tip = [landed.x + landed.dx * landed.length, landed.y + landed.dy * landed.length];
      loose((context) => throwSoil(context, tip, since));
      const calm = clamp((frame - HELD + 25) / 50);
      if (frame < 150) return fill(programs.landing, first, { ...placed(landed), since, time: frame / 60, calm }, { source: pictures.source, bits: pictures.bits });
      if (frame < 296) fill(programs.landing, second, { ...placed(landed), since, time: frame / 60, calm }, { source: pictures.source, bits: pictures.bits });
      // From the whole country down to the lake.
      const travel = ease(clamp((frame - 392) / 116));
      const zoom = (1 + 0.05 * clamp((frame - 300) / 92)) * (11.936 / 1.05) ** travel;
      const song = [0.53422, 0.40153];
      const seen = [0, 1].map((i) => 0.5 + (song[i] - 0.5) * (zoom < 1.051 ? zoom : 1.05) * (1 - ease(clamp(travel * 1.25))));
      const view = [...song.map((value, i) => value - (seen[i] - 0.5) / zoom), zoom];
      fill(programs.stain, first, { ...placed(landed), frame, view }, { source: second.texture, country: pictures.country, lake: pictures.lake, shape: pictures.shape });
    },

    "song-kol"(frame, length) {
      const time = track.flagsAtEnd - (length - 1 - frame) / 60;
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
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, footage);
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
