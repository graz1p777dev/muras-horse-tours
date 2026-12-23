/** Pictures of the film that the footage does not have. p is the position in px of a 2560x1440 frame, y down. */
const HEAD = /* glsl */ `#version 300 es
precision highp float;
out vec4 color;
const vec2 SIZE = vec2(2560.0, 1440.0);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 5; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; part *= 0.5; }
  return sum / 0.97;
}
/** Old paper, used wherever the drawings end. */
vec3 paper(vec2 p) {
  vec3 tone = mix(vec3(0.905, 0.820, 0.655), vec3(0.945, 0.880, 0.745), fbm(p * 0.0016 + 4.0));
  tone *= 0.965 + 0.05 * fbm(p * 0.03) + 0.025 * (hash(floor(p)) - 0.5);
  float rim = length((p / SIZE - 0.5) * vec2(1.0, 0.86));
  return tone * mix(vec3(1.0), vec3(0.80, 0.68, 0.50), smoothstep(0.34, 0.72, rim + 0.10 * fbm(p * 0.003)));
}
`;

/** The camera of the ride: a window that moves over the footage, soft towards the edges while it rushes in. */
export const RIDE = `${HEAD}
uniform sampler2D source;
uniform vec3 view; // left, top and size of the window, shares of the footage
uniform vec2 eye; // on the screen
uniform float rate; // growth of the picture per frame
void main() {
  vec2 screen = gl_FragCoord.xy / SIZE;
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 9; i++) {
    vec2 at = eye + (screen - eye) * (1.0 - rate * 0.55 * (float(i) / 8.0 - 0.5));
    sum += texture(source, view.xy + clamp(at, 0.0, 1.0) * view.z).rgb;
  }
  color = vec4(sum / 9.0, 1.0);
}`;

