import type { Review } from "@/types";

/**
 * Only genuine reviews belong here. The entries below are empty frames, not testimonials:
 * replace them and set `demo: false`.
 */
export const reviews: Review[] = [1, 2, 3].map((n) => ({
  id: `demo-${n}`,
  quote: {
    en: "A real guest's words will go here.",
    ru: "Здесь появятся слова настоящего гостя.",
  },
  author: { en: "Guest name, country", ru: "Имя гостя, страна" },
  demo: true,
}));
