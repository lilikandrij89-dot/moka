export const COLORS = {
  beige: '#DFDACF',
  dark: '#232521',
  accent: '#A34A28',
};

export const CONTACTS = {
  addressLine1: 'ТРЦ «Mary-Gio», вулиця Центральна, 156, Маршинці',
  addressLine2: 'Чернівецька область',
  hours: '11:00 - 23:00',
  restaurantPhoneDisplay: '+380 95 585 9995',
  restaurantPhoneHref: 'tel:+380955859995',
  cinemaPhoneDisplay: '+380 95 585 9998',
  cinemaPhoneHref: 'tel:+380955859998',
  instagramRest: 'https://www.instagram.com/moka.rest/',
  instagramCinema: 'https://www.instagram.com/moka.cinema/',
  menuUrl: 'https://expz.menu/a8591929-7fd5-4989-9e62-696c9c9ebc32/menu?menuId=30181',
  mapsUrl: 'https://maps.app.goo.gl/db1SPGTRA7mokBFA8',
};

// Локальные фото комплекса MOKA (хранятся прямо в public/media — не зависят от сторонних сайтов)
export const MOKA_PHOTOS = {
  hall: '/media/hall.webp',
  hallWide: '/media/og-home.jpg',
  hallBirdcage: '/media/hall-birdcage.webp',
  loungeRed: '/media/lounge-red.webp',
  birdcage: '/media/birdcage.webp',
  openKitchen: '/media/open-kitchen.webp',
  cocktailRed: '/media/cocktail-red.webp',
  mirrorMoka: '/media/mirror-moka.webp',
  kidsPlay: '/media/kids-play.webp',
  kidsPizza: '/media/poster-pizza.webp',
  tableSetting: '/media/table-setting.webp',
  eveningLive: '/media/evening-live.webp',
  gastroEvening: '/media/gastro-evening.webp',
  cinemaScreening: '/media/screening-4.webp',
  cinemaSeats: '/media/cinema-seats.webp',
  cinemaOg: '/media/og-kino.jpg',
};

// -- Дані галереї комплексу MOKA (реальні фото кінозалу та ресторану) --
export const ROW_1 = [
  { src: MOKA_PHOTOS.cinemaScreening, aspect: 'aspect-[4/3]' },
  { src: MOKA_PHOTOS.cinemaSeats, aspect: 'aspect-[3/4]' },
  { src: MOKA_PHOTOS.hall, aspect: 'aspect-square' },
  { src: MOKA_PHOTOS.hallBirdcage, aspect: 'aspect-[3/4]' },
  { src: MOKA_PHOTOS.openKitchen, aspect: 'aspect-[4/3]' },
];

export const ROW_2 = [
  { src: MOKA_PHOTOS.hallWide, aspect: 'aspect-[16/9]' },
  { src: MOKA_PHOTOS.cinemaSeats, aspect: 'aspect-[3/4]' },
  { src: MOKA_PHOTOS.cinemaScreening, aspect: 'aspect-[4/3]' },
  { src: MOKA_PHOTOS.loungeRed, aspect: 'aspect-[3/4]' },
  { src: MOKA_PHOTOS.eveningLive, aspect: 'aspect-[16/9]' },
];

export const ROW_3 = [
  { src: MOKA_PHOTOS.cocktailRed, aspect: 'aspect-[3/4]' },
  { src: MOKA_PHOTOS.mirrorMoka, aspect: 'aspect-square' },
  { src: MOKA_PHOTOS.birdcage, aspect: 'aspect-square' },
  { src: MOKA_PHOTOS.tableSetting, aspect: 'aspect-[4/3]' },
  { src: MOKA_PHOTOS.gastroEvening, aspect: 'aspect-video' },
];

// -- Дані Ресторану (реальні фото MOKA) --
export const KIDS_ROOM_IMAGES = [
  MOKA_PHOTOS.kidsPlay,
  MOKA_PHOTOS.kidsPizza,
];

export const AVAILABLE_TIMES = [
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
];

export const GUEST_OPTIONS = ['1-2 особи', '3-4 особи', '5-6 осіб', '7+ (Бенкет)'];

