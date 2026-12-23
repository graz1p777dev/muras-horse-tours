import type { Localized } from "@/types";

const l = (en: string, ru: string): Localized => ({ en, ru });

export const copy = {
  meta: {
    title: "MURAS Horse Tours | Song-Kol, Kyrgyzstan",
    description: "Ride to Song-Kol lake, sleep in a yurt and meet Muras, the white horse. Horse tours and a family guest house in Kyrgyzstan.",
  },
  header: {
    skip: l("Skip to tours", "Перейти к турам"),
    menu: l("Menu", "Меню"),
    close: l("Close", "Закрыть"),
    language: l("Language", "Язык"),
    book: l("WhatsApp", "WhatsApp"),
  },
  hero: {
    lines: [
      l("Guest house", "Гостевой дом"),
      l("Horse riding tours", "Конные туры"),
      l("Song-Kol, Kyrgyzstan", "Сон-Куль, Кыргызстан"),
    ],
    scroll: l("Scroll to ride", "Листайте, чтобы ехать"),
    imageAlt: l("Muras, a white Kyrgyz horse, facing the camera on a mountain pasture", "Мурас, белая кыргызская лошадь, на горном пастбище"),
  },
  journey: {
    loading: l("Saddling up", "Седлаем коня"),
    play: l("Play the film", "Смотреть фильм"),
    resume: l("Continue", "Продолжить"),
    skip: l("Skip to the yurts", "Сразу к юртам"),
    soundOn: l("Turn the sound on", "Включить звук"),
    soundOff: l("Turn the sound off", "Выключить звук"),
    demoMedia: l("Temporary visuals", "Временная графика"),
    songKol: l("Song-Kol", "Сон-Куль"),
    songKolLine: l("3,016 metres above the sea", "3016 метров над уровнем моря"),
    tourTeaser: l("See the tour", "Смотреть тур"),
  },
  camp: {
    open: { en: "Open", ru: "Открыть" },
    title: l("Choose where you sleep", "Выберите, где ночевать"),
    hint: l("Tap a yurt", "Нажмите на юрту"),
    pan: l("Drag sideways to look around", "Проведите вбок, чтобы осмотреться"),
    yurt: l("Yurt", "Юрта"),
    clayHouse: l("Clay house", "Глиняный дом"),
    guests: l("Guests", "Гостей"),
    beds: l("Beds", "Кроватей"),
    meals: l("Meals", "Питание"),
    amenities: l("Included", "Включено"),
    book: l("Book on WhatsApp", "Забронировать в WhatsApp"),
    explore: l("Look closer", "Рассмотреть ближе"),
    leaveExplore: l("Back to the camp", "Вернуться к лагерю"),
    close: l("Close", "Закрыть"),
    category: l("Each marker is a type of stay, not a fixed room.", "Каждая метка — тип жилья, а не конкретный номер."),
  },
  photos: {
    photo: l("Photo", "Фото"),
    previous: l("Previous photo", "Предыдущее фото"),
    next: l("Next photo", "Следующее фото"),
    enlarge: l("Enlarge", "Увеличить"),
    close: l("Close", "Закрыть"),
    demo: l("Demo photos, to be replaced with real ones", "Демо-фото, будут заменены настоящими"),
  },
  tours: {
    title: l("Horse riding tours", "Конные туры"),
    intro: l(
      "Four ways to reach the lake. Every ride is arranged directly with the family.",
      "Четыре способа добраться до озера. Каждую поездку вы согласуете напрямую с семьёй.",
    ),
    duration: l("Duration", "Длительность"),
    route: l("Route", "Маршрут"),
    capacity: l("Group", "Группа"),
    demoPrice: l("demo price", "демо-цена"),
    book: l("Book on WhatsApp", "Забронировать в WhatsApp"),
  },
  reviews: {
    title: l("From the saddle", "Из седла"),
    intro: l("Days on the pasture and evenings by the stove.", "Дни на джайлоо и вечера у печи."),
    demo: l("Demo content", "Демо-контент"),
    links: l("Read more reviews", "Больше отзывов"),
  },
  about: {
    title: l("Who we are", "Кто мы"),
    lead: l(
      "In Kyrgyz, muras means heritage. It is also the name of our white horse.",
      "«Мурас» по-кыргызски — наследие. Так зовут и нашу белую лошадь.",
    ),
    paragraphs: [
      l(
        "Here a horse is not an attraction. It is how you reach the summer pasture, how you visit a neighbour, how a child learns patience.",
        "Здесь лошадь — не аттракцион. На ней едут на летнее пастбище, к соседям в гости, на ней ребёнок учится терпению.",
      ),
      l(
        "Our family keeps a guest house, yurts and clay houses. You will be met with bread and tea before anyone asks your name.",
        "Наша семья держит гостевой дом, юрты и глиняные дома. Хлеб и чай здесь подают раньше, чем спрашивают имя.",
      ),
      l(
        "Then we saddle up, and Song-Kol does the rest.",
        "А потом мы седлаем лошадей, и остальное делает Сон-Куль.",
      ),
    ],
  },
  location: {
    title: l("Where to find us", "Где нас найти"),
    lake: l(
      "Song-Kol lies in Naryn region, in the middle of the Tian Shan. The road over the passes is usually open from June to September.",
      "Сон-Куль лежит в Нарынской области, в сердце Тянь-Шаня. Дорога через перевалы обычно открыта с июня по сентябрь.",
    ),
    pending: l(
      "The map shows the lake. Ask us on WhatsApp for the guest house address and the route.",
      "На карте показано озеро. Адрес гостевого дома и маршрут спросите у нас в WhatsApp.",
    ),
    openMap: l("Open the map", "Открыть карту"),
    mapTitle: l("Map of Song-Kol lake", "Карта озера Сон-Куль"),
  },
  contact: {
    title: l("Tell us when you are coming", "Напишите, когда вас ждать"),
    intro: l(
      "Send your dates on WhatsApp. No account and no online payment.",
      "Отправьте даты в WhatsApp. Без регистрации и онлайн-оплаты.",
    ),
    numberPending: l(
      "Demo: the owner's number is not connected yet, so WhatsApp will ask you to pick a contact.",
      "Демо: номер владельца ещё не подключён, WhatsApp предложит выбрать контакт.",
    ),
    quick: l("Or start with a topic", "Или начните с темы"),
  },
  form: {
    name: l("Name", "Имя"),
    date: l("Date", "Дата"),
    guests: l("Guests", "Гостей"),
    service: l("Service", "Услуга"),
    message: l("Message (optional)", "Сообщение (необязательно)"),
    submit: l("Continue in WhatsApp", "Продолжить в WhatsApp"),
    errors: {
      name: l("Enter your name.", "Укажите имя."),
      date: l("Choose today or a later date.", "Выберите сегодняшнюю или более позднюю дату."),
      guests: l("Enter a number from 1 to 30.", "Укажите число от 1 до 30."),
    },
  },
  footer: {
    line: l("Horse tours and guest house, Song-Kol, Kyrgyzstan", "Конные туры и гостевой дом, Сон-Куль, Кыргызстан"),
  },
};
