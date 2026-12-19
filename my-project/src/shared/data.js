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

// Реальные фото комплекса MOKA с mokarest.pp.ua
export const MOKA_PHOTOS = {
  hall: 'https://mokarest.pp.ua/restaurant/img/hall.webp',
  hallWide: 'https://mokarest.pp.ua/og-home.jpg',
  hallBirdcage: 'https://mokarest.pp.ua/restaurant/img/hall-birdcage.webp',
  loungeRed: 'https://mokarest.pp.ua/restaurant/img/lounge-red.webp',
  birdcage: 'https://mokarest.pp.ua/restaurant/img/birdcage.webp',
  openKitchen: 'https://mokarest.pp.ua/restaurant/img/open-kitchen.webp',
  cocktailRed: 'https://mokarest.pp.ua/restaurant/img/cocktail-red.webp',
  mirrorMoka: 'https://mokarest.pp.ua/restaurant/img/mirror-moka.webp',
  kidsPlay: 'https://mokarest.pp.ua/restaurant/img/kids-play.webp',
  kidsPizza: 'https://mokarest.pp.ua/restaurant/img/poster-pizza.webp',
  tableSetting: 'https://mokarest.pp.ua/uploads/UbbHoFK0HubO.webp',
  eveningLive: 'https://mokarest.pp.ua/uploads/8paA8ZH2xjf4.webp',
  gastroEvening: 'https://mokarest.pp.ua/uploads/qAVAgwKax3Ey.webp',
  cinemaScreening: 'https://mokarest.pp.ua/restaurant/img/screening-4.webp',
  cinemaOg: 'https://mokarest.pp.ua/og-kino.jpg',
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

export const MENU_ITEMS = [
  {
    id: '01',
    title: 'Салати\nта закуски',
    desc: 'легкі й збалансовані',
    img: MOKA_PHOTOS.hall,
    reverse: false,
  },
  {
    id: '02',
    title: 'Гарячі\nстрави',
    desc: "з м'яса, риби, овочів —\nусе подається з турботою",
    img: MOKA_PHOTOS.openKitchen,
    reverse: true,
  },
  {
    id: '03',
    title: 'Десерти\nта подача',
    desc: 'із характером,\nне приторні,\nзавжди доречні',
    img: MOKA_PHOTOS.tableSetting,
    reverse: false,
  },
  {
    id: '04',
    title: 'Вино та\nНапої',
    desc: 'зібрані спеціально\nдля нашого ресторану',
    img: MOKA_PHOTOS.cocktailRed,
    reverse: true,
  },
];
