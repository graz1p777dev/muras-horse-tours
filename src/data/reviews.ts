import type { Photo, Review } from "@/types";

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

const photo = (name: string, en: string, ru: string): Photo => ({ src: `/media/images/${name}.webp`, width: 1200, height: 900, alt: { en, ru } });

/** Demo photos: replace the files in media/photos and run `npm run media:photos`. */
export const photos: Photo[] = [
  photo("guests-riding", "The view from the saddle on the way to the lake", "Вид из седла по дороге к озеру"),
  photo("guests-tea", "Guests breaking bread over tea in a yurt", "Гости ломают лепёшку за чаем в юрте"),
  photo("tour-group", "A group of riders gathered near white yurts", "Группа всадников возле белых юрт"),
];
