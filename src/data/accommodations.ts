import type { Accommodation, Localized, Photo } from "@/types";

const l = (en: string, ru: string): Localized => ({ en, ru });

const interior: Photo = {
  src: "/media/images/yurt-interior.webp", width: 1344, height: 756,
  alt: l("Inside a yurt: felt carpets, low beds and a table set for tea", "Внутри юрты: войлочные ковры, низкие кровати и накрытый к чаю стол"),
};
const camp: Photo = {
  src: "/media/images/yurt-exterior.webp", width: 1200, height: 900,
  alt: l("A white felt yurt on green pasture in evening light", "Белая войлочная юрта на зелёном пастбище в вечернем свете"),
};
const clay: Photo = {
  src: "/media/images/clay-house.webp", width: 1200, height: 900,
  alt: l("A small clay house with a wooden door", "Небольшой глиняный дом с деревянной дверью"),
};

const amenities = {
  stove: l("Stove", "Печь"),
  bedding: l("Wool blankets and linen", "Шерстяные одеяла и бельё"),
  washroom: l("Shared washroom", "Общая ванная"),
  lakeView: l("Lake view", "Вид на озеро"),
  power: l("Evening electricity", "Электричество вечером"),
};
const meals = l("Breakfast included, lunch and dinner on request", "Завтрак включён, обед и ужин по запросу");
const perNight = l("per person, per night", "с человека за ночь");
const price = (amount: number) => ({ amount, currency: "USD" as const, unit: perNight, demo: true });

/**
 * Demo content: capacities, amenities, meals and prices need the owner's confirmation.
 * `hotspot` is measured on the last frame of the song-kol sequence. Re-measure it when
 * the real footage replaces the stand-in (see docs/MEDIA.md).
 */
export const accommodations: Accommodation[] = [
  {
    id: "family-yurt", name: l("Family yurt", "Семейная юрта"), type: "yurt", hotspot: { x: 0.161, y: 0.807 },
    description: l("The widest circle, with room for children and grandparents under one roof.", "Самый широкий круг: под одной крышей хватит места и детям, и бабушке с дедушкой."),
    capacity: 6, beds: 6, amenities: [amenities.stove, amenities.bedding, amenities.washroom], meals, price: price(25),
    photos: [camp, interior], bookingCategory: "family-yurt",
  },
  {
    id: "shared-yurt", name: l("Shared yurt", "Общая юрта"), type: "yurt", hotspot: { x: 0.324, y: 0.778 },
    description: l("A bed among fellow riders, tea on the table and stories until the stove goes quiet.", "Кровать рядом с другими всадниками, чай на столе и истории, пока не догорит печь."),
    capacity: 5, beds: 5, amenities: [amenities.stove, amenities.bedding, amenities.washroom], meals, price: price(18),
    photos: [interior, camp], bookingCategory: "shared-yurt",
  },
  {
    id: "couple-yurt", name: l("Yurt for two", "Юрта для двоих"), type: "yurt", hotspot: { x: 0.503, y: 0.784 },
    description: l("A yurt to yourselves, with the door facing the water.", "Юрта только для вас, дверью к воде."),
    capacity: 2, beds: 1, amenities: [amenities.stove, amenities.bedding, amenities.lakeView], meals, price: price(35),
    photos: [camp, interior], bookingCategory: "couple-yurt",
  },
  {
    id: "group-yurt", name: l("Group yurt", "Юрта для группы"), type: "yurt", hotspot: { x: 0.693, y: 0.755 },
    description: l("For a riding party that wants to stay together.", "Для компании, которая хочет держаться вместе."),
    capacity: 8, beds: 8, amenities: [amenities.stove, amenities.bedding, amenities.power], meals, price: price(16),
    photos: [interior, camp], bookingCategory: "group-yurt",
  },
  {
    id: "triple-yurt", name: l("Yurt for three", "Юрта для троих"), type: "yurt", hotspot: { x: 0.845, y: 0.735 },
    description: l("A small yurt at the edge of camp, a few steps from the horses.", "Небольшая юрта на краю лагеря, в паре шагов от лошадей."),
    capacity: 3, beds: 3, amenities: [amenities.stove, amenities.bedding, amenities.washroom], meals, price: price(22),
    photos: [interior, camp], bookingCategory: "triple-yurt",
  },
  {
    id: "clay-house", name: l("Clay house", "Глиняный дом"), type: "clay-house", hotspot: { x: 0.791, y: 0.632 },
    description: l("Thick earthen walls that stay cool at noon and warm at night.", "Толстые глиняные стены: прохладно в полдень, тепло ночью."),
    capacity: 4, beds: 3, amenities: [amenities.stove, amenities.bedding, amenities.power], meals, price: price(30),
    photos: [clay], bookingCategory: "clay-house",
  },
];
