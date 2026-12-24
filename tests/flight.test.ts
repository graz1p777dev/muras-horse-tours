import { describe, expect, it } from "vitest";
import { buildArrow, LENGTH, STRIDE } from "@/mobile/arrowModel";
import { CARDS, cardAt, flightAt, LINE, MOMENT } from "@/mobile/flight";

const steps = Array.from({ length: 1001 }, (_, i) => i / 1000);

describe("flight of the arrow", () => {
  it("moves without jumps", () => {
    for (let i = 1; i < steps.length; i++) {
      const [before, now] = [flightAt(steps[i - 1]), flightAt(steps[i])];
      for (const name of ["x", "y", "size", "pitch", "tilt", "spin", "air", "way", "line", "dent", "burst", "heat"] as const) {
        expect(Math.abs(now[name] - before[name]), `${name} at ${steps[i]}`).toBeLessThan(0.03);
      }
    }
  });

  it("lands without shaking: the tip only goes down and stays a little under the line", () => {
    const landing = steps.filter((at) => at >= 0.742).map((at) => flightAt(at).y);
    landing.slice(1).forEach((y, i) => expect(y).toBeGreaterThanOrEqual(landing[i] - 1e-9));
    const depth = flightAt(1).y - LINE;
    expect(depth).toBeGreaterThan(0.03);
    // The head is a fifth of the arrow; part of it stays outside.
    expect(depth).toBeLessThan(flightAt(1).size * 0.2);
  });

  it("covers the page only after the hit and is calm in the end", () => {
    expect(flightAt(MOMENT.hit).burst).toBe(0);
    expect(flightAt(1)).toMatchObject({ burst: 1, heat: 0, air: 0 });
  });

  it("shows cards one at a time, all gone before the landing", () => {
    for (const at of steps) expect(CARDS.filter((card) => cardAt(card.at, at).shown > 0.9).length).toBeLessThanOrEqual(1);
    for (const card of CARDS) expect(cardAt(card.at, MOMENT.line).shown).toBeLessThan(1);
    for (const card of CARDS) expect(cardAt(card.at, MOMENT.hit).shown).toBe(0);
  });
});

describe("model of the arrow", () => {
  const data = buildArrow();

  it("is light enough for a phone and has no broken numbers", () => {
    expect(data.length % (STRIDE * 3)).toBe(0);
    expect(data.length / STRIDE / 3).toBeLessThan(6000);
    expect(data.every(Number.isFinite)).toBe(true);
  });

  it("reaches from the tip to the nock", () => {
    const heights = Array.from({ length: data.length / STRIDE }, (_, i) => data[i * STRIDE + 1]);
    expect(Math.min(...heights)).toBe(0);
    expect(Math.max(...heights)).toBeCloseTo(LENGTH, 5);
  });
});
