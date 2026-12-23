/**
 * Flags on the poles of the camp and the swing next to it, drawn over the still picture.
 * The same code paints them into the film, so the cloth keeps waving when the film hands over to the page.
 * Coordinates are shares of the camp picture, y down.
 */

/** Order of the flags in the atlas, left to right, as they stand in the camp. */
export const FLAG_ORDER = ["kz", "de", "kg", "fr", "kr"] as const;

/** Seconds the cloth has been waving when the film ends and the page takes over. */
export const FLAGS_AT_FILM_END = 5.5;

export const CAMP_GLSL = /* glsl */ `
const float CAMP_ASPECT = 16.0 / 9.0;
// Pole: x at the top, y of the top, lean of the pole (x per y), width of the flag.
const vec4 POLES[5] = vec4[5](
  vec4(0.8256, 0.4290, -0.0104, 0.0370),
  vec4(0.8518, 0.4290, -0.0104, 0.0370),
  vec4(0.8827, 0.2130, -0.0104, 0.1040),
  vec4(0.9106, 0.4290, -0.0121, 0.0370),
  vec4(0.9456, 0.4275, -0.0150, 0.0370)
);

float poleX(int i, float y) { return POLES[i].x + (y - POLES[i].y) * POLES[i].z; }

/** Paints flag i over the picture. The cloth only bends: its pattern keeps its proportions. */
vec3 flag(vec3 under, sampler2D atlas, int i, vec2 uv, vec2 texel, float time) {
  vec4 pole = POLES[i];
  float height = pole.w * CAMP_ASPECT * (i == 2 ? 0.6 : 0.6667);
  vec2 at = vec2(uv.x - poleX(i, uv.y) - 0.0008, uv.y - pole.y - 0.007);
  if (at.x < -0.002 || at.x > pole.w * 1.02 || at.y < -height * 0.35 || at.y > height * 1.5) return under;
  float big = i == 2 ? 1.0 : 0.0;
  float phase = float(i) * 1.7;
  float t = time * mix(1.16, 1.0, big) + phase;
  float gust = 0.82 + 0.18 * sin(time * 0.53 + phase);
  float u = at.x / (pole.w * (0.955 + 0.02 * sin(t * 1.1)));
  float free = smoothstep(0.0, 0.45, u);
  float down = at.y / height;
  // Two waves run along the cloth towards its free end, a little later at the bottom.
  float a = 7.4 * u - 4.6 * t - 0.9 * down;
  float b = 15.5 * u - 7.3 * t + 1.9 * down + 1.3;
  float lift = gust * free * (0.040 * sin(a) + 0.010 * sin(b)) + 0.06 * u * u - 0.02 * free;
  float v = down - lift;
  float slope = gust * free * (cos(a) + 0.55 * cos(b));
  vec2 px = texel / vec2(pole.w, height) * 0.8;
  float edge = 1.0 + 0.006 * sin(b + v * 5.0) * free;
  float cover = smoothstep(-px.x, px.x, u) * smoothstep(-px.x, px.x, edge - u) * smoothstep(-px.y, px.y, v) * smoothstep(-px.y, px.y, 1.0 - v);
  if (cover <= 0.0) return under;
  // Poles that stand nearer hide the cloth behind them.
  for (int k = i + 1; k < 5; k++) {
    if (uv.y > POLES[k].y) cover *= smoothstep(0.0011, 0.0018, abs(uv.x - poleX(k, uv.y)));
  }
  float level = log2(max(1.0, 512.0 * texel.x / pole.w));
  vec3 cloth = textureLod(atlas, vec2((float(i) + clamp(u, 0.012, 0.988)) / 5.0, clamp(v, 0.015, 0.985)), level).rgb;
  cloth = mix(vec3(dot(cloth, vec3(0.3, 0.6, 0.1))), cloth, 0.86);
  float light = 0.76 + 0.17 * slope + 0.05 * sin(a * 0.5 + v * 3.0);
  float hem = 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.035, u));
  vec3 lit = cloth * light * hem * vec3(1.04, 0.965, 0.86) + vec3(0.05, 0.036, 0.02) * max(slope, 0.0);
  return mix(under, lit, cover);
}

vec3 flags(vec3 under, sampler2D atlas, vec2 uv, float time) {
  vec2 texel = fwidth(uv);
  if (uv.x < 0.8 || uv.y < 0.15 || uv.y > 0.6) return under;
  for (int i = 0; i < 5; i++) under = flag(under, atlas, i, uv, texel, time);
  return under;
}

/** Where to read the picture so that the seat of the swing drifts to and fro. */
vec2 swing(vec2 uv, float time) {
  vec2 seat = vec2(0.1365, 0.775);
  float hang = clamp((uv.y - 0.56) / (seat.y - 0.56), 0.0, 1.0);
  float side = 1.0 - smoothstep(0.021, 0.029, abs(uv.x - seat.x));
  float below = 1.0 - smoothstep(0.788, 0.81, uv.y);
  return uv - vec2(0.0036 * sin(time * 1.25) * hang * side * below, 0.0);
}
`;
