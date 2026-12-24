/**
 * The arrow as geometry, built once in the browser: a three-bladed steel head like those of the steppe archers,
 * a wooden shaft and three feathers. The tip is at the origin, the shaft goes up along y, LENGTH units long.
 */
export const LENGTH = 10;
/** Which surface a triangle belongs to; the shader paints each one. */
export const MATERIAL = { steel: 0, gold: 1, thread: 2, wood: 3, feather: 4, horn: 5 } as const;
/** Numbers per vertex: position, normal, place on the surface (u, v), material. */
export const STRIDE = 9;

type Vec = [number, number, number];

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Value of a list of [y, value] points, smooth between them. */
export function curve(points: readonly (readonly [number, number])[], y: number): number {
  const next = points.findIndex(([at]) => at > y);
  if (next === 0) return points[0][1];
  if (next === -1) return points[points.length - 1][1];
  const [[a, from], [b, to]] = [points[next - 1], points[next]];
  const t = (y - a) / (b - a);
  return mix(from, to, t);
}

/** Half width of a blade from the tip to its barbs. */
const EDGE = [[0, 0], [0.18, 0.055], [0.5, 0.15], [0.9, 0.255], [1.3, 0.345], [1.62, 0.405], [1.86, 0.43]] as const;
/** The iron the blades stand on. */
const CORE = [[0, 0], [0.4, 0.03], [1, 0.065], [1.55, 0.085], [2.05, 0.1]] as const;
const SOCKET = 1.55;
const BARB = 1.86;