/** The pupil runs out as paint, floods the picture and dries into the map. */
export const STAIN = `${HEAD}
uniform sampler2D source;
uniform vec2 pupil; // on the screen, px
uniform sampler2D country; // the map
uniform sampler2D lake; // Song-Kol close up
uniform sampler2D shape; // r inside the border, g the same with a wide soft edge
uniform float frame;
uniform float spill; // frames since the pupil began to run
uniform vec3 view; // centre of the view on the map, and zoom
const vec2 SONG = vec2(0.53422, 0.40153);
const float NESTED = 11.936;
float at(float a, float b) { return clamp((frame - a) / (b - a), 0.0, 1.0); }
float ease(float t) { return t * t * (3.0 - 2.0 * t); }

vec3 map(vec2 p, out float inside, out float soft) {
  vec2 m = view.xy + (p / SIZE - 0.5) / view.z;
  vec4 s = texture(shape, m);
  inside = s.r;
  soft = s.g;
  vec3 far = texture(country, clamp(m, 0.002, 0.998)).rgb;
  vec2 n = 0.5 + (m - SONG) * NESTED;
  vec2 rim = min(n, 1.0 - n);
  float edge = min(rim.x * 1.78, rim.y) + 0.10 * (fbm(n * 7.0) - 0.5);
  float close = smoothstep(2.6, 6.5, view.z) * smoothstep(0.02, 0.24, edge + smoothstep(9.0, 11.9, view.z) * 0.3);
  // The closer sheet never reaches past its own edge.
  close *= smoothstep(-0.001, 0.0005 + 0.05 * (1.0 - smoothstep(10.5, 11.92, view.z)), min(rim.x, rim.y));
  return mix(far, texture(lake, clamp(n, 0.001, 0.999)).rgb, close);
}

void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 ground = texture(source, p / SIZE).rgb;

  // The paint begins as the pupil itself, runs out along the fibres of the iris and then floods the lens.
  vec2 q = p - pupil;
  float flood = clamp((spill - 12.0) / 70.0, 0.0, 1.0);
  float grow = ease(clamp(spill / 26.0, 0.0, 1.0));
  float radius = 250.0 * grow + 3300.0 * pow(flood, 1.9);
  vec2 way = normalize(q + 0.001);
  float lobes = fbm(way * 2.3 + 7.0) - 0.5 + 0.35 * (fbm(way * 5.0 + 2.0) - 0.5);
  float fibres = (fbm(way * 15.0 + 5.0) - 0.5) * (1.0 - ease(clamp(flood * 3.0, 0.0, 1.0)));
  float liquid = fbm(q * 0.0052 + 3.0 + fbm(q * 0.0031) * 0.8) - 0.5;
  float fine = fbm(p * 0.016) - 0.5;
  float front = radius * (1.0 + mix(0.10, 0.42, flood) * lobes) + min(radius, 300.0) * 0.30 * fibres + min(radius, 520.0) * (0.75 * liquid + 0.10 * fine) - length(q);
  float bright = dot(ground, vec3(0.3, 0.6, 0.1));
  float cover = smoothstep(0.0, 0.25, grow) * smoothstep(-mix(46.0, 6.0, flood), mix(40.0, 20.0, flood), front);

  // Thick wet paint: darker rim, light on its shoulder.
  float body = smoothstep(0.0, 34.0, front);
  float swirl = fbm(p * 0.0042 + vec2(0.0, frame * 0.004) + fbm(p * 0.0021) * 1.6);
  vec3 paint = mix(vec3(0.185, 0.098, 0.045), vec3(0.440, 0.262, 0.125), smoothstep(0.28, 0.78, swirl) * (0.4 + 0.6 * body));
  // Dark as the pupil at first; it warms up as it spreads.
  float warm = clamp((spill - 16.0) / 46.0, 0.0, 1.0);
  paint *= mix(vec3(0.05, 0.04, 0.045), mix(vec3(1.0, 0.74, 0.62), vec3(1.0), flood), ease(warm));
  // Where the layer is thin the eye still shows.
  paint = mix(paint * (0.55 + 1.1 * bright), paint, smoothstep(10.0, 240.0, front));
  float slope = smoothstep(4.0, 16.0, front) * (1.0 - smoothstep(16.0, 44.0, front));
  float wet = 1.0 - at(262.0, 320.0);
  paint += vec3(0.42, 0.30, 0.17) * slope * wet * smoothstep(0.1, 0.9, dot(normalize(q + 0.01), vec2(0.35, -0.94))) * 0.26;
  paint += vec3(0.30, 0.22, 0.13) * wet * pow(smoothstep(0.52, 0.78, fbm(p * vec2(0.003, 0.009) + 9.0)), 2.0) * 0.30 * body;

  float inside, soft;
  vec3 drawn = map(p, inside, soft);
  vec2 m = view.xy + (p / SIZE - 0.5) / view.z;

  // The sheet dries from its edges towards the border and leaves the country in paint.
  float grain = fbm(p * 0.006 + 11.0) - 0.5 + 0.35 * (fbm(p * 0.03) - 0.5);
  float dryFront = at(272.0, 338.0) * 1.62 - 0.12 + grain * 0.30 - soft * 1.05;
  float dry = max(smoothstep(0.0, 0.12, dryFront) * (1.0 - inside), at(330.0, 345.0) * (1.0 - inside));
  float tide = smoothstep(-0.12, 0.0, dryFront) * (1.0 - smoothstep(0.0, 0.10, dryFront)) * (1.0 - inside);
  // Relief, rivers and snow come up around Song-Kol first.
  float distance_ = length((m - SONG) * vec2(1.778, 1.0));
  float reliefFront = at(306.0, 382.0) * 1.25 - distance_ + grain * 0.22;
  float relief = smoothstep(0.0, 0.16, reliefFront) * inside;
  vec3 land = mix(vec3(0.42, 0.255, 0.125), vec3(0.62, 0.42, 0.22), swirl);
  // Lines are the first thing to show inside the wet shape.
  float ink = 1.0 - smoothstep(0.16, 0.42, dot(drawn, vec3(0.3, 0.6, 0.1)));
  land = mix(paint, land, smoothstep(0.0, 0.5, at(288.0, 330.0) + grain * 0.4) * at(288.0, 316.0));
  land = mix(land, land * 0.45, ink * smoothstep(-0.18, 0.02, reliefFront) * inside);
  vec3 sheet = mix(land, drawn, max(relief, at(372.0, 392.0)));
  sheet = mix(sheet, drawn, dry);
  sheet = mix(sheet, sheet * vec3(0.62, 0.48, 0.34), tide * 0.7 * (1.0 - at(338.0, 350.0)));

  vec3 stained = mix(paint, sheet, at(268.0, 276.0));
  // Thin at the very edge, where the eye shows through.
  vec3 result = mix(ground, mix(ground * vec3(0.46, 0.31, 0.20), stained, smoothstep(0.0, 26.0, front)), cover);

  color = vec4(result, 1.0);
}`;

