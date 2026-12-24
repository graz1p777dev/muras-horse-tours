import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { copy } from "../src/data/copy";
import { moments, reviews } from "../src/data/reviews";
import { tours } from "../src/data/tours";

/** Every { en, ru } inside a value, with the path to it. */
function texts(value: unknown, path = ""): { path: string; en: unknown; ru: unknown }[] {
  if (!value || typeof value !== "object") return [];
  if ("en" in value || "ru" in value) return [{ path, en: undefined, ru: undefined, ...value }];
  return Object.entries(value).flatMap(([key, item]) => texts(item, `${path}.${key}`));
}

describe("tours", () => {
  it("are the three the family offers", () => {
    expect(tours.map((tour) => tour.id)).toEqual(["bukanade", "two-day", "private"]);
  });

  it("show only the confirmed price: private, 120 USD per day", () => {
    const priced = tours.filter((tour) => tour.prices.length > 0);
    expect(priced.map((tour) => tour.id)).toEqual(["private"]);
    expect(priced[0].prices.map(({ price }) => [price.amount, price.currency, price.unit.en])).toEqual([[120, "USD", "per day"]]);
  });

  it("have 3 or 4 photos each", () => {
    for (const tour of tours) expect([3, 4], tour.id).toContain(tour.photos.length);
  });
});

describe("content", () => {
  it("has a file for every photo", () => {
    const files = [...tours.flatMap((tour) => tour.photos), ...moments.map((moment) => moment.photo)].map((photo) => photo.src);
    files.push(...reviews.flatMap((review) => review.photo ?? []));
    for (const file of files) expect(existsSync(`public${file}`), file).toBe(true);
  });

  it("has every text in English and Russian", () => {
    const { tours: toursCopy, reviews: reviewsCopy, about, photos } = copy;
    const all = texts({ tours, moments, toursCopy, reviewsCopy, about, photos });
    expect(all.length).toBeGreaterThan(80);
    for (const { path, en, ru } of all) {
      expect(String(en ?? "").trim(), `${path}.en`).not.toBe("");
      expect(String(ru ?? "").trim(), `${path}.ru`).not.toBe("");
    }
  });

  it("publishes no review without a name and both languages", () => {
    for (const review of reviews.filter((item) => item.published)) {
      for (const text of [review.name, review.text.en, review.text.ru, review.country.en, review.country.ru]) {
        expect(text.trim(), review.id).not.toBe("");
      }
    }
  });
});
