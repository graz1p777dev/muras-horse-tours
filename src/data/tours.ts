import type { Localized, Photo, Tour } from "@/types";

const l = (en: string, ru: string): Localized => ({ en, ru });

/** Sample photos: replace the file of the same name in media/photos and run `npm run media:photos`. */
const photo = (name: string, en: string, ru: string, width = 1200, height = 900): Photo => ({
  src: `/media/images/${name}.webp`,
  width,
  height,
  alt: { en, ru },
});

const term = {
  riding: l("Riding", "Верхом"),
  nights: l("Nights", "Ночёвки"),
  start: l("Start", "Начало"),
  route: l("Route", "Маршрут"),
  riders: l("Riders", "Всадники"),
  guide: l("Guide", "Проводник"),
  length: l("Length", "Срок"),
};

/**
 * PRICES. An empty list shows "Price on request". When the family confirms prices, write them like this
 * (0 stands for the real amount):
 *
 *   prices: [
 *     { label: l("Joining a group", "В группе"), price: { amount: 0, currency: "USD", unit: l("per person", "с человека") } },
 *     { label: l("Private", "Индивидуально"), price: { amount: 0, currency: "USD", unit: l("per person", "с человека") } },
 *   ],
 */
export const tours: Tour[] = [
  {
    id: "bukanade",
    name: l("Bukanade Horse Riding Tour", "Конный тур Bukanade"),
    summary: l(
      "A ride to a yurt camp at Song-Kol, a full day by the lake and two nights under a felt roof.",
      "Верхом до юрточного лагеря на Сон-Куле, целый день у озера и две ночи под войлочной крышей.",
    ),
    duration: l("3 days, 2 nights", "3 дня, 2 ночи"),
    facts: [
      { term: term.start, value: l("Day 1, about 13:00", "День 1, около 13:00") },
      { term: term.riding, value: l("About 4 to 5 hours on day 1, about 3 hours on day 2", "Около 4–5 часов в первый день, около 3 часов во второй") },
      { term: term.nights, value: l("Yurt camp at Song-Kol", "Юрточный лагерь на Сон-Куле") },
    ],
    days: [
      {
        label: l("Day 1", "День 1"),
        title: l("Welcome and horse riding", "Встреча и дорога верхом"),
        text: l(
          "Around 13:00 you meet the team, your guide and the horses, already prepared for the road. We ride for about 4 to 5 hours and reach the camp towards evening, in time for dinner. After that, a walk, fresh air and rest.",
          "Около 13:00 вы знакомитесь с командой, проводником и уже подготовленными лошадьми. Едем примерно 4–5 часов и к вечеру, как раз к ужину, приезжаем в лагерь. Потом прогулка, природа и отдых.",
        ),
      },
      {
        label: l("Day 2", "День 2"),
        title: l("Exploring Song-Kol", "Знакомство с Сон-Кулем"),
        text: l(
          "After breakfast we ride for about 3 hours along the shore, past rocks and open pasture with mountains all around. Where the ground is good we can go faster, if your skills and safety allow. Then lunch in camp and free time. For the evening we can arrange:",
          "После завтрака едем около 3 часов вдоль берега, мимо скал и открытых пастбищ, вокруг горы. Где позволяет дорога, можно ехать быстрее, если хватает опыта и это безопасно. Потом обед в лагере и свободное время. Вечером можем устроить:",
        ),
        points: [
          l("a small concert", "небольшой концерт"),
          l("a campfire under the stars", "костёр под звёздами"),
          l("an introduction to Kyrgyz culture", "знакомство с кыргызской культурой"),
          l("small traditional activities", "небольшие традиционные занятия"),
        ],
      },
      {
        label: l("Day 3", "День 3"),
        title: l("Departure", "Отъезд"),
        text: l("Breakfast, packing, and the journey comes to an end.", "Завтрак, сборы, и путешествие подходит к концу."),
      },
    ],
    prices: [],
    photos: [
      photo("tour-group", "A group of riders gathered near white yurts", "Группа всадников возле белых юрт"),
      photo("guests-riding", "The view from the saddle on the way to the lake", "Вид из седла по дороге к озеру"),
      photo("yurt-exterior", "A white felt yurt on green pasture near the water", "Белая войлочная юрта на зелёном пастбище у воды"),
      photo("yurt-interior", "Inside a yurt: felt carpets, a stove and a table set for tea", "Внутри юрты: войлочные ковры, печь и накрытый к чаю стол", 1344, 756),
    ],
    service: "horse-tour",
  },
  {
    id: "two-day",
    name: l("Two-Day Horse Riding Tour", "Двухдневный конный тур"),
    summary: l(
      "Over the mountain passes to Song-Kol, with a quiet evening at our guesthouse before the ride.",
      "Через горные перевалы к Сон-Кулю. Накануне спокойный вечер в нашем гестхаусе.",
    ),
    duration: l("2 days, 1 night", "2 дня, 1 ночь"),
    facts: [
      { term: term.start, value: l("Our guesthouse, the evening before", "Наш гестхаус, вечером накануне") },
      { term: term.riding, value: l("About 4 to 5 hours on day 1", "Около 4–5 часов в первый день") },
      { term: term.nights, value: l("A yurt at Song-Kol", "Юрта на Сон-Куле") },
    ],
    days: [
      {
        label: l("The evening before", "Накануне"),
        title: l("Rest at our guesthouse", "Отдых в гестхаусе"),
        text: l("You come to us in the evening, rest from the road and sleep at the guesthouse.", "Вы приезжаете к нам вечером, отдыхаете с дороги и ночуете в гестхаусе."),
      },
      {
        label: l("Day 1", "День 1"),
        title: l("Over the passes to Song-Kol", "Через перевалы к Сон-Кулю"),
        text: l(
          "After breakfast we set off. The ride over the mountain passes takes about 4 to 5 hours, and you spend the night in a yurt.",
          "После завтрака отправляемся в путь. Дорога верхом через горные перевалы занимает около 4–5 часов, ночуете вы в юрте.",
        ),
      },
      {
        label: l("Day 2", "День 2"),
        title: l("The way back", "Обратный путь"),
        text: l("Morning in the mountains, then the way back. You return around midday.", "Утро в горах и дорога обратно. Возвращаемся около полудня."),
      },
    ],
    prices: [],
    photos: [
      photo("tour-trek", "A line of riders climbing a mountain pass", "Цепочка всадников поднимается на перевал"),
      photo("yurt-evening", "A yurt by the lake at dusk, warm light in the open door", "Юрта у озера в сумерках, тёплый свет в открытой двери"),
      photo("yurt-beds", "Beds with wool blankets around an iron stove", "Кровати с шерстяными одеялами вокруг железной печи"),
    ],
    service: "horse-tour",
  },
  {
    id: "private",
    name: l("Private Horse Riding Tour", "Индивидуальный конный тур"),
    summary: l(
      "Your own guide, your own pace and a route shaped around you. Tell us on WhatsApp what you would like, and our manager will agree the details with you.",
      "Свой проводник, свой темп и маршрут под вас. Напишите в WhatsApp, чего вам хочется, и менеджер согласует с вами детали.",
    ),
    duration: l("As many days as you like", "Сколько дней, решаете вы"),
    facts: [
      { term: term.riders, value: l("1 to 4", "От 1 до 4") },
      { term: term.guide, value: l("Rides only with you", "Едет только с вами") },
      { term: term.route, value: l("Planned around your wishes", "Составим по вашим пожеланиям") },
      { term: term.length, value: l("By agreement", "По договорённости") },
    ],
    prices: [{ price: { amount: 120, currency: "USD", unit: l("per day", "в день") } }],
    photos: [
      photo("tour-private", "Two riders at the edge of a lake at sunset", "Два всадника у озера на закате"),
      photo("tour-one-day", "Two riders on green pasture beside a mountain lake", "Два всадника на зелёном пастбище у горного озера"),
      photo("yurt-tunduk", "The tunduk, the round opening at the top of a yurt, seen from inside", "Тундук, круглый свод юрты, вид изнутри"),
    ],
    service: "private-tour",
  },
];
