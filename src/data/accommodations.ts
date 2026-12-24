import type { Accommodation, Localized, Photo } from "@/types";

const l = (en: string, ru: string): Localized => ({ en, ru });

const photo = (name: string, en: string, ru: string): Photo => ({ src: `/media/images/${name}.webp`, width: 1200, height: 900, alt: { en, ru } });

const yurts = photo("camp-yurts", "White yurts with black felt borders, mountains behind them", "Белые юрты с чёрной войлочной каймой, за ними горы");
const row = photo("camp-row", "A row of yurts on green pasture under big clouds", "Ряд юрт на зелёном пастбище под большими облаками");
const path = photo("camp-path", "Yurts at the edge of the pasture", "Юрты на краю пастбища");
const door = photo("yurt-door", "The view through the carved door of a yurt, horses in the distance", "Вид через резную дверь юрты, вдали лошади");
const table = photo("yurt-table", "A long table laid for guests in a yurt with a lattice wall", "Длинный накрытый стол в юрте с решётчатыми стенами");
const feast = photo("yurt-feast", "Bread, fruit and sweets on the table, patterned cushions along the bench", "Хлеб, фрукты и сладости на столе, на скамье подушки с узором");
const crown = photo("yurt-crown", "The tunduk, the round opening at the top of a yurt, and blue sky", "Тундук, круглый свод юрты, и синее небо");
const guests = photo("yurt-guests", "Three guests at lunch in a yurt", "Трое гостей обедают в юрте");

const amenities = {
  stove: l("Stove", "Печь"),
  bedding: l("Wool blankets and linen", "Шерстяные одеяла и бельё"),
  washroom: l("Shared washroom", "Общая ванная"),
  power: l("Evening electricity", "Электричество вечером"),
};
const meals = l("Breakfast included, lunch and dinner on request", "Завтрак включён, обед и ужин по запросу");

/**
 * Four kinds of yurt. One yurt of the camp picture stands for each and can be pressed.
 * Places, rooms, amenities and meals are samples until the family confirms them.
 */
export const accommodations: Accommodation[] = [
  {
    id: "family-yurt", name: l("Family yurt", "Семейная юрта"), yurt: 3,
    description: l("One roof for parents, children and grandparents. The door closes and the yurt is yours.", "Одна крыша для родителей, детей и бабушки с дедушкой. Дверь закрывается, и юрта только ваша."),
    places: 6, rooms: 1, amenities: [amenities.stove, amenities.bedding, amenities.washroom], meals,
    photos: [yurts, door, table, crown], bookingCategory: "family-yurt",
  },
  {
    id: "two-yurt", name: l("Yurt for two", "Юрта для двоих"), yurt: 8,
    description: l("A yurt of your own for the two of you: a warm stove, a quiet evening and the pasture right outside the door.", "Отдельная юрта на двоих: тёплая печь, тихий вечер и пастбище сразу за дверью."),
    places: 2, rooms: 1, amenities: [amenities.stove, amenities.bedding, amenities.washroom], meals,
    photos: [path, door, feast, crown], bookingCategory: "two-yurt",
  },
  {
    id: "shared-yurt", name: l("Shared yurt", "Общая юрта"), yurt: 11,
    description: l("A bed among fellow riders, tea on the table and stories until the stove goes quiet.", "Кровать рядом с другими всадниками, чай на столе и истории, пока не догорит печь."),
    places: 5, rooms: 1, amenities: [amenities.stove, amenities.bedding, amenities.washroom], meals,
    photos: [row, guests, crown, feast], bookingCategory: "shared-yurt",
  },
  {
    id: "group-yurt", name: l("Group yurt", "Юрта для группы"), yurt: 16,
    description: l("For a riding party that wants to stay together, from dinner to the first cup of tea.", "Для компании, которая хочет держаться вместе: от ужина до первой чашки чая."),
    places: 8, rooms: 1, amenities: [amenities.stove, amenities.bedding, amenities.power], meals,
    photos: [table, row, guests, crown], bookingCategory: "group-yurt",
  },
];
