import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accommodations } from "../src/data/accommodations";
import { copy } from "../src/data/copy";
import { guesthousePhotos } from "../src/data/guesthouse";
import previews from "../src/data/photo-previews.json";
import { reviews } from "../src/data/reviews";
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

  it("show the prices the family gave", () => {
    const shown = tours.map((tour) => tour.prices.map(({ price }) => price && `${price.about ? "about " : ""}${price.amount} ${price.currency} ${price.unit.en}`));
    expect(shown).toEqual([["180 USD per person", undefined], ["about 137 USD per person"], ["about 120 USD per day"]]);
  });

  it("have 3 or 4 photos each", () => {
    for (const tour of tours) expect([3, 4], tour.id).toContain(tour.photos.length);
  });
});

describe("content", () => {
  it("has a file for every photo", () => {
    const files = [...tours, ...accommodations].flatMap((item) => item.photos.map((photo) => photo.src));
    files.push(...copy.about.photos.map(({ name }) => `/media/images/${name}.webp`));
    for (const file of [...files, ...Object.values(guesthousePhotos).map((photo) => photo.src)]) {
      const name = file.slice(file.lastIndexOf("/") + 1, -5);
      expect(previews, name).toHaveProperty(name);
      for (const width of [480, 800]) expect(existsSync(`public/media/images/${name}-${width}.avif`), name).toBe(true);
    }
    files.push(...reviews.flatMap((review) => review.photo ?? []));
    for (const file of files) expect(existsSync(`public${file}`), file).toBe(true);
  });

  it("has every text in English and Russian", () => {
    const { tours: toursCopy, reviews: reviewsCopy, about, photos } = copy;
    const all = texts({ tours, accommodations, toursCopy, reviewsCopy, about, photos });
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
