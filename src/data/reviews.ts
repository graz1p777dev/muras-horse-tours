import type { Localized, Photo, Review } from "@/types";

const l = (en: string, ru: string): Localized => ({ en, ru });

/**
 * GUESTS' REVIEWS
 *
 * Add:    copy the template below into the list and fill it in with the guest's own words, in both languages.
 * Edit:   change the text here.
 * Hide:   published: false.
 * Remove: delete the entry.
 *
 * Only genuine reviews, only with the guest's permission. A photo is optional: put the file
 * in public/media/images and write its address in `photo`.
 *
 * TEMPLATE, not a review:
 *   {
 *     id: "review-1",
 *     name: "GUEST NAME",
 *     country: l("COUNTRY", "СТРАНА"),
 *     text: l("TEXT IN ENGLISH", "ТЕКСТ ПО-РУССКИ"),
 *     photo: "/media/images/FILE.webp",
 *     published: false,
 *   },
 */
export const reviews: Review[] = [];

/**
 * FROM THE SADDLE: a photo, its title and a few words for the back of the card.
 * Sample photos. To replace one, change the file in media/photos (`npm run media:photos`) or its name in the first line.
 */
const moment = (file: string, alt: Localized, title: Localized, text: Localized) => ({
  photo: { src: `/media/images/${file}.webp`, width: 1200, height: 900, alt } satisfies Photo,
  title,
  text,
});

export const moments = [
  moment(
    "guests-riding",
    l("The view from the saddle on the way to the lake", "Вид из седла по дороге к озеру"),
    l("Across the mountain pastures", "По горным пастбищам"),
    l(
      "Open grass, a path worn by hooves, and the lake between the horse's ears. After the first hour you stop thinking about the reins and start looking around.",
      "Открытая трава, тропа, протоптанная копытами, и озеро между ушами лошади. Через час уже не думаешь о поводьях, а просто смотришь вокруг.",
    ),
  ),
  moment(
    "yurt-interior",
    l("Inside a yurt: felt carpets, a stove and a table set for tea", "Внутри юрты: войлочные ковры, печь и накрытый к чаю стол"),
    l("Life in a yurt", "Жизнь в юрте"),
    l(
      "A wooden frame, felt and rope: a home that can be packed up and moved to new grass. Inside there are carpets, a warm stove and light falling from the round opening above.",
      "Деревянный каркас, войлок и верёвки: дом, который можно собрать и перевезти на новое пастбище. Внутри ковры, тёплая печь и свет из круглого отверстия наверху.",
    ),
  ),
  moment(
    "yurt-evening",
    l("A yurt by the lake at dusk, warm light in the open door", "Юрта у озера в сумерках, тёплый свет в открытой двери"),
    l("Evening near Song-Kol", "Вечер у Сон-Куля"),
    l(
      "The wind drops, smoke rises from the stove and the first stars come out over the water. It gets cold quickly at three thousand metres, so bring a warm jacket even in summer.",
      "Ветер стихает, над печной трубой поднимается дым, над водой загораются первые звёзды. На трёх тысячах метров быстро холодает, возьмите тёплую куртку даже летом.",
    ),
  ),
  moment(
    "guests-tea",
    l("Hands breaking bread over a table with tea", "Руки ломают лепёшку над столом с чаем"),
    l("Bread, tea and company", "Хлеб, чай и разговор"),
    l(
      "Bread is broken by hand and shared by everyone at the table. There is cream and jam beside it, and your bowl of tea does not stay empty for long.",
      "Лепёшку ломают руками и делят на всех за столом. Рядом сливки и варенье, а пиала с чаем долго пустой не стоит.",
    ),
  ),
];
