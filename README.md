# MOKA Complex — Ресторан та Кінотеатр (с. Маршинці)

Веб-приложение (SPA + PWA) для ресторанно-кинотеатрального комплекса **MOKA** (с. Маршинці, Черновицкая область, Украина). Проект объединяет в себе посадочную страницу ресторана с онлайн-бронированием столиков, сайт камерного кинотеатра с интерактивной схемой зала и промокодами, внутреннюю админ-панель с CMS афиши и офлайн-кассой (POS), а также синхронизируемый второй экран для покупателя на кассе.

---

## Содержание

- [Технологический стек](#технологический-стек)
- [Быстрый старт](#быстрый-старт)
- [Маршруты приложения](#маршруты-приложения)
- [Структура проекта](#структура-проекта)
- [Подробный разбор всех файлов с кодом](#подробный-разбор-всех-файлов-с-кодом)
  - [Конфигурация и точка входа](#1-конфигурация-и-точка-входа)
  - [Общие модули (src/shared)](#2-общие-модули-srcshared)
  - [Модуль ресторана (src/restaurant)](#3-модуль-ресторана-srcrestaurant)
  - [Модуль кинотеатра (src/cinema)](#4-модуль-кинотеатра-srccinema)
  - [Админ-панель, касса и экран клиента (src/admin)](#5-админ-панель-касса-и-экран-клиента-srcadmin)
- [Архитектура данных (Firebase Firestore) и интеграции](#архитектура-данных-firebase-firestore-и-интеграции)
- [Результаты аудита кода и проверки в браузере](#результаты-аудита-кода-и-проверки-в-браузере)

---

## Технологический стек

- **Frontend:** React 19 (`react`, `react-dom`), React Router v7 (`react-router-dom`)
- **Сборка и PWA:** Vite 8 (`vite`, `@vitejs/plugin-react`, `vite-plugin-pwa`)
- **Стилизация и UI:** Tailwind CSS v4 (`@tailwindcss/vite`, `tailwindcss`), иконки `lucide-react`, уведомления `react-hot-toast`, шрифты Google Fonts (`Nunito` + рукописный `Caveat`)
- **Backend / БД / Авторизация:** Firebase (`firebase/auth`, `firebase/firestore`, `firebase/app-check`) — проект `mokacinema-40105`
- **Уведомления:** Telegram Bot API (прямые `fetch`-запросы с клиента при создании брони/заказа)
- **Линтинг:** ESLint 10 (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

> **Примечание:** В `package.json` также установлены `three`, `@react-three/fiber`, `@react-three/drei`, `postcss` и `autoprefixer`, но в текущем коде они нигде не используются.

---

## Быстрый старт

Исходный код и `package.json` находятся внутри подпапки `my-project/`.

```bash
cd my-project
npm install
npm run dev
```

После запуска приложение доступно локально по адресу `http://localhost:5173`.

### Доступные npm-скрипты (`my-project/package.json`)

| Команда | Описание |
| --- | --- |
| `npm run dev` | Запуск публичного сайта на `http://localhost:5173` (без админки — везде 404) |
| `npm run dev:admin` | Запуск изолированной админ-панели на `http://localhost:5174` |
| `npm run build` | Продакшн-сборка публичного сайта в `my-project/dist` (0 байт кода админки + PWA) |
| `npm run build:admin` | Продакшн-сборка изолированной админки в `my-project/dist-admin` (для `panel.mokarest.pp.ua`, с `robots.txt` `Disallow: /`, `noindex` и `_headers`) |
| `npm run preview` | Локальный предпросмотр публичной сборки |
| `npm run preview:admin` | Локальный предпросмотр админской сборки (`http://localhost:4174`) |
| `npm run lint` | Проверка кода через ESLint |

---

## Маршруты приложения

### Публичный сайт (`npm run build` → `dist/`, домен `mokarest.pp.ua`)

| URL | Компонент | Назначение |
| --- | --- | --- |
| `/` | `HomeHub` (`src/App.jsx`) | Стартовый экран-разводящий (split-screen выбор между Рестораном и Кинотеатром) |
| `/restaurant` | `Restaurant` | Лендинг ресторана MOKA, ссылка на внешнее меню и онлайн-бронь столика |
| `/cinema` | `Cinema` | Сайт кинотеатра MOKA Cinema, афиша из Firestore, выбор мест и бронирование билетов |
| `*` (включая `/admin`, `/moka-admin-secret-hub`, `/customer-screen`) | `NotFound` | Страница 404 — код админки полностью отсутствует в публичной сборке |

### Изолированная админ-панель (`npm run build:admin` → `dist-admin/`, поддомен `panel.mokarest.pp.ua`)

Рекомендуется закрывать поддомен через **Cloudflare Access (Zero Trust / OTP на email)** поверх Firebase Auth.

| URL | Компонент | Назначение |
| --- | --- | --- |
| `/` | `Admin` (`src/admin/AdminApp.jsx`) | Панель администратора (заказы, брони, промокоды, CMS фильмов, POS-касса) с проверкой домена, UID и защитой от подбора пароля |
| `/customer-screen` | `CustomerScreen` | Второй монитор для гостя на кассе (синхронизация через `localStorage` + Firestore `pos_display/main`) |

---

## Структура проекта

```text
moka/
├── README.md                                 # Этот файл документации
└── my-project/
    ├── index.html                            # HTML-шаблон, SEO- и geo-метатеги, фавиконки
    ├── package.json                          # Зависимости и npm-скрипты
    ├── package-lock.json                     # Зафиксированные версии пакетов
    ├── vite.config.js                        # Конфигурация Vite, Tailwind v4 и PWA-манифеста
    ├── eslint.config.js                      # Flat-конфигурация ESLint
    ├── .gitignore                            # Исключения для Git
    ├── public/
    │   ├── favicon.png ... favicon7.png      # Иконки сайта разных размеров (16x16 – 180x180)
    │   ├── robots.txt                        # Инструкции для поисковых роботов
    │   └── sitemap.xml                       # Карта сайта (/, /restaurant, /cinema)
    └── src/
        ├── main.jsx                          # Точка входа React + BrowserRouter
        ├── App.jsx                           # Роутинг, Toaster, ScrollToTop и стартовый экран HomeHub
        ├── index.css                         # Подключение Tailwind CSS (@import "tailwindcss")
        ├── App.css                           # Дублирующий CSS-файл (не импортируется)
        ├── assets/
        │   ├── logo.png                      # Логотип MOKA Cinema для светлой шапки
        │   ├── logo1.webp                    # Логотип MOKA Cinema для тёмного футера
        │   ├── logo-restaurant.png           # Логотип MOKA Restaurant для светлой шапки
        │   └── logo-restaurant-dark.webp     # Логотип MOKA Restaurant для тёмного футера
        ├── shared/
        │   ├── firebase.js                   # Инициализация Firebase, Auth, Firestore, App Check
        │   ├── data.js                       # Палитра цветов, фото галереи, слоты времени, категории меню
        │   └── helpers.js                    # Утилиты дат/времени и форматирование на украинском (uk-UA)
        ├── restaurant/
        │   ├── pages/
        │   │   └── Restaurant.jsx            # Главная страница ресторана, логика брони и Telegram-отправка
        │   └── components/
        │       ├── Navbar.jsx                # Фиксированная шапка с подсветкой активной секции
        │       ├── Logo.jsx                  # Текстовый брендовый логотип MOKA restaurant
        │       ├── BookingModal.jsx          # Двухшаговое модальное окно бронирования столика
        │       └── Footer.jsx                # Контакты, Instagram, переход в кинотеатр, Google Maps
        ├── cinema/
        │   ├── pages/
        │   │   └── Cinema.jsx                # Страница кинотеатра, BookingContext, Firestore-транзакции
        │   └── components/
        │       ├── Navbar.jsx                # Фиксированная шапка кинотеатра
        │       ├── Logo.jsx                  # Графический логотип MOKA Cinema (logo.png)
        │       ├── DateSelector.jsx          # Горизонтальный выбор даты сеанса
        │       ├── BookingModal.jsx          # 4-шаговая модалка: фильм → зал 6×5 → форма/промокод → успех
        │       └── Footer.jsx                # Контакты, переход в ресторан, Google Maps, логотип logo1.webp
        └── admin/
            ├── Admin.jsx                     # Админ-панель: вход, заказы, брони, промокоды, CMS фильмов, касса
            └── CustomerScreen.jsx            # Экран покупателя для второго монитора кассы
```

---

## Подробный разбор всех файлов с кодом

### 1. Конфигурация и точка входа

#### `my-project/vite.config.js`
Настраивает сборщик Vite с тремя плагинами:
- `@vitejs/plugin-react` — поддержка React/JSX.
- `@tailwindcss/vite` — интеграция Tailwind CSS v4.
- `vite-plugin-pwa` (`VitePWA`) — автообновляемый Service Worker (`registerType: 'autoUpdate'`) и Web App Manifest (`MOKA Complex`, `theme_color: #232521`, `background_color: #DFDACF`, `display: standalone`).

#### `my-project/index.html`
Базовый HTML-документ с языком `lang="uk"`. Содержит SEO-теги (`description`, `keywords`), гео-координаты с. Маршинці (`48.2238;26.2847`, `UA-77`), набор фавиконок (`/favicon.png`–`/favicon7.png`) и точку монтирования `<div id="root"></div>` со скриптом `/src/main.jsx`.

#### `my-project/eslint.config.js`
Flat-конфиг ESLint для всех `*.js`/`*.jsx` (кроме `dist/`), включает `js.configs.recommended`, `eslint-plugin-react-hooks` и `eslint-plugin-react-refresh`.

#### `my-project/public/robots.txt` и `my-project/public/sitemap.xml`
Файлы для индексации поисковиками. `sitemap.xml` перечисляет `/`, `/restaurant` и `/cinema`. Сейчас в обоих файлах указан домен-заглушка `https://твій-домен.web.app/`.

#### `my-project/src/main.jsx`
Монтирует React-приложение в `#root` внутри `<StrictMode>` и `<BrowserRouter>`, подключает `index.css` и передаёт все маршруты (`path="/*"`) в компонент `App`.

#### `my-project/src/index.css` и `my-project/src/App.css`
Оба файла содержат единственную строку `@import "tailwindcss";`. В приложении используется только `index.css` (`App.css` нигде не импортируется).

#### `my-project/src/App.jsx`
Корневой компонент приложения:
- **`ScrollToTop`** — при смене `pathname` мгновенно прокручивает страницу вверх (`behavior: 'instant'`).
- **`HomeHub`** — главная страница `/` в формате split-screen (`100dvh`):
  - Подгружает Google Fonts (`Caveat`, `Nunito`) и добавляет CSS-анимации (`.bg-breathe` — плавное масштабирование фона, `.btn-shine` — блик на кнопках).
  - По центру закреплён полупрозрачный бейдж `MOKA`.
  - Левая/верхняя половина ведёт на `/restaurant` («Смакуй / Ресторан / Меню та Бронь»), правая/нижняя — на `/cinema` («Дивись / Кінотеатр / Афіша та Квитки»).
- **`App`** — подключает глобальный `<Toaster />` (`react-hot-toast`) в фирменных цветах и объявляет все 5 маршрутов (`Routes`).

---

### 2. Общие модули (`src/shared/`)

#### `my-project/src/shared/firebase.js`
Инициализирует Firebase SDK для проекта `mokacinema-40105`:
- Создаёт и экспортирует `auth` (`getAuth`) и `db` (`getFirestore`).
- В браузере инициализирует `initializeAppCheck` с `ReCaptchaV3Provider` только при заданной переменной `VITE_RECAPTCHA_V3_SITE_KEY` в `.env`.

#### `my-project/src/shared/data.js`
Статические константы и контент:
- `COLORS` — фирменная палитра: `beige: '#DFDACF'`, `dark: '#232521'`, `accent: '#A34A28'`.
- `ROW_1`, `ROW_2`, `ROW_3` — массивы изображений и пропорций (`aspect-*`) для трёх бегущих строк галереи кинотеатра.
- `KIDS_ROOM_IMAGES` — 2 фото для секции детской комнаты ресторана.
- `AVAILABLE_TIMES` — доступные часы брони столика (`11:00` – `22:00` с шагом 1 час).
- `GUEST_OPTIONS` — варианты количества гостей (`1-2 особи`, `3-4 особи`, `5-6 осіб`, `7+ (Бенкет)`).
- `MENU_ITEMS` — 4 блока превью меню ресторана (`01 Салати та закуски`, `02 Гарячі страви`, `03 Десерти`, `04 Вино та Напої`).

#### `my-project/src/shared/helpers.js`
Вспомогательные функции работы с датами (локаль `uk-UA`):
- `generateDates(daysCount)` — генерирует массив объектов `Date` на `daysCount` дней начиная с сегодня.
- `getDatesForMovie(movie)` — строит список дат проката фильма от `max(today, movie.startDate)` до `movie.endDate`.
- `isSessionPast(sessionDate, sessionTime)` — проверяет, прошёл ли уже указанный день/час относительно текущего времени (используется для блокировки прошедших слотов в ресторане и кинотеатре).
- `getWeekday(date)`, `getMonthShort(date)`, `getFullDateName(date)` — форматирование дня недели, короткого месяца и полной даты через `Intl.DateTimeFormat('uk-UA')`.

---

### 3. Модуль ресторана (`src/restaurant/`)

#### `my-project/src/restaurant/pages/Restaurant.jsx`
Основная страница ресторана `/restaurant`:
- **SEO / Open Graph:** динамически обновляет `document.title`, `<meta name="description">` и `og:*` теги.
- **Авторизация:** при монтировании выполняет `signInAnonymously(auth)` и сохраняет `user` в состоянии.
- **Навигация и скролл:** отслеживает `scrollY` через `requestAnimationFrame`, вычисляет активную секцию (`about`, `philosophy`, `menu`, `kids`, `atmosphere`, `contacts`), управляет кнопкой «Наверх» и блокировкой скролла при открытии модалок.
- **Секции страницы:**
  1. `#about` — два фото с лайтбоксом (`GalleryImage`) и главный заголовок «Ресторан Moka — Коли їжа має ЕМОЦІЮ».
  2. `#philosophy` — тёмный блок с философией кухни и тремя фото.
  3. `#menu` — чередующиеся карточки из `MENU_ITEMS` и внешняя ссылка `ПЕРЕГЛЯНУТИ МЕНЮ` на сервис `expz.menu`.
  4. `#kids` — блок «Дитяча кімната» (PS5, интерактивный стол-планшет, игрушки, няня + 2 фото).
  5. `#atmosphere` — фотосетка интерьера и цитата.
  6. Блок быстрого бронирования с кнопкой `Забронювати`.
- **Логика бронирования (`handleBookingSubmit`):**
  - Валидирует имя, украинский формат телефона `^\+380\d{9}$` (автомаска в `handlePhoneChange`) и проверяет, что слот не в прошлом.
  - Записывает бронь в Firestore-коллекцию `restaurant_bookings` (`userId`, `name`, `phone`, `date` в формате `YYYY-MM-DD`, `time`, `guests`, `createdAt`, `status: 'new'`).
  - Отправляет HTML-уведомление в Telegram через Bot API.
  - Переводит модалку на шаг `2` (экран подтверждения).
- **Лайтбокс галереи:** открывает любое фото по клику в полноэкранном оверлее.

#### `my-project/src/restaurant/components/Navbar.jsx`
Фиксированная шапка ресторана:
- При прокрутке (`scrollY > 50`) становится полупрозрачной с blur-эффектом (`bg-[#DFDACF]/95 backdrop-blur-md`).
- Десктопное меню-капсула со скроллом к секциям и точкой-индикатором активного раздела.
- Кнопка `Бронювати` плавно выезжает справа при `scrollY > 500`.
- На экранах `< lg` переключается на бургер-меню с выпадающей панелью.

#### `my-project/src/restaurant/components/Logo.jsx`
Текстовый логотип (`food & fun` / `MOKA` / `restaurant`) с пропом `dark` для использования на светлом (Navbar) и тёмном (Footer) фоне.

#### `my-project/src/restaurant/components/BookingModal.jsx`
Двухшаговое модальное окно бронирования столика:
- **Шаг 1 (форма):** горизонтальный выбор даты (из 10 ближайших дней), выбор времени (прошедшие слоты фильтруются через `isSessionPast`), кастомный dropdown количества гостей, поля имени и телефона, обязательный чекбокс согласия на обработку данных (блокирует кнопку `ПІДТВЕРДИТИ`).
- **Шаг 2 (успех):** подтверждение заявки с выбранной датой, временем и числом гостей.

#### `my-project/src/restaurant/components/Footer.jsx`
Секция `#contacts` и тёмный подвал: адрес (`вулиця Центральна, 156, Маршинці`), кликабельный телефон `+380 95 585 9995`, график `11:00 - 23:00`, ссылки на Instagram (`@moka.rest`, `@moka.cinema`), кнопка перехода на `/cinema`, встроенный `<iframe>` Google Maps, локальный SEO-текст и копирайт.

---

### 4. Модуль кинотеатра (`src/cinema/`)

#### `my-project/src/cinema/pages/Cinema.jsx`
Главная страница кинотеатра `/cinema` и провайдер контекста `BookingContext`:
- **Загрузка афиши:** читает коллекцию `movies` из Firestore (`getDocs`), нормализуя `startDate`/`endDate` (поддерживает и Firestore Timestamp, и строки).
- **Статус работы:** каждую минуту проверяет текущий час (`11 <= hours < 23`) и показывает бейдж «Відкрито зараз» (зелёный пульсирующий) или «Зараз зачинено» (красный).
- **Динамический SEO/OG:** при открытии модалки конкретного фильма меняет `document.title` и `og:image` на название и постер этого фильма.
- **Realtime-синхронизация занятых мест:** при открытой модалке на шаге `>= 0` подписывается через `onSnapshot` на документ `sessions/${movie.id}-${YYYYMMDD}-${HHMM}`. Если кто-то успел занять кресло в реальном времени, оно автоматически исчезает из `selectedSeats`.
- **Покупка/бронирование (`handlePaymentSubmit`):**
  - Проверяет имя, телефон (`+380XXXXXXXXX`) и наличие выбранных мест.
  - Внутри `runTransaction(db, ...)` атомарно проверяет отсутствие конфликта мест и дописывает `selectedSeats` в массив `bookedSeats` документа `sessions/{sessionId}`.
  - Создаёт документ заказа в коллекции `orders`.
  - Отправляет уведомление о заказе в Telegram.
  - Переводит модалку на шаг `2` («Успешно»).
- **Секции страницы:**
  1. `#about` — Hero с логотипом, статусом работы и фото зала.
  2. `#afisha` — тёмная секция с сеткой карточек фильмов из Firestore, возрастным рейтингом и кнопками времени сеансов.
  3. `#book` — CTA-блок «Квитки онлайн» (открывает модалку с шага выбора фильма `-1`).
  4. `#gallery` — 3 бесконечные бегущие ленты фото (`ROW_1`, `ROW_2`, `ROW_3`) с паузой при наведении и лайтбоксом, который сам закрывается через 10 секунд.

#### `my-project/src/cinema/components/BookingModal.jsx`
Многошаговое модальное окно бронирования билетов (потребляет `BookingContext`):
- **Динамический расчёт цены (`getTicketPrice`):**
  - Пятница, суббота, воскресенье — **175 ₴** весь день.
  - Понедельник–четверг до 17:00 — **120 ₴**.
  - Понедельник–четверг с 17:00 и позже — **140 ₴**.
- **Шаги (`checkoutStep`):**
  - `-1` — список всех фильмов с быстрым выбором сеанса.
  - `0` — выбор даты (`DateSelector`), выбор времени сеанса и интерактивная схема зала (**6 рядов × 5 мест = 30 кресел**, ID вида `1-1` … `6-5`). Справа — панель заказа со списком выбранных мест и итоговой суммой.
  - `1` — форма контактных данных (имя, телефон, чекбокс согласия) + блок ввода промокода (`checkPromoCode` проверяет коллекцию `promos` в Firestore по ID в верхнем регистре и применяет процентную скидку).
  - `2` — экран успешного оформления.

#### `my-project/src/cinema/components/DateSelector.jsx`
Горизонтальная прокручиваемая лента кнопок выбора даты. Автоматически делает неактивными дни, в которые все сеансы выбранного фильма уже прошли.

#### `my-project/src/cinema/components/Navbar.jsx`, `Logo.jsx`, `Footer.jsx`
Аналоги компонентов ресторана, адаптированные для кинотеатра:
- `Logo.jsx` рендерит картинку `src/assets/logo.png`.
- `Navbar.jsx` навигация по секциям `about`, `afisha`, `gallery`, `contacts` и кнопка `Квитки`.
- `Footer.jsx` содержит ссылку перехода в `/restaurant`, карту Google Maps и тёмный футер с `src/assets/logo1.webp`.

---

### 5. Админ-панель, касса и экран клиента (`src/admin/`)

#### `my-project/src/admin/Admin.jsx`
Полноценная панель управления бизнесом по адресу `/moka-admin-secret-hub`:
- **Авторизация:** слушает `onAuthStateChanged(auth)` и пускает только не-анонимных пользователей (`currentUser && !currentUser.isAnonymous`). Форма входа использует `signInWithEmailAndPassword`.
- **5 вкладок (`activeTab`):**
  1. **`cinema` (Замовлення):**
     - Карточки дневной аналитики (общий доход за сегодня, продано билетов, разбивка «Сайт» vs «Каса»).
     - Переключатель **«Майбутні сеанси» / «Архів»** (фильтруется по дате/времени сеанса функцией `isCinemaOrderPast`).
     - Таблица заказов с пометкой источника (`Каса` / сайт) и возможностью безвозвратно удалить архивные записи.
     - **Экспорт в CSV** (`moka_cinema_report.csv`).
  2. **`resto` (Ресторан):**
     - Таблица броней столиков из `restaurant_bookings`, деление на будущие/архив (`isRestoOrderPast`), удаление архивных записей и экспорт в CSV (`moka_resto_report.csv`).
  3. **`promos` (Промокоди):**
     - Создание промокодов (ID документа = код в `UPPERCASE`, поле `discount`: 1–100%) и удаление активных промокодов из коллекции `promos`.
  4. **`movies` (Фільми — CMS афиши):**
     - Форма добавления и редактирования фильма: название, жанр, возрастной рейтинг, URL постера, даты начала/окончания проката, динамический список сеансов (автосортировка времени).
     - Список текущей афиши с кнопками редактирования (`Ред.`) и удаления (`Trash2`).
  5. **`cashier` (Каса — офлайн POS):**
     - Выбор фильма, даты и времени сеанса, загрузка занятых мест из `sessions/{sessionId}`.
     - Схема зала 6×5, применение промокода, калькулятор сдачи (`Отримано готівки`, кнопка «Без решти», автоматический расчёт сдачи).
     - Транзакционная продажа (`runTransaction`): блокирует места в `sessions` и записывает заказ в `orders` с `source: 'cashier_sale'` и `customerName: 'Каса (Офлайн)'`.
     - **Синхронизация со вторым экраном:** при любом изменении фильма, даты, сеанса, выбранных/занятых мест или скидки записывает JSON-состояние в `localStorage['customer_screen']` (и очищает его при уходе со вкладки «Каса»).

#### `my-project/src/admin/CustomerScreen.jsx`
Экран покупателя для вывода на второй монитор кассы (`/customer-screen`):
- Читает `localStorage.getItem('customer_screen')` и слушает кросс-вкладочное событие `window.addEventListener('storage', ...)`.
- **Режим ожидания (заставка):** когда в кассе не выбран фильм, показывает полноэкранный фон кинотеатра, надпись `MOKA CINEMA • Каса вільна` и сменяющиеся каждые 5 секунд цитаты из культовых фильмов (`MOVIE_QUOTES`).
- **Активный режим:** в реальном времени отображает клиенту схему зала 6×5 (свободные/выбранные/занятые места) и чек справа с фильмом, датой, временем, ценой за билет, применённой скидкой и итоговой суммой «До сплати».

---

## Архитектура данных (Firebase Firestore) и интеграции

### Коллекции Firestore

| Коллекция | Формат ID документа | Основные поля |
| --- | --- | --- |
| `movies` | авто-ID | `title`, `genre`, `image`, `rating`, `startDate`, `endDate`, `sessions: string[]` |
| `sessions` | `${movieId}-${YYYYMMDD}-${HHMM}` | `bookedSeats: string[]` (массив мест вида `"1-1"`, `"3-4"`) |
| `orders` | авто-ID | `customerName`, `customerPhone`, `movieId`, `movieTitle`, `sessionDate`, `sessionTime`, `seats`, `totalPrice`, `promoUsed`, `source?`, `createdAt` |
| `restaurant_bookings` | авто-ID | `userId`, `name`, `phone`, `date` (`YYYY-MM-DD`), `time`, `guests`, `status`, `createdAt` |
| `promos` | `CODE` (верхний регистр) | `discount` (число 1–100), `createdAt` |

### Ценовая политика кинотеатра

Реализована функцией `getTicketPrice(date, sessionTime)` (дублируется в `src/cinema/components/BookingModal.jsx` и `src/admin/Admin.jsx`):
- **Пт, Сб, Вс (весь день):** `175 ₴`
- **Пн–Чт (сеансы до 17:00):** `120 ₴`
- **Пн–Чт (сеансы с 17:00):** `140 ₴`

---

## Статус исправлений (обновлено)

Все проблемы из аудита устранены в текущей версии кода:

- **Дизайн и реальные фото (`mokarest.pp.ua`):**
  - Внедрены реальные фотографии ресторана, открытой кухни, бара, детской комнаты и камерного 30-местного кинозала MOKA (`src/shared/data.js`).
  - Глобально подключены фирменные шрифты `Unbounded`, `Onest` и `Caveat` (`index.html`, `src/index.css`) с поддержкой `prefers-reduced-motion` и `tabular-nums`; удалены инлайн-блоки `<style dangerouslySetInnerHTML>` и неиспользуемый `App.css`.
  - Исправлено наложение логотипа на главном экране `/`, добавлены быстрые переходы `Ресторан ↔ Кінотеатр` в шапке, исправлена опечатка «в тиші», убраны битые Google Maps `iframe` (заменены на прямую кнопку маршрута и визуальную карточку локации).
  - Все модальные окна построены на общем доступном компоненте `src/shared/components/ModalShell.jsx` со стеком закрытия по `Esc` и клику по фону, а ссылка политики открывает реальный `PrivacyModal.jsx`.
  - Схема зала вынесена в общий компонент `src/shared/components/SeatMap.jsx` с нумерацией кресел `1–5` и ARIA-метками.
- **Серверная часть, безопасность и логика:**
  - Убраны захардкоженные токены Telegram из клиентского кода; добавлены готовые серверные триггеры Firebase Cloud Functions (`my-project/functions/index.js`) и правила безопасности (`my-project/firestore.rules`, `my-project/firebase.json`, `my-project/.env.example`).
  - Firebase App Check инициализируется только при наличии реального `VITE_RECAPTCHA_V3_SITE_KEY` (0 ошибок `400` в локальной разработке).
  - Вынесена единая логика тарифов в `src/shared/pricing.js` — исправлены баги с сохранением `200 ₴` и устаревшей скидкой промокода; проверка промокодов переведена с `getDocs` на точечный `getDoc`.
  - Унифицирован парсинг локальных дат и проверка режима работы по киевскому времени (`Europe/Kyiv`) в `src/shared/helpers.js`.
  - Обновлены `public/robots.txt`, `public/sitemap.xml` (домен `mokarest.pp.ua`), `vite.config.js` (существующие PWA-иконки) и добавлен 404-маршрут.
- **Админ-панель и Касса (`src/admin/`):**
  - Монолит `Admin.jsx` разбит на модульные вкладки (`OrdersTab`, `RestaurantTab`, `CashierTab`, `MoviesTab`, `PromosTab`) с **realtime `onSnapshot`**.
  - Добавлены: отмена активных заказов с транзакционным освобождением кресел в `sessions`, поиск и фильтры, статусы и заметки/столики для броней ресторана, выбор оплаты на кассе (`Готівка` / `Термінал`), печать кассового чека (`window.print()`), всегда видимые кнопки редактирования фильмов на планшетах/телефонах, корректный CSV-экспорт с UTF-8 BOM и экранированием, а также кросс-устройственная синхронизация `CustomerScreen` через `localStorage` + Firestore `pos_display/main`.

> **Важно после обновления:** отзови старые токены Telegram-ботов в `@BotFather`, задеплой `firestore.rules` и `functions/` (`firebase deploy --only firestore:rules,functions`) с секретами `TELEGRAM_RESTO_BOT_TOKEN`, `TELEGRAM_CINEMA_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, а для продакшена задай `VITE_RECAPTCHA_V3_SITE_KEY` и `VITE_ADMIN_EMAILS` в `.env`.
