import type { Localized, Photo } from "@/types";

const l = (en: string, ru: string): Localized => ({ en, ru });

const photo = (name: string, width: number, height: number, alt: Localized): Photo => ({
  src: `/media/images/${name}.webp`,
  width,
  height,
  alt,
});

/** To replace a photo, put the family's own file in the same place with the same name. */
export const guesthousePhotos = {
  house: photo("guesthouse-house", 1920, 1080, l(
    "A white village house with blue shutters and a wooden porch, green mountains behind it",
    "Белый сельский дом с голубыми ставнями и деревянной верандой, за ним зелёные горы",
  )),
  room: photo("guesthouse-room", 1200, 900, l(
    "A room with two beds, a felt carpet on the floor and a window facing the mountains",
    "Комната с двумя кроватями, войлочный ковёр на полу и окно с видом на горы",
  )),
  table: photo("house-lunch", 1200, 900, l(
    "Guests around a long table at lunch in the house",
    "Гости за длинным столом на обеде в доме",
  )),
  yard: photo("guesthouse-yard", 1200, 900, l(
    "The yard in evening light, saddles resting on a wooden rail",
    "Двор в вечернем свете, сёдла на деревянной перекладине",
  )),
  clayHouse: photo("clay-house", 1200, 900, l(
    "A small clay house with a wooden door on a mountain meadow",
    "Небольшой глиняный дом с деревянной дверью на горном лугу",
  )),
};

