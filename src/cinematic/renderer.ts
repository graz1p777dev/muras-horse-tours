import type { CoverTransform } from "@/types";
import { CAMP_GLSL } from "./flags";
import type { Decoded } from "./FrameStore";

type Source = Decoded | HTMLVideoElement;

export interface Picture {
  from: Source;
  to: Source;
  /** 0 = only `from`, 1 = only `to`. */
  blend: number;
  fit: CoverTransform;
  time: number;
  ambient: number;
  /** Speed felt while galloping or flying. */
  rush: number;
  /** Seconds the flags and the swing have been moving; null = they are already in the picture. */
  camp?: number | null;
}

export interface Renderer {
  /** Can draw the flags and the swing itself. */
  live: boolean;
  draw(picture: Picture): void;
  setMode(mode: number): void;
  setMask(mask: ImageBitmap): void;
  setFlags(atlas: ImageBitmap): void;
  dispose(): void;
}

const VERTEX = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D a, b, mask, atlas;
uniform float blend, time, ambient, rush, camp;
uniform vec2 view, offset, size;
uniform int mode;
out vec4 color;
${CAMP_GLSL}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 3.1) * 0.15; }
vec3 frame(vec2 uv) { return mix(texture(a, uv).rgb, texture(b, uv).rgb, blend); }

/** Endless drift: two offset copies fade into each other. */
vec3 drift(vec2 uv, vec2 way, float speed) {
  float t1 = fract(time * speed), t2 = fract(time * speed + 0.5);
  return mix(frame(uv - way * (t1 - 0.5)), frame(uv - way * (t2 - 0.5)), abs(1.0 - 2.0 * t1));
}

/** Wind over grass: sway plus slow gusts of light. */
vec3 grass(vec2 uv, vec3 base, float m, float depth) {
  float gust = fbm(vec2(uv.x * 5.0 - time * 0.32, uv.y * 9.0 + time * 0.05));
  float sway = sin(uv.x * 190.0 + time * 2.3 + gust * 9.0) + 0.6 * sin(uv.x * 83.0 - time * 1.5 + uv.y * 60.0);
  vec2 d = vec2(sway * 0.00075 * depth * (0.4 + gust), 0.0);
  return mix(base, frame(uv + d) * (0.93 + 0.17 * gust), m);
}

