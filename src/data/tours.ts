import type { Tour } from "@/types";

const photo = (name: string, en: string, ru: string) => ({
  src: `/media/images/${name}.webp`,
  width: 1200,
  height: 900,
  alt: { en, ru },
});

/** Demo content: durations, routes, group sizes and prices need the owner's confirmation. */
export const tours: Tour[] = [
  {
    id: "one-day",
    name: { en: "One-day ride", ru: "Конная прогулка на день" },
    summary: {
      en: "A first day in the saddle on open pasture, with lunch in a yurt.",
      ru: "Первый день в седле по открытым пастбищам, обед в юрте.",
    },
    duration: { en: "1 day", ru: "1 день" },
    route: { en: "Camp, lakeshore, high pasture, camp", ru: "Лагерь, берег озера, джайлоо, лагерь" },
    capacity: { en: "1 to 8 riders", ru: "1–8 всадников" },
    price: { amount: 60, currency: "USD", unit: { en: "per rider", ru: "с человека" }, demo: true },
    photo: photo("tour-one-day", "Riders crossing green pasture beside a mountain lake", "Всадники на зелёном пастбище у горного озера"),
    service: "horse-tour",
  },
  {
    id: "song-kol-trek",
    name: { en: "Song-Kol trek", ru: "Поход к Сон-Кулю" },
    summary: {
      en: "Over the passes to the lake, sleeping in yurts along the way.",
      ru: "Через перевалы к озеру, с ночёвками в юртах.",
    },
    duration: { en: "3 days, 2 nights", ru: "3 дня, 2 ночи" },
    route: { en: "Valley, mountain pass, Song-Kol, valley", ru: "Долина, перевал, Сон-Куль, долина" },
    capacity: { en: "2 to 8 riders", ru: "2–8 всадников" },
    price: { amount: 240, currency: "USD", unit: { en: "per rider", ru: "с человека" }, demo: true },
    photo: photo("tour-trek", "A line of riders climbing a mountain pass", "Цепочка всадников поднимается на перевал"),
    service: "horse-tour",
  },
  {
    id: "private",
    name: { en: "Private tour", ru: "Индивидуальный тур" },
    summary: {
      en: "Your own guide, your own pace, a route drawn around you.",
      ru: "Свой проводник, свой темп и маршрут под вас.",
    },
    duration: { en: "Your choice", ru: "На ваш выбор" },
    route: { en: "Agreed with your guide", ru: "Согласуем с проводником" },
    capacity: { en: "1 to 4 riders", ru: "1–4 всадника" },
    price: { amount: 120, currency: "USD", unit: { en: "per day", ru: "в день" }, demo: true },
    photo: photo("tour-private", "Two riders at the edge of a lake at sunset", "Два всадника у озера на закате"),
    service: "private-tour",
  },
  {
    id: "group",
    name: { en: "Group tour", ru: "Групповой тур" },
    summary: {
      en: "For friends, families and travel companies riding together.",
      ru: "Для друзей, семей и турфирм, которые едут вместе.",
    },
    duration: { en: "1 to 4 days", ru: "1–4 дня" },
    route: { en: "Song-Kol lakeshore and pastures", ru: "Берег Сон-Куля и пастбища" },
    capacity: { en: "6 to 14 riders", ru: "6–14 всадников" },
    price: { amount: 50, currency: "USD", unit: { en: "per rider, per day", ru: "с человека в день" }, demo: true },
    photo: photo("tour-group", "A group of riders gathered near white yurts", "Группа всадников возле белых юрт"),
    service: "group-tour",
  },
];