export const guesthouse = {
  /** The short introduction on the main page. */
  teaser: {
    title: l("Our guest house", "Наш гостевой дом"),
    text: l(
      "Before the ride and after it you can stay with us: a simple family home, a shared table, bread and tea.",
      "До похода и после него можно остановиться у нас: простой семейный дом, общий стол, хлеб и чай.",
    ),
    button: l("See the guest house", "Посмотреть гостевой дом"),
  },
  meta: {
    title: "Family Guest House for Song-Kol Riders, Kyrgyzstan | MURAS",
    description: "Stay with a Kyrgyz family before and after the ride to Song-Kol lake. A simple home, bread and tea on the table, horses in the morning.",
  },
  hero: {
    title: l("Stay in our family home", "Поживите у нас дома"),
    lead: l(
      "The MURAS guest house is kept by a Kyrgyz family. Sleep here before the ride to Song-Kol, and rest here after it.",
      "Гостевой дом MURAS держит кыргызская семья. Здесь можно выспаться перед дорогой на Сон-Куль и отдохнуть после неё.",
    ),
    sample: l(
      "This is a sample photo. A picture of our own house will take its place.",
      "Это фото для примера. Здесь будет снимок нашего дома.",
    ),
  },
  rooms: {
    title: l("A quiet night before the road", "Тихая ночь перед дорогой"),
    paragraphs: [
      l(
        "This is a home first, not a hotel. Guests of the two-day tour come here to rest and sleep, and ride out in the morning.",
        "Это прежде всего дом, а не гостиница. Гости двухдневного тура отдыхают и ночуют здесь, а утром отправляются в путь.",
      ),
      l(
        "Tell us how many of you are coming, and we will write back which rooms are free.",
        "Напишите, сколько вас, и мы ответим, какие комнаты свободны.",
      ),
    ],
    sample: l(
      "The rooms are shown with sample photos too. Before you book, ask us on WhatsApp for pictures of the real one.",
      "Комнаты тоже показаны на фото для примера. Перед бронированием попросите у нас в WhatsApp снимки настоящей комнаты.",
    ),
  },
  table: {
    title: l("Bread and tea come first", "Сначала хлеб и чай"),
    paragraphs: [
      l(
        "In a Kyrgyz home a guest is given a place at the table before any questions. Sit down, warm up, take your time.",
        "В кыргызском доме гостя сначала сажают за стол, а уже потом расспрашивают. Садитесь, грейтесь, не торопитесь.",
      ),
      l(
        "Before the two-day ride we have breakfast here. If there is something you do not eat, tell us when you write.",
        "Перед двухдневным походом мы завтракаем здесь. Если вы чего-то не едите, скажите об этом, когда будете писать.",
      ),
    ],
  },
  yard: {
    title: l("Then out into the yard", "А потом во двор"),
    paragraphs: [
      l(
        "After breakfast it is time for the horses, and then for the road to Song-Kol.",
        "После завтрака пора к лошадям, а потом в дорогу, на Сон-Куль.",
      ),
      l(
        "After days in the saddle it is good not to hurry anywhere. If you would like a night here after the ride as well, tell us in advance.",
        "После дней в седле хорошо никуда не спешить. Если хотите переночевать здесь и после похода, предупредите нас заранее.",
      ),
    ],
  },
  stays: {
    title: l("Three ways to stay with us", "Где у нас можно ночевать"),
    items: [
      {
        name: l("A room in the guest house", "Комната в гостевом доме"),
        text: l(
          "For the night before the ride and the night after it. The table and the family are close by.",
          "Для ночи перед походом и ночи после него. Стол и хозяева рядом.",
        ),
      },
      {
        name: l("A clay house", "Глиняный дом"),
        text: l(
          "Small and simple, with thick earthen walls that stay cool at noon and warm at night.",
          "Маленький и простой. Толстые глиняные стены держат прохладу в полдень и тепло ночью.",
        ),
      },
      {
        name: l("A yurt at the lake", "Юрта у озера"),
        text: l(
          "Felt over a kerege, the lattice of willow poles tied with leather. It is drawn in the background of this page.",
          "Войлок поверх кереге, решётки из ивовых жердей, связанных кожей. Она нарисована на фоне этой страницы.",
        ),
        link: { href: "/#camp", label: l("Look at the yurts", "Посмотреть юрты") },
      },
    ] as { name: Localized; text: Localized; link?: { href: string; label: Localized } }[],
  },
  conditions: {
    title: l("Good to know before you come", "Что стоит узнать заранее"),
    ask: l(
      "We have not written these answers down yet. Choose a topic, and WhatsApp will open with the question ready to send.",
      "Эти ответы мы ещё не записали. Выберите тему, и WhatsApp откроется с готовым вопросом.",
    ),
    /**
     * Fill in `value` when the family confirms it: the topic then turns from a question into an answer.
     * `question` is the WhatsApp message used while the value is null.
     */
    topics: [
      {
        id: "rooms",
        name: l("Rooms and beds", "Комнаты и кровати"),
        value: null,
        question: l(
          "Hello! I have a question about the MURAS guest house: what rooms and beds do you have?",
          "Здравствуйте! Вопрос о гостевом доме MURAS: какие у вас комнаты и кровати?",
        ),
      },
      {
        id: "meals",
        name: l("Meals", "Питание"),
        value: null,
        question: l(
          "Hello! I have a question about the MURAS guest house: which meals can I have there?",
          "Здравствуйте! Вопрос о гостевом доме MURAS: как у вас устроено питание?",
        ),
      },
      {
        id: "washroom",
        name: l("Washroom and hot water", "Душ, туалет и горячая вода"),
        value: null,
        question: l(
          "Hello! I have a question about the MURAS guest house: what is the washroom like, and is there hot water?",
          "Здравствуйте! Вопрос о гостевом доме MURAS: какие у вас душ и туалет, есть ли горячая вода?",
        ),
      },
      {
        id: "heating",
        name: l("Heating", "Отопление"),
        value: null,
        question: l(
          "Hello! I have a question about the MURAS guest house: how are the rooms heated?",
          "Здравствуйте! Вопрос о гостевом доме MURAS: как отапливаются комнаты?",
        ),
      },
      {
        id: "internet",
        name: l("Internet", "Интернет"),
        value: null,
        question: l(
          "Hello! I have a question about the MURAS guest house: is there internet or mobile signal?",
          "Здравствуйте! Вопрос о гостевом доме MURAS: есть ли интернет или мобильная связь?",
        ),
      },
      {
        id: "check-in",
        name: l("Arrival and departure", "Заезд и выезд"),
        value: null,
        question: l(
          "Hello! I have a question about the MURAS guest house: what time can I arrive, and when do I need to leave?",
          "Здравствуйте! Вопрос о гостевом доме MURAS: во сколько можно заехать и когда нужно выехать?",
        ),
      },
    ] as { id: string; name: Localized; value: Localized | null; question: Localized }[],
  },
  booking: {
    title: l("When shall we expect you?", "Когда вас ждать?"),
    whatsapp: l("Book on WhatsApp", "Забронировать в WhatsApp"),
    message: l(
      "Hello! I would like to stay at the MURAS guest house. My dates and number of guests: ",
      "Здравствуйте! Хочу остановиться в гостевом доме MURAS. Даты и число гостей: ",
    ),
    family: {
      title: l("Write to the family", "Написать семье"),
      text: l(
        "Send your dates and how many of you are coming. You agree on everything directly with us, with no account and no online payment.",
        "Пришлите даты и сколько вас будет. Обо всём договоримся напрямую, без регистрации и онлайн-оплаты.",
      ),
    },
    sites: {
      title: l("Use a booking site", "Через сайт бронирования"),
      text: l("If you prefer to book the way you usually do.", "Если вам привычнее бронировать так."),
    },
    /** Before the name of a site with a link, e.g. "Book on Booking.com". */
    on: l("Book on", "Забронировать на"),
    pending: l("link coming soon", "ссылка скоро появится"),
    newTab: l("opens in a new tab", "откроется в новой вкладке"),
  },
};
