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
  cinemaOg: '/media/og-kino.jpg',
};

// -- Дані Кінотеатру (3 стрічки галереї з реальних фото MOKA) --
export const ROW_1 = [
  { src: MOKA_PHOTOS.cinemaScreening, aspect: 'aspect-[4/3]' },
  { src: MOKA_PHOTOS.hall, aspect: 'aspect-square' },
  { src: MOKA_PHOTOS.cinemaOg, aspect: 'aspect-[16/9]' },
  { src: MOKA_PHOTOS.hallBirdcage, aspect: 'aspect-[3/4]' },
  { src: MOKA_PHOTOS.openKitchen, aspect: 'aspect-[4/3]' },
];

export const ROW_2 = [
  { src: MOKA_PHOTOS.hallWide, aspect: 'aspect-[16/9]' },
  { src: MOKA_PHOTOS.loungeRed, aspect: 'aspect-[3/4]' },
  { src: MOKA_PHOTOS.cinemaScreening, aspect: 'aspect-[4/3]' },
  { src: MOKA_PHOTOS.mirrorMoka, aspect: 'aspect-square' },
  { src: MOKA_PHOTOS.eveningLive, aspect: 'aspect-[16/9]' },
];

export const ROW_3 = [
  { src: MOKA_PHOTOS.cocktailRed, aspect: 'aspect-[3/4]' },
  { src: MOKA_PHOTOS.cinemaOg, aspect: 'aspect-[16/9]' },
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
    label: 'З печі на дровах',
    img: MOKA_PHOTOS.openKitchen,
    alt: 'Відкрита кухня з піччю на дровах MOKA',
    dishes: [
      {
        name: 'Фірмові страви з печі на дровах',
        tag: 'Хіт кухні',
        desc: "М'ясо, риба та сезонні овочі з живим ароматом димку й натуральними соусами.",
      },
      {
        name: 'Піца з дров’яної печі',
        tag: 'Тонке тісто',
        desc: 'Хрусткий бортик, тягуча моцарела та локальні сезонні інгредієнти.',
      },
      {
        name: 'Теплі основні страви для компанії',
        tag: 'На 2–4 гостей',
        desc: 'Створені для спокійної вечірньої подачі у колі родини або друзів.',
      },
    ],
  },
  {
    id: 'salads',
    label: 'Салати й закуски',
    img: MOKA_PHOTOS.hall,
    alt: 'Зала та легкі страви MOKA',
    dishes: [
      {
        name: 'Сезонні салати та свіжі закуски',
        tag: 'Легкий старт',
        desc: 'Збалансовані смаки зі свіжої зелені, сирів та авторських заправок.',
      },
      {
        name: 'Закуски до вина та коктейлів',
        tag: 'До бару',
        desc: 'Хрусткі брускети, сирні й м’ясні сети, які зручно ділити за столом перед кіно.',
      },
      {
        name: 'Сніданки й легкі обіди',
        tag: 'З 11:00',
        desc: 'Спокійний початок дня у світлій залі з ароматним еспресо та свіжою випічкою.',
      },
    ],
  },
  {
    id: 'desserts',
    label: 'Десерти',
    img: MOKA_PHOTOS.tableSetting,
    alt: 'Десерти та сервірування в MOKA',
    dishes: [
      {
        name: 'Десерти з характером',
        tag: 'Не приторні',
        desc: 'Ніжні текстури, сезонні ягоди, шоколад і правильний баланс солодкості.',
      },
      {
        name: 'Кава та фірмові чаї',
        tag: 'Тепла пауза',
        desc: 'Класична еспресо-карта, натуральні ягідні чаї та зігріваючі напої.',
      },
      {
        name: 'Дитяче меню',
        tag: 'Для малечі',
        desc: 'Улюблені прості й корисні страви, які діти їдять із задоволенням.',
      },
    ],
  },
  {
    id: 'bar',
    label: 'Авторський бар',
    img: MOKA_PHOTOS.cocktailRed,
    alt: 'Авторські коктейлі бару MOKA',
    dishes: [
      {
        name: 'Авторські коктейлі MOKA',
        tag: 'Барна карта',
        desc: 'Збалансована міксологія на натуральних кордіалах і свіжих цитрусах.',
      },
      {
        name: 'Вино, підібране до кухні',
        tag: 'Келихом і пляшкою',
        desc: 'Сухі, ігристі та насичені червоні позиції для вечора вдвох або компанії.',
      },
      {
        name: 'Безалкогольні лимонади й мікси',
        tag: '0% алкоголю',
        desc: 'Освіжаючі авторські поєднання для водіїв та сімейних вечорів.',
      },
    ],
  },
];
