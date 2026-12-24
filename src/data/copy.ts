import type { Figure } from "@/components/Heritage";
import type { Localized } from "@/types";

const l = (en: string, ru: string): Localized => ({ en, ru });

export const copy = {
  meta: {
    title: "Horse Riding Tours and Yurt Stays at Song-Kol, Kyrgyzstan | MURAS",
    description: "Ride to Song-Kol lake with a Kyrgyz family: 2 and 3 day horse treks, private rides, nights in a yurt camp and a guest house. Book on WhatsApp.",
  },
  header: {
    skip: l("Skip to tours", "Перейти к турам"),
    skipToContent: l("Skip to content", "Перейти к содержанию"),
    menu: l("Menu", "Меню"),
    close: l("Close", "Закрыть"),
    language: l("Language", "Язык"),
    dark: l("Dark theme", "Тёмная тема"),
    book: l("WhatsApp", "WhatsApp"),
  },
  hero: {
    links: [
      { href: "/guesthouse", sign: "border" as Figure, label: l("Guest house", "Гостевой дом") },
      { href: "#tours", sign: "rider" as Figure, label: l("Horse riding tours", "Конные туры") },
      { href: "#location", sign: "ibex" as Figure, label: l("Song-Kol, Kyrgyzstan", "Сон-Куль, Кыргызстан") },
    ],
    scroll: l("Scroll to ride", "Листайте, чтобы ехать"),
    imageAlt: l("Muras, a white Kyrgyz horse, facing the camera on a mountain pasture", "Мурас, белая кыргызская лошадь, на горном пастбище"),
  },
  /** First screen on a phone. */
  phone: {
    lead: l("Ride to Song-Kol with a Kyrgyz family and sleep under a felt roof.", "Верхом к Сон-Кулю с кыргызской семьёй, ночь под войлочной крышей."),
    book: l("Book a tour", "Забронировать тур"),
    scroll: l("Scroll to let the arrow fly", "Листайте, и стрела полетит"),
    season: l("The road is usually open from June to September", "Дорога обычно открыта с июня по сентябрь"),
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
    yurt: l("Yurt by the lake", "Юрта у озера"),
    places: l("Sleeping places", "Спальных мест"),
    rooms: l("Rooms", "Комнат"),
    sample: l("Places and amenities are sample values until the family confirms them.", "Места и удобства указаны для примера, пока семья их не подтвердит."),
    onRequest: l("Price on request", "Цена по запросу"),
    meals: l("Meals", "Питание"),
    amenities: l("Included", "Включено"),
    book: l("Book on WhatsApp", "Забронировать в WhatsApp"),
    explore: l("Look closer", "Рассмотреть ближе"),
    leaveExplore: l("Back to the camp", "Вернуться к лагерю"),
    close: l("Close", "Закрыть"),
    category: l("Family, shared, for a group or for two.", "Семейная, общая, для группы или для двоих."),
  },
  photos: {
    photo: l("Photo", "Фото"),
    previous: l("Previous photo", "Предыдущее фото"),
    next: l("Next photo", "Следующее фото"),
    enlarge: l("Enlarge", "Увеличить"),
    close: l("Close", "Закрыть"),
  },
  tours: {
    title: l("Horse riding tours", "Конные туры"),
    intro: l(
      "Three journeys on horseback. Choose the one that suits you, and we will agree the dates and the details in a message.",
      "Три путешествия верхом. Выберите своё, а даты и детали согласуем в переписке.",
    ),
    /** Instead of a price that is agreed in a message. */
    onRequest: l("We agree the price on WhatsApp", "Цену обговорим в WhatsApp"),
    about: l("about", "около"),
    /** {tour} is replaced with the name of the tour. */
    message: l("Hello! I would like to know more about this tour: {tour}.", "Здравствуйте! Расскажите, пожалуйста, подробнее о туре: {tour}."),
    book: l("Write on WhatsApp", "Написать в WhatsApp"),
  },
  reviews: {
    title: l("Guests' words", "Слова гостей"),
    empty: l(
      "There is nothing here yet, and we would rather leave it empty than make something up. Our guests' words appear only after their stay and with their permission.",
      "Пока здесь пусто, и мы не станем ничего придумывать. Слова гостей появляются только после поездки и с их разрешения.",
    ),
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
        "Heritage is what parents hand down to their children: how to saddle a horse, how to put up a yurt, how to welcome a guest. We are a Kyrgyz family, and this is the life we would like to share with you.",
        "Наследие родители передают детям: как оседлать коня, как поставить юрту, как встретить гостя. Мы кыргызская семья, и этой жизнью нам хочется поделиться с вами.",
      ),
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
    photos: [
      { name: "ride-rest", alt: l("The group resting on a green slope, horses grazing behind", "Группа отдыхает на зелёном склоне, позади пасутся лошади") },
      { name: "yurt-guests", alt: l("Three guests at lunch in a yurt", "Трое гостей обедают в юрте") },
    ],
    portraitAlt: l("A man on the pasture holding the flag of Kyrgyzstan", "Мужчина на пастбище держит флаг Кыргызстана"),
    valuesTitle: l("What we hold dear", "Чем мы дорожим"),
    values: [
      {
        sign: "plough",
        title: l("Family", "Семья"),
        text: l(
          "The house, the yurts and the horses are the work of one family. You come to stay with people, and that is how we try to receive you.",
          "Домом, юртами и лошадьми занимается одна семья. Вы приезжаете в гости к людям, так мы и стараемся вас встречать.",
        ),
      },
      {
        sign: "rider",
        title: l("Horses", "Лошади"),
        text: l(
          "A horse feels when its rider is calm. So we begin without hurry and give the two of you time to get used to each other.",
          "Лошадь чувствует, когда всадник спокоен. Поэтому мы начинаем без спешки и даём вам время привыкнуть друг к другу.",
        ),
      },
      {
        sign: "sun",
        title: l("Hospitality", "Гостеприимство"),
        text: l(
          "In a Kyrgyz home the guest is given the tör, the place of honour opposite the door. The best of the table goes there too.",
          "В кыргызском доме гостя сажают на төр, почётное место напротив входа. Туда же ставят и лучшее угощение.",
        ),
      },
      {
        sign: "border",
        title: l("The yurt", "Юрта"),
        text: l(
          "A home of wood and felt that travels with its people. Its crown, the tunduk, is on the flag of Kyrgyzstan.",
          "Дом из дерева и войлока, который кочует вместе с людьми. Его венец, тундук, изображён на флаге Кыргызстана.",
        ),
      },
      {
        sign: "ibex",
        title: l("Mountains", "Горы"),
        text: l(
          "People carved ibex like this one on the rocks of Kyrgyzstan long before us. In the mountains we are guests too, and we try to behave like it.",
          "Таких козерогов люди высекали на скалах Кыргызстана задолго до нас. В горах мы тоже гости и стараемся об этом помнить.",
        ),
      },
    ] as { sign: Figure; title: Localized; text: Localized }[],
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
    drawings: l(
      "The rock drawings on this page are real: they were traced from stones at Saimaluu-Tash and Cholpon-Ata in Kyrgyzstan.",
      "Наскальные рисунки на этой странице настоящие: они обведены по камням Саймалуу-Таша и Чолпон-Аты в Кыргызстане.",
    ),
    drawingsBy: l("Photos of the stones: Lymantria, CC BY-SA 4.0, and Bgag, CC0", "Фото камней: Lymantria, CC BY-SA 4.0, и Bgag, CC0"),
  },
};
