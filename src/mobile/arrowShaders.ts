/** Positions `p` are px of the canvas, y down. */
const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.1 + 7.3) + 0.15 * noise(p * 4.3 + 1.7); }
`;

/** Air parts at the tip and closes again behind it: the place whose air has moved to p. */
const PARTING = /* glsl */ `
uniform vec2 tip;
uniform vec2 back; // from the tip towards the feathers
uniform float unit; // px of the canvas for one px of the layout
uniform float air;
vec2 local(vec2 p) { vec2 d = p - tip; return vec2(d.x * back.y - d.y * back.x, dot(d, back)); }
vec2 parted(vec2 p) {
  vec2 q = local(p);
  float along = max(0.0, q.y + 26.0 * unit);
  float push = 30.0 * unit * air * (1.0 - exp(-along / (70.0 * unit))) * exp(-along / (620.0 * unit));
  float away = abs(q.x);
  return p - sign(q.x) * vec2(back.y, -back.x) * push * exp(-away / (46.0 * unit)) * smoothstep(0.0, 6.0 * unit, away);
}
`;

const HEAD = "#version 300 es\nprecision highp float;\n";

export const SCREEN_VERTEX = `${HEAD}
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0.0, 1.0); }`;

/** Cold air of the pasture with the streaks of the flight. */
export const AIR_FRAGMENT = `${HEAD}
out vec4 color;
uniform vec2 size;
uniform vec3 paper, cold, streak;
uniform float way, time;
${NOISE}${PARTING}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  float deep = smoothstep(0.0, 1.1, p.y / size.y + min(way, 1.6) * 0.55 - 0.25);
  float cloud = fbm(vec2(p.x / size.x * 1.4, p.y / size.x * 1.4 + way * 0.8) + 3.0);
  vec3 c = mix(paper, cold, clamp(deep * (0.55 + 0.75 * cloud), 0.0, 1.0));
  if (air > 0.002) {
    vec2 q = local(parted(p)) / unit;
    // Thin threads of air, each with its own speed.
    float lane = floor(q.x / 7.0);
    float own = hash(vec2(lane, 3.0));
    float run = q.y / (190.0 + 260.0 * own) + way * (3.2 + 2.6 * own) + time * 0.22 + own * 9.0;
    float dash = smoothstep(0.0, 0.5, fract(run)) * smoothstep(1.0, 0.72, fract(run));
    float thin = 1.0 - smoothstep(0.35, 1.1, abs(fract(q.x / 7.0) - 0.5) * 7.0);
    float near = exp(-abs(q.x) / 120.0) * smoothstep(-90.0, 30.0, q.y);
    float some = step(0.58, hash(vec2(lane, floor(run))));
    // The bow wave: a soft bright skin around the tip.
    vec2 r = local(p) / unit;
    float skin = abs(r.x) - 15.0 * sqrt(max(0.0, r.y + 16.0) / 16.0);
    float bow = exp(-skin * skin / 40.0) * exp(-max(0.0, r.y) / 150.0) * step(-16.0, r.y);
    c = mix(c, streak, air * clamp(dash * thin * near * some * 0.62 + bow * 0.2, 0.0, 1.0));
  }
  color = vec4(c + (hash(p) - 0.5) / 255.0, 1.0);
}`;

/** A rock drawing on the air. The arrow parts it on its way. */
export const DRAWING_FRAGMENT = `${HEAD}
out vec4 color;
uniform vec2 size;
uniform vec4 box; // left, top, width, height
uniform vec3 rock;
uniform float strength;
uniform sampler2D picture;
${PARTING}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 at = (parted(p) - box.xy) / box.zw;
  if (at.x <= 0.0 || at.y <= 0.0 || at.x >= 1.0 || at.y >= 1.0) discard;
  // Some stones end in the middle of a drawing: it fades there instead of being cut.
  vec2 rim = smoothstep(vec2(0.0), vec2(0.05, 0.14), min(at, 1.0 - at));
  color = vec4(rock, texture(picture, at).a * strength * rim.x * rim.y);
}`;

/** One triangle strip around a box, a little larger for the parted air. */
export const DRAWING_VERTEX = `${HEAD}
uniform vec2 size;
uniform vec4 box;
uniform float unit;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = box.xy + corner * box.zw + (corner * 2.0 - 1.0) * 34.0 * unit;
  gl_Position = vec4(p / size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

export const ARROW_VERTEX = `${HEAD}
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec2 place;
layout(location = 3) in float material;
uniform mat3 turn;
uniform vec3 at; // of the tip, in units of the arrow; the eye is at the origin and looks along -z
uniform vec2 lens;
uniform vec3 shadow; // offset on the screen and depth; depth 0 draws the arrow itself
out vec3 vNormal, vSeen, vModel;
out vec2 vPlace;
flat out int vMaterial;
void main() {
  vec3 p = turn * position + at;
  vNormal = turn * normal;
  vSeen = p;
  vModel = position;
  vPlace = place;
  vMaterial = int(material + 0.5);
  float depth = -p.z;
  gl_Position = vec4(p.xy * lens, (depth - 2.0) / 60.0 * 2.0 * depth - depth, depth);
  if (shadow.z > 0.0) gl_Position = vec4(gl_Position.xy + shadow.xy * depth, shadow.z * depth, depth);
}`;

export const ARROW_FRAGMENT = `${HEAD}
in vec3 vNormal, vSeen, vModel;
in vec2 vPlace;
flat in int vMaterial;
out vec4 color;
uniform vec3 shadow;
uniform vec4 shade;
uniform float night, glow;
${NOISE}
/** Barbs of a feather: 0 where the air shows through. */
float vane(vec2 at) {
  float along = at.y * 58.0 - at.x * 7.0;
  float split = smoothstep(0.93, 1.0, hash(vec2(floor(along / 3.0), 2.0))) * smoothstep(0.35, 0.9, at.x);
  float torn = 0.93 + 0.07 * hash(vec2(floor(along), 5.0));
  return step(at.x, torn) * (1.0 - split * smoothstep(0.32, 0.5, abs(fract(along / 3.0) - 0.5)));
}
/** A studio in the open: a bright sky, a dark ridge, warm ground, and two long windows of light. */
vec3 world(vec3 r, float rough) {
  float soft = 0.05 + rough * 0.5;
  vec3 sky = mix(vec3(0.62, 0.68, 0.74), vec3(1.0, 1.0, 1.0), smoothstep(-0.1, 0.9, r.y));
  vec3 ground = mix(vec3(0.36, 0.25, 0.16), vec3(0.62, 0.47, 0.32), smoothstep(-0.2, -1.0, r.y));
  vec3 c = mix(ground, sky, smoothstep(-soft, soft, r.y));
  c *= 1.0 - 0.72 * exp(-pow((r.y + 0.04) / (0.16 + rough * 0.3), 2.0));
  c += vec3(1.25, 1.18, 1.05) * smoothstep(0.24 + soft, 0.24 - soft * 0.4, abs(r.x + 0.55)) * smoothstep(-0.3, 0.3, r.z + 0.2);
  c += vec3(0.55, 0.62, 0.72) * smoothstep(0.16 + soft, 0.16 - soft * 0.4, abs(r.x - 0.78));
  return c * mix(1.0, 0.72, night);
}
void main() {
  if (vMaterial == 4 && vane(vPlace) < 0.5) discard;
  if (vMaterial == 5 && vModel.y > 9.76 && abs(vModel.x) < 0.032) discard;
  if (shadow.z > 0.0) { color = shade; return; }

  vec3 n = normalize(vNormal);
  vec3 v = normalize(-vSeen);
  if (dot(n, v) < 0.0) n = -n;
  vec3 base = vec3(0.8);
  float metal = 0.0, rough = 0.5, gloss = 0.05;

  if (vMaterial == 0) {
    // Forged steel, brushed along the blade, polished at the edge, with a golden line where the bevels meet.
    float grain = noise(vec2(vPlace.x * 26.0, vModel.y * 240.0));
    float forged = fbm(vModel.xy * 5.0 + vModel.z * 4.0);
    base = mix(vec3(0.50, 0.52, 0.55), vec3(0.80, 0.82, 0.84), smoothstep(0.55, 1.0, vPlace.x)) * (0.86 + 0.2 * forged) * (0.95 + 0.08 * grain);
    rough = mix(0.34, 0.12, smoothstep(0.5, 0.75, vPlace.x)) + 0.06 * grain;
    metal = 1.0;
    float inlay = smoothstep(0.045, 0.02, abs(vPlace.x - 0.53)) * smoothstep(0.42, 0.6, vModel.y) * smoothstep(1.78, 1.6, vModel.y);
    // A row of horn curls between the lines.
    vec2 curl = vec2((vPlace.x - 0.27) * 1.9, fract(vModel.y * 3.4) - 0.5);
    float turnAt = atan(curl.y, curl.x), far = length(curl);
    float spiral = abs(fract(far * 4.6 - turnAt / 6.2832) - 0.5);
    inlay = max(inlay, smoothstep(0.2, 0.08, spiral) * smoothstep(0.42, 0.34, far) * smoothstep(0.75, 0.9, vModel.y) * smoothstep(1.46, 1.36, vModel.y) * 0.9);
    base = mix(base, vec3(0.93, 0.68, 0.32), inlay);
    rough = mix(rough, 0.24, inlay);
  } else if (vMaterial == 1) {
    base = vec3(0.95, 0.70, 0.34);
    metal = 1.0;
    rough = 0.2;
  } else if (vMaterial == 2) {
    // Red woollen thread, wound tightly.
    float wind = vPlace.y * 34.0 + vPlace.x;
    float bend = fract(wind) - 0.5;
    n = normalize(n + vec3(0.0, 1.0, 0.0) * bend * 1.1);
    base = mix(vec3(0.60, 0.17, 0.12), vec3(0.42, 0.10, 0.08), smoothstep(0.2, 0.5, abs(bend)));
    if (hash(vec2(floor(wind / 5.0), 1.0)) > 0.72) base = vec3(0.86, 0.72, 0.45) * (1.0 - abs(bend));
    rough = 0.8;
  } else if (vMaterial == 3) {
    float ring = fbm(vec2(vPlace.x * 9.0 + fbm(vec2(vPlace.x * 3.0, vPlace.y * 0.8)) * 3.0, vPlace.y * 1.6));
    base = mix(vec3(0.36, 0.20, 0.10), vec3(0.66, 0.43, 0.24), ring);
    base *= 0.92 + 0.12 * noise(vec2(vPlace.x * 60.0, vPlace.y * 3.0));
    rough = 0.42;
    gloss = 0.07;
  } else if (vMaterial == 4) {
    // Tail feather of a golden eagle: pale, with dark bars and a dark end.
    float shaftLine = smoothstep(0.07, 0.03, vPlace.x);
    float barb = 0.88 + 0.18 * sin((vPlace.y * 58.0 - vPlace.x * 7.0) * 6.2832);
    float bars = smoothstep(0.42, 0.62, noise(vec2(vPlace.x * 2.4, vPlace.y * 11.0 - vPlace.x * 1.6)));
    base = mix(vec3(0.93, 0.89, 0.81), vec3(0.30, 0.21, 0.15), max(bars * 0.85, smoothstep(0.78, 0.92, vPlace.y)));
    base = mix(base * barb, vec3(0.86, 0.78, 0.62), shaftLine);
    rough = 0.75;
  } else {
    base = mix(vec3(0.90, 0.83, 0.69), vec3(0.70, 0.57, 0.40), fbm(vModel.xz * 9.0 + vModel.y * 3.0));
    rough = 0.35;
  }

  vec3 r = reflect(-v, n);
  float facing = max(0.0, dot(n, v));
  vec3 f0 = mix(vec3(gloss), base, metal);
  vec3 fresnel = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - facing, 5.0);
  vec3 sun = normalize(vec3(-0.5, 0.75, 0.62));
  float lit = max(0.0, dot(n, sun));
  vec3 h = normalize(sun + v);
  float a = rough * rough, d = pow(max(0.0, dot(n, h)), 2.0) * (a * a - 1.0) + 1.0;
  float spark = a * a / (3.1416 * d * d);
  vec3 ambient = mix(vec3(0.42, 0.36, 0.31), vec3(0.78, 0.82, 0.88), n.y * 0.5 + 0.5) * mix(1.0, 0.66, night);
  vec3 c = base * (1.0 - metal) * (ambient * 0.72 + lit * vec3(1.0, 0.94, 0.84) * 0.8);
  c += world(r, rough) * fresnel * mix(1.0, 0.9, rough);
  c += min(spark, 9.0) * fresnel * lit * vec3(1.0, 0.95, 0.86) * 0.42;
  // The head is warm where it has gone into the page.
  c += vec3(1.0, 0.46, 0.16) * glow * smoothstep(1.7, 0.0, vModel.y) * 0.5;
  c = c / (1.0 + max(vec3(0.0), c - 0.72) * 0.55);
  color = vec4(pow(clamp(c, 0.0, 1.0), vec3(0.94)), 1.0);
}`;

/**
 * The next page: a line that the arrow presses in, and the hot air that rises from the hole. What lies behind the hot
 * air is really bent by it, because the finished picture is read again from a texture.
 */
export const HEAT_FRAGMENT = `${HEAD}
out vec4 color;
uniform vec2 size, hole;
uniform float unit, line, dent, burst, heat, time, night;
uniform vec3 page, ember;
uniform sampler2D picture;
${NOISE}
vec3 behind(vec2 p) { return texture(picture, vec2(p.x, size.y - p.y) / size).rgb; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 d = (p - hole) / unit;
  // Hot air runs upwards in folds.
  vec2 flow = vec2(d.x * 0.011, d.y * 0.006 + time * 0.34);
  float fold = fbm(flow + 1.6 * vec2(fbm(flow * 1.3 + 4.0), fbm(flow * 1.1 + 11.0 + time * 0.1)));
  float fine = fbm(vec2(d.x * 0.05, d.y * 0.02 + time * 0.8) + fold * 1.4);

  // Below the line is the next page, pressed in softly around the arrow.
  float surface = line + dent * 26.0 * unit * exp(-d.x * d.x / 2600.0);
  float under = (p.y - surface) / unit;

  // The front of the burst: round at first, then a rising plume with tongues.
  float reach = length(size) / unit * 1.25;
  float open = burst * burst * (3.0 - 2.0 * burst);
  float radius = open * reach;
  float far = length(d * vec2(1.0 + 0.35 * (1.0 - open), d.y < 0.0 ? 0.8 : 1.0));
  float front = radius - far + (fold - 0.5) * min(radius, 330.0) * 1.15 + (fine - 0.5) * min(radius, 90.0) * 0.5;
  if (burst <= 0.0) front = -1000.0;

  float band = 34.0 + 70.0 * open;
  // The line melts while the hot air opens.
  float soft = 0.7 + 90.0 * smoothstep(0.02, 0.4, burst);
  float below = smoothstep(-soft, soft, under);
  float inside = max(below, smoothstep(-band, band, front));

  // Haze in front of the page and over it.
  float haze = heat * (exp(-abs(front) / (60.0 + 120.0 * open)) + 0.55 * exp(-length(d * vec2(1.0, 0.45)) / 95.0));
  vec2 bend = vec2(fold - 0.5, fine - 0.5) * unit * 34.0 * haze;
  vec3 c = behind(p + bend);

  // Folds of light in the hot air: gold where it is thick, a cold edge where it meets the pasture.
  float sheen = 0.5 + 0.5 * sin(fold * 11.0 + fine * 2.4);
  vec3 hot = mix(page, ember, clamp(sheen * 0.7 + 0.2 * fine, 0.0, 1.0));
  vec3 inner = mix(page, hot, heat * clamp(exp(-abs(front) / (120.0 + 240.0 * open)) * 0.95 + 0.1 * open, 0.0, 1.0) * smoothstep(0.0, 0.06, burst));
  // Light from the hole on the page before the burst.
  float hearth = heat * exp(-length(d * vec2(0.8, 1.4)) / 74.0);
  inner = mix(inner, ember, hearth * 0.55);
  c = mix(c, inner, inside);
  c = mix(c, mix(vec3(0.78, 0.87, 0.94), ember, max(below, smoothstep(-band * 1.4, 0.0, front))), heat * 0.55 * sheen * exp(-front * front / (band * band * 2.4)));

  // The line itself: a fine thread of light and a soft shadow under the arrow.
  float thread = exp(-under * under / 1.6);
  c = mix(c, ember, thread * (1.0 - smoothstep(0.0, 0.25, burst)) * (0.35 + 0.65 * exp(-abs(d.x) / 90.0) * dent));
  c *= 1.0 - 0.2 * dent * (1.0 - smoothstep(0.0, 0.3, burst)) * exp(-abs(d.x) / 22.0) * smoothstep(18.0, 0.0, under) * step(0.0, under);

  // Sparks that fly up with the air.
  vec2 cell = vec2(d.x / 34.0 + fold * 1.6, d.y / 46.0 + time * 1.5);
  vec2 id = floor(cell);
  vec2 spot = fract(cell) - 0.5 - (vec2(hash(id), hash(id + 9.0)) - 0.5) * 0.6;
  float spark = smoothstep(0.075, 0.0, length(spot * vec2(1.0, 1.25))) * step(0.72, hash(id + 3.0));
  c = mix(c, mix(ember, vec3(1.0, 0.86, 0.6), 0.35), spark * heat * smoothstep(0.0, 0.12, burst) * exp(-abs(front + 40.0) / 120.0));
  color = vec4(c + (hash(p) - 0.5) / 255.0, 1.0);
}`;