export const MENU_TABS = [
  {
    id: 'oven',
    label: 'Піч та хоспер',
    img: '/media/dish-derun.webp',
    imgFit: 'contain',
    alt: 'Дерун з грибним соусом та яловичим ростбіфом у MOKA',
    dishes: [
      {
        name: 'Річкова форель запечена в хоспері',
        price: '575 ₴',
        tag: 'Хоспер',
        img: '/media/dish-trout.webp',
        imgFit: 'contain',
        desc: 'Соковита форель із легким ароматом димку, подається з лимоном та гранатом.',
      },
      {
        name: 'Дерун з грибним соусом та яловичим ростбіфом',
        price: '290 ₴',
        tag: 'Головні страви',
        img: '/media/dish-derun.webp',
        imgFit: 'contain',
        desc: 'Хрусткий золотистий дерун, ніжний ростбіф і насичений вершково-грибний соус.',
      },
      {
        name: 'Піца овочева',
        price: '290 ₴',
        tag: 'Піца',
        img: '/media/dish-pizza-veg.webp',
        imgFit: 'contain',
        desc: 'Тонке тісто з печі, тягучий сир та свіжі сезонні овочі.',
      },
    ],
  },
  {
    id: 'salads',
    label: 'Салати й закуски',
    img: '/media/dish-salad-steak.webp',
    imgFit: 'contain',
    alt: 'Салат із яловичим стейком та карамелізованою грушею у MOKA',
    dishes: [
      {
        name: 'Салат із яловичим стейком та карамелізованою грушею',
        price: '390 ₴',
        tag: 'Салати',
        img: '/media/dish-salad-steak.webp',
        imgFit: 'contain',
        desc: 'Ніжні слайси стейку, свіжа зелень, карамелізована груша та благородний сир.',
      },
      {
        name: 'Салат Цезар з куркою та беконом',
        price: '290 ₴',
        tag: 'Салати',
        img: '/media/dish-caesar.webp',
        imgFit: 'contain',
        desc: 'Класичне поєднання хрусткого ромену, курки, бекону, пармезану й фірмового соусу.',
      },
      {
        name: 'Карпачо із яловичини з трюфельним соусом',
        price: '510 ₴',
        tag: 'Холодні закуски',
        img: '/media/dish-carpaccio.webp',
        imgFit: 'contain',
        desc: 'Тонкі слайси яловичини з ароматним трюфельним акцентом та сиром.',
      },
    ],
  },
  {
    id: 'desserts',
    label: 'Десерти',
    img: '/media/dish-tiramisu.webp',
    imgFit: 'contain',
    alt: 'Десерт Тірамісу у ресторані MOKA',
    dishes: [
      {
        name: 'Тірамісу',
        price: '260 ₴',
        tag: 'Десерти',
        img: '/media/dish-tiramisu.webp',
        imgFit: 'contain',
        desc: 'Повітряний кавовий десерт з маскарпоне, какао та хрусткою крихтою.',
      },
      {
        name: 'Наполеон з вишнею',
        price: '250 ₴',
        tag: 'Десерти',
        img: '/media/dish-napoleon.webp',
        imgFit: 'contain',
        desc: 'Ніжні шари листкового тіста, заварний крем та яскрава кислинка вишні.',
      },
      {
        name: 'Десерт Райські яблучка',
        price: '300 ₴',
        tag: 'Десерти',
        img: '/media/dish-apples.webp',
        imgFit: 'contain',
        desc: 'Фірмова подача десерту MOKA з балансом ніжної солодкості та фруктових нот.',
      },
    ],
  },
  {
    id: 'bar',
    label: 'Авторський бар',
    img: '/media/dish-pink-symphony.webp',
    imgFit: 'contain',
    alt: 'Авторський коктейль Pink Symphony у барі MOKA',
    dishes: [
      {
        name: 'Pink Symphony',
        price: '300 ₴',
        tag: 'Авторські коктейлі',
        img: '/media/dish-pink-symphony.webp',
        imgFit: 'contain',
        desc: 'Ягідна свіжість із м’ятою, льодом та легкою цитрусовою нотою.',
      },
      {
        name: 'Venezian Flower Spritz',
        price: '300 ₴',
        tag: 'Авторські коктейлі',
        img: '/media/dish-spritz.webp',
        imgFit: 'contain',
        desc: 'Ігристий квітковий аперитив для спокійного вечора перед кіно.',
      },
      {
        name: 'Tropic Gold',
        price: '275 ₴',
        tag: 'Авторські коктейлі',
        img: '/media/dish-tropic-gold.webp',
        imgFit: 'contain',
        desc: 'Сонячний тропічний мікс із виразним фруктовим післясмаком.',
      },
    ],
  },
];

// Святковий графік роботи (з офіційного поста @moka.rest) — автоматично втрачає актуальність після 01.01.2027
export const HOLIDAY_HOURS = {
  '2026-12-31': { openHour: 11, closeHour: 18, label: '11:00 - 18:00', note: 'Безкоштовна доставка' },
  '2027-01-01': { openHour: 15, closeHour: 23, label: '15:00 - 23:00', note: '' },
};
export const HOLIDAY_HOURS_EXPIRES_AT = '2027-01-01T23:59:59+02:00';

