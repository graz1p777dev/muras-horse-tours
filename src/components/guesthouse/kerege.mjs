/**
 * Draws kerege.svg, the lattice wall of a yurt: `node src/components/guesthouse/kerege.mjs`.
 * Two layers of bent willow poles, tied with leather where they cross. The page uses it as a mask.
 */
import { writeFileSync } from "node:fs";

const WIDTH = 1600;
const HEIGHT = 900;
const STEP = 124; // between neighbouring poles of one layer
const LEAN = 560; // how far a pole goes sideways from top to bottom
const TOP = 34;

// Always the same "random" numbers, so that the drawing does not change from run to run.
let seed = 7;
const random = (spread) => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647 - 0.5) * 2 * spread;
};
const n = (value) => +value.toFixed(1);

/** Side shift of a pole at height y: steeper at the top, the bend that gives the wall its belly. */
const makePole = (origin, direction) => {
  const shift = random(5);
  const bend = 0.095 + random(0.012);
  const top = TOP + random(9);
  const x = (y) => {
    const u = y / HEIGHT;
    return origin + shift + direction * LEAN * (u - bend * Math.sin(Math.PI * u));
  };
  return { x, top, width: 11 + random(1.4) };
};

const line = ({ x, top }, dx = 0) => {
  const points = [];
  for (let y = top; y < HEIGHT + 60; y += 60) points.push(`${n(x(y) + dx)} ${n(y)}`);
  return `M${points.join("L")}`;
};

const back = [];
const front = [];
for (let origin = -LEAN; origin < WIDTH + LEAN + STEP; origin += STEP) {
  back.push(makePole(origin, 1));
  front.push(makePole(origin + 72, -1));
}

const knots = [];
for (const a of back) {
  for (const b of front) {
    let low = Math.max(a.top, b.top) + 8;
    let high = HEIGHT;
    const gap = (y) => a.x(y) - b.x(y);
    if (gap(low) > 0 || gap(high) < 0) continue;
    while (high - low > 0.1) {
      const middle = (low + high) / 2;
      if (gap(middle) < 0) low = middle;
      else high = middle;
    }
    const x = a.x(low);
    if (x < -20 || x > WIDTH + 20) continue;
    const turn = n(random(14));
    knots.push(
      `<g transform="translate(${n(x)} ${n(low)})rotate(${turn})"><path d="M-8.5-3.4Q0-6.4 8.5-3.4Q10 0 8.5 3.4Q0 6.4-8.5 3.4Q-10 0-8.5-3.4Z"/><path d="M5 3Q9 9 7 ${n(15 + random(3))}M3 4Q4 9 ${n(1 + random(2))} 14" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"/></g>`,
    );
  }
}

const poles = (list) =>
  list.map((pole) => `<path d="${line(pole)}" stroke-width="${n(pole.width)}"/>`).join("");
/** A darker edge on one side makes a flat strip look like a round stick. */
const edges = (list) => list.map((pole) => `<path d="${line(pole, pole.width / 2 - 0.6)}"/>`).join("");
const gaps = front.map((pole) => `<path d="${line(pole)}" stroke-width="${n(pole.width + 6)}"/>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}"><mask id="g" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDTH}" height="${HEIGHT}"><path fill="#fff" d="M0 0H${WIDTH}V${HEIGHT}H0Z"/><g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">${gaps}</g></mask><g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round"><g mask="url(#g)"><g opacity=".5">${poles(back)}</g><g stroke-width="1.6" opacity=".6">${edges(back)}</g></g><g opacity=".66">${poles(front)}</g><g stroke-width="1.6" opacity=".7">${edges(front)}</g></g>${knots.join("")}</svg>\n`;

writeFileSync(new URL("./kerege.svg", import.meta.url), svg);
console.log(`${back.length + front.length} poles, ${knots.length} knots, ${Math.round(svg.length / 1024)} KB`);
