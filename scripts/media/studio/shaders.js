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

/** Axis coordinates of the arrow: x from nock 0 to tip 1, y across, both in arrow lengths. */
const ARROW = /* glsl */ `
uniform vec4 arrow; // nock x y, direction x y
uniform float arrowLength;
vec2 along(vec2 p) {
  vec2 q = p - arrow.xy;
  return vec2(dot(q, arrow.zw), dot(q, vec2(-arrow.w, arrow.z))) / arrowLength;
}
vec2 back(vec2 a) { return arrow.xy + arrowLength * (a.x * arrow.zw + a.y * vec2(-arrow.w, arrow.z)); }
`;

export const COPY = `${HEAD}
uniform sampler2D source;
void main() { color = vec4(texture(source, gl_FragCoord.xy / SIZE).rgb, 1.0); }`;

/** The footage without its own arrow: the landscape above and below closes over it. */
export const PLATE = `${HEAD}${ARROW}
uniform sampler2D source;
uniform float amount;
/** Closes a strip of half width r along the axis with what lies above and below it. */
vec3 close(vec3 base, vec2 a, float r) {
  if (abs(a.y) > r) return base;
  vec3 above = texture(source, back(vec2(a.x, -2.0 * r - a.y)) / SIZE).rgb;
  vec3 below = texture(source, back(vec2(a.x, 2.0 * r - a.y)) / SIZE).rgb;
  return mix(base, mix(above, below, smoothstep(-r, r, a.y)), 1.0 - smoothstep(0.80, 1.0, abs(a.y) / r));
}
float span(float s, float from, float to) { return smoothstep(from - 0.02, from, s) * (1.0 - smoothstep(to, to + 0.06, s)); }
void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 base = texture(source, p / SIZE).rgb;
  vec2 a = along(p);
  vec3 bare = close(base, a, 0.0185);
  bare = mix(bare, close(bare, a, 0.062), span(a.x, -0.03, 0.29));
  bare = mix(bare, close(bare, a, 0.042), span(a.x, 0.875, 1.03));
  color = vec4(mix(base, bare, amount * span(a.x, -0.05, 1.12)), 1.0);
}`;

/** The arrow itself, turning about its long axis: three vanes, a flat iron head, wood grain that travels round the shaft. */
export const SPIN = `${HEAD}${ARROW}
uniform sampler2D cutout; // 2560x429, nock at 176, tip at 2053, axis at 222.5
uniform float angle;
uniform float turn; // radians during one exposure
uniform float time;
uniform float amount;
const float R = 0.0112;
vec4 look(float s, float d) {
  vec4 t = texture(cutout, vec2(176.0 + s * 1877.0, 222.5 + d * 1877.0) / vec2(2560.0, 429.0));
  float solid = smoothstep(0.42, 0.92, t.a);
  return vec4(t.rgb * solid, solid);
}
vec4 over(vec4 below, vec4 top) { return top + below * (1.0 - top.a); }
vec4 vane(vec2 a, float phi, float kind) {
  float side = sin(phi);
  float shown = sign(side) * max(abs(side), 0.07);
  float e = a.y / -shown;
  if (e < R * 0.7 || e > 0.052 || a.x < 0.03 || a.x > 0.262) return vec4(0);
  // The loose ends of the feather tremble in the wind.
  float free = smoothstep(R, 0.045, e);
  float s = a.x + free * (0.0016 * sin(a.x * 160.0 - time * 41.0 + kind) + 0.0011 * sin(time * 67.0 + kind * 2.0));
  vec4 t = look(s, kind > 1.5 ? e : -e);
  t.rb = min(t.rb, t.gg * vec2(1.32, 0.95)); // No rest of the backdrop.
  float face = abs(cos(phi - 0.7));
  return vec4(t.rgb * (0.66 + 0.5 * face), t.a);
}
vec4 draw(vec2 a, float turned) {
  vec4 sum = vec4(0);
  for (int pass = 0; pass < 2; pass++) {
    for (int k = 0; k < 3; k++) {
      float phi = turned + 1.5708 + float(k) * 2.0944;
      if ((cos(phi) > 0.0) == (pass == 1)) sum = over(sum, vane(a, phi, float(k)));
    }
    if (pass == 0) {
      if (a.x < 0.875 && abs(a.y) < R * 1.25) {
        if (a.x < 0.034) sum = over(sum, look(a.x, a.y / mix(0.8, 1.0, abs(cos(turned)))));
        else {
          float d = clamp(a.y / R, -1.0, 1.0);
          float q = asin(d);
          float round = abs(fract((q + turned) / 6.2832) * 2.0 - 1.0) * 2.0 - 1.0;
          vec3 wood = look(a.x, round * R * 0.8).rgb;
          float light = 0.58 + 0.66 * max(0.0, cos(q + 0.55)) + 0.16 * pow(max(0.0, cos(q + 0.75)), 18.0);
          float px = 1.0 / (arrowLength * R);
          float solid = 1.0 - smoothstep(1.0 - px * 0.5, 1.0 + px, abs(a.y / R));
          sum = over(sum, vec4(wood * light * vec3(1.0, 1.07, 1.03), 1.0) * solid);
        }
      }
      if (a.x >= 0.862) {
        float blade = smoothstep(0.893, 0.915, a.x);
        float wide = mix(1.0, max(abs(cos(turned)), 0.2), blade);
        vec4 iron = look(a.x, a.y / wide);
        iron.rb = min(iron.rb, iron.gg * vec2(1.10, 0.98));
        float glint = pow(max(0.0, cos(2.0 * (turned - 0.55))), 10.0);
        float half_ = cos(turned) * a.y > 0.0 ? 1.0 : 0.0;
        iron.rgb *= mix(1.0, 0.72 + 0.35 * abs(cos(turned - 0.5)) + 0.5 * glint * (0.4 + 0.6 * half_), blade);
        iron.rgb += iron.a * blade * glint * vec3(0.12, 0.10, 0.07);
        sum = over(sum, iron);
      }
    }
  }
  return sum;
}
void main() {
  vec2 a = along(gl_FragCoord.xy);
  color = vec4(0);
  if (a.x < -0.01 || a.x > 1.01 || abs(a.y) > 0.06) return;
  for (int i = 0; i < 6; i++) color += draw(a, angle + turn * (float(i) / 5.0 - 0.5)) / 6.0;
  color *= amount;
}`;