export const isHolidayHoursActive = (nowMs = Date.now()) => {
  try {
    return nowMs <= new Date(HOLIDAY_HOURS_EXPIRES_AT).getTime();
  } catch {
    return false;
  }
};

// Найближча подія комплексу (автоматично приховується після завершення дати)
export const FEATURED_EVENT = {
  id: '2027-01-02-novorichni-popravyny',
  title: 'Новорічні поправини',
  shortDate: '2 січня · 16:00',
  bookingDate: '2027-01-02',
  bookingTime: '16:00',
  subtitle: 'Тематичний молдавський вечір',
  description:
    'Тематичний молдавський вечір: колядки, жива музика й частування настоянками та закусками. Вхід вільний за попереднім бронюванням.',
  badge: 'Вхід вільний',
  highlights: ['Молдавські колядки', 'Жива музика', 'Частування настоянками та закусками'],
  image: '/media/event-2jan.webp',
  instagramUrl: CONTACTS.instagramRest,
  expiresAt: '2027-01-02T23:59:59+02:00',
};

export const isFeaturedEventActive = (nowMs = Date.now()) => {
  try {
    return nowMs <= new Date(FEATURED_EVENT.expiresAt).getTime();
  } catch {
    return false;
  }
};

// Додаткові святкові акції та події «Скоро» (автоматично приховуються після expiresAt)
export const PROMO_EVENTS = [
  {
    id: '2026-12-31-gift-moka',
    title: 'Подарунок від MOKA',
    shortDate: '31 грудня',
    subtitle: 'Святкова акція',
    description:
      'З 26 до 31 грудня: при замовленні від 3 000 грн отримуйте конверт-запрошення з подарунками. Конверт діє з 2 до 14 січня.',
    image: '/media/event-gift.webp',
    instagramUrl: CONTACTS.instagramRest,
    actionType: 'booking',
    bookingDate: '2026-12-31',
    bookingTime: '16:00',
    expiresAt: '2026-12-31T23:59:59+02:00',
  },
  {
    id: '2026-12-31-free-delivery',
    title: 'Безкоштовна доставка 31 грудня',
    shortDate: '31 грудня · 11:00',
    subtitle: 'Доставка до новорічного столу',
    description:
      'З 11:00 до 18:00. Замовляйте улюблене за телефоном 095 585 99 95 і зустрічайте Новий рік без зайвих турбот.',
    image: '/media/event-delivery.webp',
    instagramUrl: CONTACTS.instagramRest,
    actionType: 'call',
    expiresAt: '2026-12-31T18:30:00+02:00',
  },
];

export const getActivePromoEvents = (nowMs = Date.now()) => {
  return PROMO_EVENTS.filter((ev) => {
    try {
      return nowMs <= new Date(ev.expiresAt).getTime();
    } catch {
      return false;
    }
  });
};

