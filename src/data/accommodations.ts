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
const evening: Photo = {
  src: "/media/images/yurt-evening.webp", width: 1200, height: 900,
  alt: l("A yurt by the lake at dusk, warm light in the open door", "Юрта у озера в сумерках, тёплый свет в открытой двери"),
};
const beds: Photo = {
  src: "/media/images/yurt-beds.webp", width: 1200, height: 900,
  alt: l("Beds with wool blankets around an iron stove, felt carpets on the floor", "Кровати с шерстяными одеялами вокруг железной печи, на полу войлочные ковры"),
};
const tunduk: Photo = {
  src: "/media/images/yurt-tunduk.webp", width: 1200, height: 900,
  alt: l("The tunduk, the round opening at the top of a yurt, seen from inside", "Тундук, круглый свод юрты, вид изнутри"),
};

const amenities = {
  stove: l("Stove", "Печь"),
  bedding: l("Wool blankets and linen", "Шерстяные одеяла и бельё"),
  washroom: l("Shared washroom", "Общая ванная"),
  power: l("Evening electricity", "Электричество вечером"),
};
const meals = l("Breakfast included, lunch and dinner on request", "Завтрак включён, обед и ужин по запросу");

/**
 * Three kinds of yurt; each one of the camp picture belongs to a kind.
 * Places, rooms, amenities and meals are samples until the family confirms them.
 */
export const accommodations: Accommodation[] = [
  {
    id: "family-yurt", name: l("Family yurt", "Семейная юрта"), yurts: [3, 0, 1, 2, 4, 5],
    description: l("One roof for parents, children and grandparents. The door closes and the yurt is yours.", "Одна крыша для родителей, детей и бабушки с дедушкой. Дверь закрывается, и юрта только ваша."),
    places: 6, rooms: 1, amenities: [amenities.stove, amenities.bedding, amenities.washroom], meals,
    photos: [camp, interior, beds, tunduk], bookingCategory: "family-yurt",
  },
  {
    id: "shared-yurt", name: l("Shared yurt", "Общая юрта"), yurts: [10, 6, 7, 8, 9, 11, 12, 13],
    description: l("A bed among fellow riders, tea on the table and stories until the stove goes quiet.", "Кровать рядом с другими всадниками, чай на столе и истории, пока не догорит печь."),
    places: 5, rooms: 1, amenities: [amenities.stove, amenities.bedding, amenities.washroom], meals,
    photos: [beds, interior, tunduk, evening], bookingCategory: "shared-yurt",
  },
  {
    id: "group-yurt", name: l("Group yurt", "Юрта для группы"), yurts: [16, 14, 15, 17, 18, 19],
    description: l("For a riding party that wants to stay together, from dinner to the first cup of tea.", "Для компании, которая хочет держаться вместе: от ужина до первой чашки чая."),
    places: 8, rooms: 1, amenities: [amenities.stove, amenities.bedding, amenities.power], meals,
    photos: [interior, beds, evening, camp], bookingCategory: "group-yurt",
  },
];