/** One exposure step of the vine. */
export const VINE_VERTEX = `#version 300 es
in vec4 place; // px, texture px
uniform vec2 shift;
out vec2 spot;
void main() {
  spot = place.zw;
  gl_Position = vec4((place.xy + shift) / vec2(1280.0, 720.0) - 1.0, 0.0, 1.0);
}`;
export const VINE = `${HEAD}
in vec2 spot;
uniform sampler2D vine;
uniform float side; // Upper part 1, lower part -1, uncut 0.
uniform float cut;
void main() {
  float y = spot.y < 0.0 ? spot.y + 510.0 : spot.y;
  vec4 t = texture(vine, vec2(spot.x, y) / vec2(756.0, 1344.0));
  float solid = smoothstep(0.5, 0.95, t.a);
  // A slanted cut through the stem, pale where the wood is open.
  float past = (spot.y - cut - (spot.x - 378.0) * 0.5) * side;
  if (side != 0.0) {
    solid *= 1.0 - smoothstep(-0.7, 0.7, past);
    float fresh = smoothstep(-9.0, -1.0, past) * step(abs(spot.x - 378.0), 11.0);
    t.rgb = mix(t.rgb, vec3(0.80, 0.74, 0.50), fresh * 0.85);
  }
  color = vec4(t.rgb * vec3(1.0, 0.95, 0.80) * 0.92 * solid, solid);
}`;

export const LAYER = `${HEAD}
uniform sampler2D source;
uniform float amount;
uniform vec2 shift;
void main() { color = texture(source, (gl_FragCoord.xy - shift) / SIZE) * amount; }`;

/** The landing: the shaft shivers after the blow, dust rises, grass bends away. */
export const LANDING = `${HEAD}${ARROW}
uniform sampler2D source;
uniform sampler2D bits; // clods and leaves, premultiplied
uniform float since; // frames after the blow
uniform float time;
uniform float calm; // 1 when the footage is held still and only the wind moves
void main() {
  vec2 p = gl_FragCoord.xy;
  vec2 a = along(p);
  vec2 from = p;
  vec2 tip = arrow.xy + arrow.zw * arrowLength;
  if (since > 0.0) {
    float near = smoothstep(0.075, 0.028, abs(a.y)) * smoothstep(-0.06, 0.0, a.x);
    float bend = pow(clamp(1.0 - a.x, 0.0, 1.0), 1.3);
    float shiver = 13.0 * exp(-since / 15.0) * sin(since * 1.02);
    from -= vec2(-arrow.w, arrow.z) * shiver * bend * near;
    vec2 q = (p - tip) * vec2(1.0, 1.9);
    float ring = length(q) - since * 13.0;
    from -= normalize(q + 0.01) * 9.0 * exp(-ring * ring / 5000.0) * exp(-since / 16.0) * smoothstep(20.0, 90.0, length(q)) * smoothstep(0.012, 0.03, abs(a.y));
  }
  float ground = smoothstep(330.0, 700.0, p.y) * smoothstep(0.014, 0.05, max(abs(a.y), a.x - 1.0));
  from.x += calm * ground * (p.y / 1440.0) * 7.0 * (fbm(vec2(p.x * 0.006 - time * 1.1, p.y * 0.01 + time * 0.2)) - 0.5);
  vec3 base = texture(source, from / SIZE).rgb;
  if (since > 0.0) {
    vec2 q = p - tip - vec2(since * 1.6, -since * 1.1);
    float wide = 60.0 + since * 5.5;
    float cloud = exp(-dot(q * vec2(1.0, 1.7), q * vec2(1.0, 1.7)) / (wide * wide));
    float dust = cloud * smoothstep(0.28, 0.85, fbm(q * 0.011 + vec2(-since * 0.012, since * 0.016))) * 0.62 * exp(-since / 26.0);
    base = mix(base, vec3(0.56, 0.44, 0.29), dust);
  }
  vec4 loose = texture(bits, p / SIZE);
  color = vec4(base * (1.0 - loose.a) + loose.rgb, 1.0);
}`;