// Реальні минулі події ресторану MOKA для блоку «Як це було» (суворо від найновіших до старіших)
export const PAST_EVENTS = [
  {
    id: 'past-live-band',
    title: 'Музичний супровід',
    dateLabel: '26–27 грудня',
    subtitle: 'Живий гурт і два вечори музики на вихідних',
    image: '/media/past-live-band.webp',
  },
  {
    id: 'past-corporate',
    title: 'Корпоративи в MOKA',
    dateLabel: '17–20 грудня',
    subtitle: 'Ведучий Петро Романтик, жива музика й DJ-сети',
    image: '/media/past-corporate.webp',
  },
  {
    id: 'past-igor-ratsa',
    title: 'Ігор Раца',
    dateLabel: '13 грудня',
    subtitle: 'Свій серед своїх: співає так, що підспівують усі',
    image: '/media/past-igor-ratsa.webp',
  },
  {
    id: 'past-dj-maryan',
    title: 'DJ Мар’ян',
    dateLabel: '12 грудня',
    subtitle: 'Головний по настрою на танцполі',
    image: '/media/past-dj-maryan.webp',
  },
  {
    id: 'past-karolina',
    title: 'Кароліна Руссу',
    dateLabel: '5 грудня',
    subtitle: 'Вечір із дрібниць, які запам’ятовуються',
    image: '/media/past-karolina.webp',
  },
  {
    id: 'past-illusion',
    title: 'The Art of Illusion',
    dateLabel: '14 листопада',
    subtitle: 'Магія, що відбувається просто між столиками',
    image: '/media/past-illusion.webp',
  },
  {
    id: 'past-acoustic',
    title: 'Акустичний вечір',
    dateLabel: '14 листопада',
    subtitle: 'Живий вокал та затишна атмосфера в залі',
    image: '/media/past-acoustic.webp',
  },
  {
    id: 'past-dj-night',
    title: 'DJ-сет у MOKA',
    dateLabel: '5 листопада',
    subtitle: 'Улюблені хіти та авторський бар до вечора',
    image: '/media/past-dj-night.webp',
  },
  {
    id: 'past-pizza-kids',
    title: 'Майстер-клас Pizza & Rolls',
    dateLabel: '1 листопада',
    subtitle: 'Ковпаки, фартухи й піца, яку діти зробили самі',
    image: '/media/poster-pizza.webp',
  },
  {
    id: 'past-halloween',
    title: 'Halloween party з DJ Myrra',
    dateLabel: '31 жовтня',
    subtitle: 'Костюми, welcome drink і музика до ночі',
    image: '/media/past-halloween.webp',
  },
  {
    id: 'past-petro-maryna',
    title: 'Петро і Марина',
    dateLabel: '26 вересня',
    subtitle: 'Дует, що наповнює залу теплом',
    image: '/media/past-petro-maryna.webp',
  },
  {
    id: 'past-sax',
    title: 'Вечір із саксофоном',
    dateLabel: '25 травня',
    subtitle: 'Вечір, що тече повільно і красиво',
    image: '/media/past-sax.webp',
  },
  {
    id: 'past-opening',
    title: 'Гастровечір відкриття',
    dateLabel: '17 травня',
    subtitle: 'Перші гості, перші тости та історія MOKA',
    image: '/media/past-opening.webp',
  },
];

// Довідкові метадані актуальних прем'єр (пріоритет завжди у полів з адмінки Firestore)
const MOVIE_META_BY_KEYWORD = [
  {
    match: 'angry birds',
    originalTitle: 'The Angry Birds Movie 3',
    year: '2026',
    duration: '1 год 30 хв',
    description:
      'Улюблені пташки повертаються у новій яскравій сімейній пригоді на великому екрані. Ще більше гумору, несподіваних викликів і драйву для всієї родини у форматі 3D.',
  },
  {
    match: 'мурах',
    originalTitle: 'Arnie & Barney',
    year: '2026',
    duration: '1 год 15 хв',
    description:
      'Шалена анімаційна комедія від сценариста мультбастерів «100% та 200% вовк». Комахи в небезпеці через страшну посуху, і двоє найкумедніших друзів з мурашника — Арні і Барні — вирішують діяти самостійно, щоб урятувати рідний луг.',
  },
  {
    match: 'скажене різдво',
    originalTitle: 'Crazy Christmas',
    year: '2026',
    duration: '1 год 25 хв',
    description:
      'Щоб зібрати дітей та їхні сім’ї на свята, Середюк вигадує хитру байку про своє «останнє Різдво». У гості приїжджають діти, онуки та свати — і маленька брехня миттєво переростає у велику сімейну комедію.',
  },
  {
    match: 'месники',
    originalTitle: 'Avengers: Doomsday',
    year: '2026',
    duration: '2 год 20 хв',
    trailerUrl: 'https://youtu.be/35MV0gbbLx0?si=zIl9s5L584DhO9KL',
    description:
      'Улюблені герої з трьох різних всесвітів опиняються на смертельно небезпечному шляху та стикаються із загрозою Доктора Дума — масштаби битви перевершують усе, що було раніше.',
  },
  {
    match: 'джумандж',
    originalTitle: 'Jumanji: Open World',
    year: '2026',
    duration: '1 год 40 хв',
    description:
      'Двейн Джонсон, Джек Блек, Кевін Гарт та Карен Ґіллан повертаються у новій частині пригодницької франшизи. Цього разу правила не діють — джунглі й фантастичні створіння самі вириваються у наш світ.',
  },
];

export const enrichMovieMeta = (movie) => {
  if (!movie) return movie;
  const hay = `${movie.title || ''} ${movie.slug || ''}`.toLowerCase();
  const hit = MOVIE_META_BY_KEYWORD.find((item) => hay.includes(item.match));
  if (!hit) return movie;
  return {
    ...movie,
    originalTitle: movie.originalTitle || hit.originalTitle,
    year: movie.year || hit.year,
    duration: movie.duration || hit.duration,
    description: movie.description || hit.description,
    trailerUrl: movie.trailerUrl || hit.trailerUrl || '',
  };
};