/** The lake of the map opens into the real one: drawing, then colour, while the camera comes nearer. */
export const camp = (shared) => `${HEAD}${shared}
uniform sampler2D lake;
uniform sampler2D scene;
uniform sampler2D atlas;
uniform float frame;
uniform float time;
float at(float a, float b) { return clamp((frame - a) / (b - a), 0.0, 1.0); }
float ease(float t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
float light(vec2 uv, float level) { return dot(textureLod(scene, uv, level).rgb, vec3(0.3, 0.6, 0.1)); }

void main() {
  vec2 p = gl_FragCoord.xy;
  vec2 screen = p / SIZE;

  // Camera: the drawing hangs on the sheet and grows until it fills the view. The tilt keeps straight lines straight.
  float go = ease(at(-40.0, 322.0));
  float s = mix(0.74, 1.0, go);
  float tilt = 0.20 * (1.0 - go);
  vec2 c = screen - vec2(0.5, mix(0.47, 0.5, go));
  vec2 uv = vec2(0.5, 0.5) + c / (s * (1.0 + tilt * c.y));
  vec2 inside = clamp(uv, 0.0, 1.0);

  vec3 real = texture(scene, swing(inside, time)).rgb;
  real = flags(real, atlas, inside, time);

  // The same picture drawn with ink and washes.
  vec3 sheet = paper(p);
  float near = light(inside, 2.0), wide = light(inside, 5.0), fine = light(inside, 1.0);
  float ink = smoothstep(0.018, 0.11, wide - fine) * 0.62 + smoothstep(0.03, 0.10, near - fine) * 0.55;
  float tone = pow(1.0 - smoothstep(0.05, 0.95, near), 1.25);
  float step_ = floor(tone * 5.0 + 0.6 * (fbm(p * 0.02) - 0.5)) / 5.0;
  vec3 wash = sheet * mix(vec3(1.0), vec3(0.50, 0.36, 0.22), mix(step_, tone, 0.45) * 0.95);
  float blue = smoothstep(0.0, 0.10, textureLod(scene, inside, 3.0).b - textureLod(scene, inside, 3.0).r) * smoothstep(0.40, 0.43, inside.y);
  wash = mix(wash, wash * vec3(0.66, 0.84, 0.94), blue);
  vec3 drawing = mix(wash, vec3(0.20, 0.115, 0.055), clamp(ink, 0.0, 0.9));

  // Colour soaks in from the water outwards.
  float grain = fbm(p * 0.0045 + 3.0) - 0.5 + 0.4 * (fbm(p * 0.02) - 0.5);
  float reach = length((inside - vec2(0.56, 0.46)) * vec2(1.35, 1.0));
  float soak = at(50.0, 178.0) * 1.35 - reach + grain * 0.34 - 0.06;
  float colour = smoothstep(0.0, 0.20, soak);
  vec3 picture = mix(drawing, real, colour);

  // The painted part ends in a torn wash; at the end nothing is left of the sheet.
  vec2 rim = min(uv, 1.0 - uv);
  float soft = 0.20 * (1.0 - at(150.0, 290.0));
  float edge = min(rim.x * 1.78, rim.y) - soft * (0.30 - 1.5 * (fbm(uv * vec2(9.0, 5.0) + 20.0) - 0.5));
  float painted = soft > 0.0 ? smoothstep(0.0, soft * 0.75 + 0.0001, edge) : 1.0;
  painted = max(painted, at(292.0, 318.0));
  vec3 landscape = mix(sheet, picture, painted);

  // The lake on the map spreads like water and the landscape shows in it.
  vec2 l = screen - vec2(0.5, 0.5);
  vec2 way = normalize(l + 0.0001);
  float spread = 1.45 * pow(at(6.0, 78.0), 1.8);
  float wave = spread * (1.0 + 0.55 * (fbm(way * 2.6 + 3.0) - 0.5)) + 0.12 * min(1.0, spread * 6.0) * grain - length(l * vec2(1.45, 1.0));
  float open = smoothstep(0.0, 0.13, wave);
  float zoom = 1.0 + 0.10 * ease(at(0.0, 90.0));
  vec3 map = texture(lake, 0.5 + l / zoom).rgb;
  vec3 water = mix(map, vec3(0.40, 0.52, 0.58) * (0.85 + 0.3 * fbm(p * 0.006)), 0.75);
  float ring = smoothstep(-0.11, 0.0, wave) * step(0.0001, spread);
  color = vec4(mix(mix(map, water, ring * (1.0 - at(66.0, 84.0) * 0.4)), landscape, open), 1.0);
}`;