export function buildArrow(): Float32Array {
  const out: number[] = [];
  const triangle = (points: [Vec, Vec, Vec], normals: [Vec, Vec, Vec], places: [number, number][], material: number) => {
    for (let i = 0; i < 3; i++) out.push(...points[i], ...normals[i], ...places[i], material);
  };
  const quad = (p: [Vec, Vec, Vec, Vec], n: [Vec, Vec, Vec, Vec], uv: [number, number][], material: number) => {
    triangle([p[0], p[1], p[2]], [n[0], n[1], n[2]], [uv[0], uv[1], uv[2]], material);
    triangle([p[0], p[2], p[3]], [n[0], n[2], n[3]], [uv[0], uv[2], uv[3]], material);
  };
  const faceNormal = (a: Vec, b: Vec, c: Vec): Vec => {
    const u = b.map((value, i) => value - a[i]);
    const v = c.map((value, i) => value - a[i]);
    const n: Vec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const size = Math.hypot(...n) || 1;
    return n.map((value) => value / size) as Vec;
  };

  /** A turned part: radius at every y. */
  const turned = (profile: readonly (readonly [number, number])[], material: number, sides = 20) => {
    for (let i = 1; i < profile.length; i++) {
      const [[y0, r0], [y1, r1]] = [profile[i - 1], profile[i]];
      const slope = (r0 - r1) / (y1 - y0 || 1);
      const at = (side: number, y: number, r: number): [Vec, Vec] => {
        const [c, s] = [Math.cos((side / sides) * TAU), Math.sin((side / sides) * TAU)];
        const size = Math.hypot(1, slope);
        return [[c * r, y, s * r], [c / size, slope / size, s / size]];
      };
      for (let side = 0; side < sides; side++) {
        const corners = [at(side, y0, r0), at(side + 1, y0, r0), at(side + 1, y1, r1), at(side, y1, r1)];
        const [u0, u1] = [side / sides, (side + 1) / sides];
        quad(corners.map(([p]) => p) as [Vec, Vec, Vec, Vec], corners.map(([, n]) => n) as [Vec, Vec, Vec, Vec], [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], material);
      }
    }
  };

  // Blades: ground in two bevels, sharp outside, with barbs that point back.
  for (let blade = 0; blade < 3; blade++) {
    const angle = (blade / 3) * TAU + 0.5;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const place = (r: number, y: number, side: number): Vec => [c * r - s * side, y, s * r + c * side];
    const steps = 28;
    for (const side of [1, -1]) {
      for (let i = 0; i < steps; i++) {
        const [y0, y1] = [(i / steps) * BARB, ((i + 1) / steps) * BARB];
        const row = (y: number) => {
          const edge = curve(EDGE, y);
          // Behind the socket the blade is cut away towards the barb.
          const inner = Math.min(edge, Math.max(curve(CORE, y) * 0.7, y > SOCKET - 0.1 ? mix(0.06, 0.43, ((y - SOCKET + 0.1) / (BARB - SOCKET + 0.1)) ** 0.8) : 0));
          const ridge = mix(inner, edge, 0.56);
          const thick = 0.034 * Math.min(1, y / 0.5) * Math.min(1, (edge - inner) / 0.12);
          return { inner: place(inner, y, side * thick), ridge: place(ridge, y, side * thick * 0.86), edge: place(edge, y, 0) };
        };
        const [a, b] = [row(y0), row(y1)];
        for (const [p, u0, u1] of [
          [[a.inner, a.ridge, b.ridge, b.inner], 0, 0.56],
          [[a.ridge, a.edge, b.edge, b.ridge], 0.56, 1],
        ] as [[Vec, Vec, Vec, Vec], number, number][]) {
          let n = faceNormal(p[0], p[1], p[2]);
          if (Math.hypot(...n) < 0.5) n = faceNormal(p[0], p[2], p[3]);
          const outward = n[0] * -s * side + n[2] * c * side;
          if (outward < 0) n = n.map((value) => -value) as Vec;
          quad(p, [n, n, n, n], [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], MATERIAL.steel);
        }
      }
    }
  }
  turned(CORE.map(([y, r]) => [y, r] as const), MATERIAL.steel);

  // Two golden rings hold the thread that ties the head to the wood.
  const ring = (y: number, r: number, width: number) =>
    turned(Array.from({ length: 9 }, (_, i) => [y + (i / 8) * width, r + Math.sin((i / 8) * Math.PI) * width * 0.42] as const), MATERIAL.gold, 28);
  ring(2.0, 0.1, 0.1);
  turned([[2.08, 0.104], [2.62, 0.098]], MATERIAL.thread);
  ring(2.6, 0.094, 0.07);
  turned([[2.66, 0.082], [5, 0.088], [7.2, 0.084], [9.62, 0.076]], MATERIAL.wood);
  ring(7.02, 0.084, 0.05);
  turned([[7.07, 0.092], [7.3, 0.09]], MATERIAL.thread);
  turned([[9.36, 0.084], [9.6, 0.084]], MATERIAL.thread);
  turned([[9.6, 0.082], [9.72, 0.1], [9.94, 0.098], [LENGTH, 0.08], [LENGTH, 0]], MATERIAL.horn);

  // Feathers: slightly twisted around the shaft, so that the arrow turns in flight.
  const [across, along] = [5, 26];
  for (let feather = 0; feather < 3; feather++) {
    const vertex = (u: number, v: number): Vec => {
      const y = 7.32 + v * 2.05 + u * 0.24 * v;
      const height = 0.5 * Math.min(1, (v / 0.62) ** 0.75) * (v > 0.9 ? 1 - (v - 0.9) * 1.2 : 1);
      const angle = (feather / 3) * TAU + 0.5 + TAU / 6 + v * 0.34 + u * u * 0.2;
      const r = 0.075 + u * height;
      return [Math.cos(angle) * r, y, Math.sin(angle) * r];
    };
    for (let i = 0; i < across; i++) {
      for (let j = 0; j < along; j++) {
        const uv: [number, number][] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => [x / across, y / along]);
        const p = uv.map(([u, v]) => vertex(u, v)) as [Vec, Vec, Vec, Vec];
        const n = faceNormal(p[0], p[1], p[2]).some(Number.isNaN) ? ([1, 0, 0] as Vec) : faceNormal(p[1], p[2], p[3]);
        quad(p, [n, n, n, n], uv, MATERIAL.feather);
      }
    }
  }
  return new Float32Array(out);
}
