import type { Localized, Photo, Tour } from "@/types";

const l = (en: string, ru: string): Localized => ({ en, ru });

/** Photos from the family's own rides: media/photos, then `npm run media:photos`. */
const photo = (name: string, en: string, ru: string): Photo => ({
  src: `/media/images/${name}.webp`,
  width: 1200,
  height: 900,
  alt: { en, ru },
});

const group = l("Joining a group", "В составе группы");
const perPerson = l("per person", "с человека");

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
 * PRICES from the family. A line without `price` says that it is agreed on WhatsApp. The two-day tour costs
 * about 12,000 som: 137 USD at the National Bank rate of 87.45 som (December 2026). Recount it when the rate moves.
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
    prices: [
      { label: group, price: { amount: 180, currency: "USD", unit: perPerson } },
      { label: l("Private, 1 to 4 riders", "Индивидуально, от 1 до 4 человек") },
    ],
    photos: [
      photo("ride-lake", "Riders on a path above the lake", "Всадники на тропе над озером"),
      photo("ride-tower", "The whole group on horseback in front of an old stone tower", "Вся группа верхом у старой каменной башни"),
      photo("ride-pasture", "Riding across the pasture, seen from the saddle", "Дорога через пастбище, вид из седла"),
      photo("camp-yurts", "White yurts with black felt borders, mountains behind them", "Белые юрты с чёрной войлочной каймой, за ними горы"),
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
    prices: [{ label: group, price: { amount: 137, currency: "USD", unit: perPerson, about: true } }],
    photos: [
      photo("ride-trail", "Riders coming up a mountain trail, the valley far below", "Всадники поднимаются по горной тропе, далеко внизу долина"),
      photo("ride-climb", "A steep climb on horseback, seen from behind", "Крутой подъём верхом, вид сзади"),
      photo("ride-rest", "The group resting on a green slope, horses grazing behind", "Группа отдыхает на зелёном склоне, позади пасутся лошади"),
      photo("yurt-door", "The view through the carved door of a yurt, horses in the distance", "Вид через резную дверь юрты, вдали лошади"),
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
    prices: [{ price: { amount: 120, currency: "USD", unit: l("per day", "в день"), about: true } }],
    photos: [
      photo("ride-hello", "A guest on a black horse, waving", "Гостья на вороном коне машет рукой"),
      photo("ride-valley", "Riders on the pass, the valley behind them", "Всадники на перевале, за ними долина"),
      photo("lake-evening", "Four guests on the shore after sunset", "Четверо гостей на берегу после заката"),
    ],
    service: "private-tour",
  },
];
