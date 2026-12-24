import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { BookingSites } from "@/components/guesthouse/BookingButtons";
import { guesthouse, guesthousePhotos } from "@/data/guesthouse";
import { site } from "@/data/site";
import { LanguageProvider } from "@/lib/language";

/** Every object with an `en` or `ru` key, wherever it lies in the data. */
function localized(value: unknown, path = ""): { path: string; text: Record<string, unknown> }[] {
  if (!value || typeof value !== "object") return [];
  if ("en" in value || "ru" in value) return [{ path, text: value as Record<string, unknown> }];
  return Object.entries(value).flatMap(([key, child]) => localized(child, `${path}/${key}`));
}

describe("guest house page", () => {
  it("has a file for every photo", () => {
    for (const photo of Object.values(guesthousePhotos)) {
      expect(existsSync(`public${photo.src}`), photo.src).toBe(true);
    }
  });

  it("has every text in English and Russian", () => {
    const texts = localized({ guesthouse, guesthousePhotos });
    expect(texts.length).toBeGreaterThan(30);
    for (const { path, text } of texts) {
      expect(text.en, path).toMatch(/\S/);
      expect(text.ru, path).toMatch(/[а-яё]|WhatsApp/i);
      expect(`${text.en}${text.ru}`, path).not.toContain("—");
    }
  });

  it("links only to real https pages of booking sites", () => {
    for (const { name, url } of site.bookingSites) {
      expect(name).toMatch(/\S/);
      if (url) expect(new URL(url).protocol).toBe("https:");
    }
  });
});

describe("booking site buttons", () => {
  const original = site.bookingSites;
  afterEach(() => {
    site.bookingSites = original;
  });
  const render = () => renderToStaticMarkup(createElement(LanguageProvider, null, createElement(BookingSites)));

  it("shows a site without a url as text, not as a link", () => {
    site.bookingSites = [{ name: "Booking.com", url: "" }];
    expect(render()).toContain("link coming soon");
    expect(render()).not.toMatch(/<a|<button|tabindex/);
  });

  it("opens a site with a url in a new tab", () => {
    site.bookingSites = [{ name: "Booking.com", url: "" }, { name: "Airbnb", url: "https://example.com/house" }];
    expect(render()).toMatch(/<a href="https:\/\/example.com\/house" target="_blank" rel="noopener noreferrer"/);
    expect(render()).toContain("Book on Airbnb");
  });
});