/** Pollen and dust in low sun. */
float motes(vec2 uv) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i), s = 9.0 + k * 6.0;
    vec2 q = vec2(uv.x * 1.78, uv.y) * s + vec2(time * (0.16 + 0.07 * k), time * 0.05 + sin(time * 0.3 + k) * 0.4);
    vec2 cell = floor(q); float r = hash(cell + k * 17.0);
    vec2 c = vec2(0.25 + 0.5 * hash(cell + 3.1), 0.25 + 0.5 * hash(cell + 9.7));
    float twinkle = 0.5 + 0.5 * sin(time * (0.7 + r) + r * 40.0);
    sum += step(0.72, r) * twinkle * smoothstep(0.075, 0.0, length(fract(q) - c));
  }
  return sum;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, view.y - gl_FragCoord.y);
  vec2 uv = (px - offset) / size, still = uv;
  if (camp >= 0.0) uv = swing(uv, camp);
  float beat = time * (mode == 3 ? 3.0 : 8.5);
  uv += rush * vec2(sin(beat * 0.5) * 0.0016, abs(sin(beat)) * (mode == 3 ? 0.0012 : 0.0036));
  vec3 c = frame(uv);
  if (mode > 0 && ambient > 0.0) {
    vec3 m = texture(mask, uv).rgb, l = c;
    if (mode == 1) {
      float w = 0.6 + 0.4 * sin(time * 0.6);
      vec2 d = vec2(0.0);
      d += m.r * vec2(sin(time * 1.7 + uv.y * 30.0) + 0.5 * sin(time * 2.9 + uv.y * 61.0 + uv.x * 22.0), 0.35 * sin(time * 2.1 + uv.x * 44.0)) * 0.0030 * w;
      float breath = sin(time * 1.15);
      d += m.g * (uv - vec2(0.81, 0.57)) * -0.018 * breath;
      l = frame(uv + d);
      l = grass(uv, l, m.b, 1.3);
    } else {
      l = mix(l, drift(uv, vec2(0.030, 0.0025), 0.035), m.r);
      float far = clamp((uv.y - 0.42) / 0.12, 0.0, 1.0);
      float ripple = noise(vec2(uv.x * 60.0, uv.y * mix(900.0, 380.0, far) - time * 1.1)) - 0.5;
      float swell = sin(uv.y * 420.0 - time * 0.9 + uv.x * 12.0);
      vec3 water = frame(uv + vec2(ripple * 0.006, (ripple * 0.004 + swell * 0.0008) * (0.4 + far)));
      float glint = smoothstep(0.80, 0.97, noise(vec2(uv.x * 210.0 + time * 0.35, uv.y * 1100.0 - time * 1.7)));
      water += vec3(1.0, 0.82, 0.6) * glint * 0.22 * smoothstep(0.2, 0.9, uv.x);
      l = mix(l, water, m.g);
      l = grass(uv, l, m.b, 0.8 + uv.y);
    }
    l += vec3(1.0, 0.84, 0.56) * motes(uv) * (mode == 1 ? 0.1 : 0.24);
    c = mix(c, l, ambient);
  }
  if (rush > 0.0 && mode == 3) {
    float streak = noise(vec2(uv.x * 1.4 + time * 3.2, uv.y * 34.0)) * noise(vec2(uv.x * 3.0 + time * 5.0, uv.y * 90.0));
    c += vec3(1.0, 0.95, 0.7) * smoothstep(0.35, 0.9, streak) * rush * 0.13;
  } else if (rush > 0.0) {
    float cloud = fbm(vec2(uv.x * 2.6 - time * 0.55, uv.y * 4.0 + time * 0.35));
    c = mix(c, vec3(0.90, 0.75, 0.55), smoothstep(0.42, 0.85, cloud) * smoothstep(0.35, 1.0, uv.y) * rush * 0.5);
    c += vec3(1.0, 0.84, 0.56) * motes(uv + vec2(-time * 0.12, 0.0)) * rush * 0.12;
  }
  if (camp >= 0.0) c = flags(c, atlas, still, camp);
  if (size.y < view.y) {
    // The sheet goes on above and below the map.
    vec3 sheet = vec3(0.945, 0.885, 0.77) * (0.965 + 0.05 * fbm(px / view.x * 5.0) + 0.02 * hash(floor(px)));
    c = mix(sheet, c, smoothstep(0.0, min(0.12, (view.y - size.y) / size.y), min(still.y, 1.0 - still.y)));
  }
  color = vec4(c, 1.0);
}`;

function createGL(canvas: HTMLCanvasElement): Renderer | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl || gl.isContextLost()) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Scene shader:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = Object.fromEntries(
    ["a", "b", "mask", "atlas", "blend", "time", "ambient", "rush", "camp", "view", "offset", "size", "mode"].map((name) => [name, at(name)]),
  );
  const texture = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    return t;
  };
  const upload = (t: WebGLTexture | null, image: TexImageSource) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  };
  const slots = [
    { texture: texture(), image: null as Source | null },
    { texture: texture(), image: null as Source | null },
  ];
  const mask = texture();
  const atlas = texture();
  let mode = 0;

  /** Neighbouring frames are reused, so moving on by one frame uploads one picture. */
  const slotFor = (image: Source, keep?: Source) => {
    const hit = slots.find((slot) => slot.image === image);
    if (hit) {
      if (image instanceof HTMLVideoElement) upload(hit.texture, image);
      return hit;
    }
    const free = slots.find((slot) => slot.image !== keep) ?? slots[0];
    upload(free.texture, image);
    free.image = image;
    return free;
  };

  return {
    live: true,
    setMode(next) {
      mode = next;
    },
    setMask(image) {
      gl.activeTexture(gl.TEXTURE2);
      upload(mask, image);
    },
    setFlags(image) {
      gl.activeTexture(gl.TEXTURE3);
      upload(atlas, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    },
    draw({ from, to, blend, fit, time, ambient, rush, camp }) {
      gl.activeTexture(gl.TEXTURE0);
      const a = slotFor(from, to);
      const b = to === from ? a : slotFor(to, from);
      [a, b].forEach((slot, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, slot.texture);
      });
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1i(u.a, 0);
      gl.uniform1i(u.b, 1);
      gl.uniform1i(u.mask, 2);
      gl.uniform1i(u.atlas, 3);
      gl.uniform1i(u.mode, mode);
      gl.uniform1f(u.blend, blend);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.ambient, ambient);
      gl.uniform1f(u.rush, rush);
      gl.uniform1f(u.camp, camp ?? -1);
      gl.uniform2f(u.view, canvas.width, canvas.height);
      gl.uniform2f(u.offset, fit.offsetX, fit.offsetY);
      gl.uniform2f(u.size, fit.sourceWidth * fit.scale, fit.sourceHeight * fit.scale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      slots.forEach((slot) => gl.deleteTexture(slot.texture));
      gl.deleteTexture(mask);
      gl.deleteTexture(atlas);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

function create2D(canvas: HTMLCanvasElement): Renderer | null {
  const context = canvas.getContext("2d");
  if (!context) return null;
  return {
    live: false,
    setMode() {},
    setMask() {},
    setFlags() {},
    draw({ from, to, blend, fit }) {
      const place = [fit.offsetX, fit.offsetY, fit.sourceWidth * fit.scale, fit.sourceHeight * fit.scale] as const;
      context.globalAlpha = 1;
      if (fit.offsetY > 0) {
        context.fillStyle = "#edddbe";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(from, ...place);
      if (blend === 0 || from === to) return;
      context.globalAlpha = blend;
      context.drawImage(to, ...place);
    },
    dispose() {},
  };
}

/** WebGL where available, Canvas 2D otherwise. */
export const createRenderer = (canvas: HTMLCanvasElement) => createGL(canvas) ?? create2D(canvas);

export async function loadPicture(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return createImageBitmap(await response.blob());
}