/** Spilled paint grows from the arrow, floods the picture and dries into the map. */
export const STAIN = `${HEAD}${ARROW}
uniform sampler2D source;
uniform sampler2D country; // the map
uniform sampler2D lake; // Song-Kol close up
uniform sampler2D shape; // r inside the border, g the same with a wide soft edge
uniform float frame;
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
  vec2 a = along(p);
  vec2 tip = arrow.xy + arrow.zw * arrowLength;

  // At first the paint lies on the meadow, so it is seen at a low angle; then it covers the lens like a sheet.
  float flatness = mix(2.3, 1.0, ease(at(196.0, 262.0)));
  vec2 q = (p - tip - vec2(0.0, 6.0)) * vec2(1.0, flatness);
  float grow = at(150.0, 205.0);
  float radius = 150.0 * (1.0 - pow(1.0 - grow, 2.2)) + 2900.0 * pow(at(196.0, 292.0), 2.1);
  vec2 way = normalize(q + 0.001);
  float lobes = fbm(way * 2.3 + 7.0) - 0.5 + 0.55 * (fbm(way * 6.5 + 2.0) - 0.5);
  float fine = fbm(p * 0.012) - 0.5;
  float blades = fbm(vec2(p.x * 0.05, p.y * 0.012)) - 0.5;
  float front = radius * (1.0 + 0.62 * lobes) + min(radius, 260.0) * 0.30 * fine + min(radius, 90.0) * 0.28 * blades - length(q);
  // A few drops land around the first spill.
  for (int i = 0; i < 7; i++) {
    float turn = float(i) * 2.399 + 0.4;
    float far = 175.0 + 95.0 * hash(vec2(float(i), 3.0));
    vec2 c = vec2(cos(turn), sin(turn)) * far;
    float size = (7.0 + 17.0 * hash(vec2(float(i), 8.0))) * ease(at(153.0 + float(i) * 3.0, 172.0 + float(i) * 3.0));
    front = max(front, size - length(q - c) * (1.0 + 0.3 * (noise(p * 0.08) - 0.5)) - (size > 0.0 ? 0.0 : 1e4));
  }
  // Blades that catch the light stand above the wet ground for a while.
  float bright = dot(ground, vec3(0.3, 0.6, 0.1));
  float early = 1.0 - at(222.0, 262.0);
  front -= early * min(radius, 60.0) * smoothstep(0.22, 0.62, bright);
  float cover = grow > 0.0 ? smoothstep(-3.0, 14.0, front) : 0.0;

  // Thick wet paint: darker rim, light on its shoulder.
  float body = smoothstep(0.0, 34.0, front);
  float swirl = fbm(p * 0.0042 + vec2(0.0, frame * 0.004) + fbm(p * 0.0021) * 1.6);
  vec3 paint = mix(vec3(0.185, 0.098, 0.045), vec3(0.440, 0.262, 0.125), smoothstep(0.28, 0.78, swirl) * (0.4 + 0.6 * body));
  // Where the layer is thin the ground still shows.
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
  // Thin at the very edge, where the soil shows through.
  vec3 result = mix(ground, mix(ground * vec3(0.46, 0.31, 0.20), stained, smoothstep(0.0, 26.0, front)), cover);

  // The arrow keeps standing in the paint until it runs up the shaft.
  if (frame < 292.0) {
    float zone = max(smoothstep(0.0135, 0.0105, abs(a.y)), 0.0);
    float greenish = smoothstep(0.0, 0.05, ground.g * 1.03 - ground.r);
    float feather = smoothstep(0.05, 0.043, abs(a.y)) * smoothstep(0.02, 0.04, a.x) * smoothstep(0.27, 0.245, a.x) * (1.0 - greenish);
    float standing = max(zone, feather) * smoothstep(-0.006, 0.0, a.x) * smoothstep(1.0, 0.985, a.x);
    float climb = (1.0 - a.x) + 0.10 * (fbm(vec2(a.x * 22.0, a.y * 190.0)) - 0.5) - 1.12 * pow(at(212.0, 268.0), 1.5);
    result = mix(result, ground, standing * cover * smoothstep(-0.004, 0.012, climb));
  }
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
