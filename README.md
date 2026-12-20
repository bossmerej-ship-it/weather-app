# NEBO — прогноз погоды

Погода сейчас, прогноз на 24 часа и 3 дня и подробности: ветер, осадки, УФ-индекс, давление, восход, закат и фаза луны. Живое небо на фоне меняется вместе с погодой и временем суток в выбранном городе.

[Открыть NEBO](https://weather-app-sage-six-68.vercel.app/) · [Скриншоты](#скриншоты) · [Быстрый запуск](#быстрый-запуск) · [English quick start](#english-quick-start)

## Скриншоты

![NEBO на компьютере: солнечный Дубай, крупная температура и начало почасового прогноза](docs/screenshots/desktop.jpg)

![Панель прогноза: кривая температуры на 24 часа, прогноз на 3 дня, ветер, солнце и луна, плитки с подробностями](docs/screenshots/dashboard.jpg)

<p align="center">
  <img src="docs/screenshots/mobile.jpg" width="260" alt="NEBO на телефоне: ясная ночь в Финиксе">
  &nbsp;
  <img src="docs/screenshots/mobile-details.jpg" width="260" alt="NEBO на телефоне: прогноз на 3 дня, ветер с компасом, солнце">
</p>

На скриншотах реальные ответы WeatherAPI на момент съёмки.

## Возможности

- **Поиск города.** Нажмите `/` или `Ctrl+K`, начните вводить название, и NEBO подскажет города. Выбирать можно мышью или стрелками. Недавние города сохраняются, а при следующем визите открывается последний выбранный. Кнопка с прицелом показывает погоду по геолокации.
- **24 часа.** Почасовой прогноз с плавной кривой температуры, окрашенной от холодного к тёплому, и шансом осадков под каждым часом. Переход на следующий день подписан. На компьютере часы листаются стрелками, на телефоне свайпом.
- **3 дня.** Минимум и максимум каждого дня на общей шкале. У сегодняшнего дня точкой отмечена текущая температура.
- **Подробности.** Ветер по шкале Бофорта с компасом и порывами, солнце и луна (дуга дня, время до заката или восхода, фаза и освещённость луны), ощущаемая температура с причиной, влажность и точка росы, осадки за сутки, УФ-индекс с советом, давление и видимость.
- **Живое небо.** Облака реагируют на движение мыши и нажатия, дождь и снег падают двумя слоями с разной скоростью. В карточке «Фон» можно выбрать сцену вручную или остановить анимацию. NEBO учитывает системную настройку уменьшения движения.
- **°C и °F.** Единицы переключаются в верхней панели и сохраняются в браузере.

## Быстрый запуск

Понадобятся Git, Node.js 24.15 или новее из ветки 24.x, npm и ключ [WeatherAPI](https://www.weatherapi.com/).

1. Клонируйте репозиторий и установите зависимости.

   ```bash
   git clone https://github.com/bossmerej-ship-it/weather-app.git
   cd weather-app
   npm ci
   ```

2. Скопируйте [`.env.example`](.env.example) в `.env.local` в корне проекта.

   macOS / Linux:

   ```bash
   cp .env.example .env.local
   ```

   Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Откройте `.env.local` и укажите свой ключ:

   ```dotenv
   VITE_WEATHER_API_KEY=your_weatherapi_key
   ```

   Файл `.env.local` игнорируется Git. Vite включает переменные `VITE_` в браузерную сборку.

3. Запустите сервер разработки.

   ```bash
   npm run dev
   ```

   Откройте адрес, который выведет Vite. При первом запуске загрузится погода в Астане.

Если после запуска погода недоступна, проверьте имя `VITE_WEATHER_API_KEY` и значение в `.env.local`. После изменения файла перезапустите `npm run dev`. Для `npm run preview` сначала пересоберите проект.

## Команды

| Команда | Назначение |
| --- | --- |
| `npm run dev` | Запустить сервер разработки Vite. |
| `npm run lint` | Проверить код через Oxlint. |
| `npm test` | Проверить обработку ответов API, расчёты прогноза, подсказки поиска и логику интерфейса. |
| `npm run build` | Собрать приложение в `dist`. |
| `npm run preview` | Запустить локальный сервер для готовой сборки. Сначала выполните `npm run build`. |

Тесты запускаются без ключа WeatherAPI. Отдельный файл можно проверить так: `node --test tests/weather-service.test.js` для запросов к API, `node --test tests/forecast.test.js` для расчётов прогноза, `node --test tests/details.test.js` для плиток с подробностями.

## Данные прогноза

NEBO получает данные из [WeatherAPI](https://www.weatherapi.com/): один запрос `forecast` даёт текущую погоду, часы, дни и астрономию, а `search` даёт подсказки городов. Время на графике, восход и закат показаны по часовому поясу выбранного города. Если прогноз недоступен, приложение показывает текущую погоду.

Под каждым часом и в дневных строках указан больший из доступных шансов дождя и снега. Значок показывает вид осадков, а тире означает, что вероятность недоступна.

Геолокация работает по HTTPS и на `localhost`. После разрешения браузера координаты используются для запроса погоды в WeatherAPI. Недавние города, единицы и настройка анимации хранятся только в `localStorage` браузера.

## Структура проекта

NEBO написан на React и собирается Vite. Кривая температуры, погодные значки, компас и дуга солнца нарисованы собственными SVG, без библиотек графиков. Интерфейсные значки взяты из Lucide, шрифт Manrope подключён локально.

| Путь | Что там |
| --- | --- |
| [`src/App.jsx`](src/App.jsx) | Раскладка страницы, горячие клавиши и подключение данных. |
| [`src/components/`](src/components/) | Верхняя панель, главный экран, почасовой и дневной прогноз, плитки, поиск города и живое небо. |
| [`src/services/weather.js`](src/services/weather.js) | Запросы к WeatherAPI, подсказки городов и проверка ответов. |
| [`src/lib/`](src/lib/) | Расчёты прогноза, плиток и кривой температуры, форматирование времени и показателей. |
| [`src/hooks/`](src/hooks/) | Загрузка погоды, подсказки, геолокация, настройки и анимация. |
| [`tests/`](tests/) | Тесты обработки данных, расчётов, подсказок и пользовательских действий. |
| [`docs/screenshots/`](docs/screenshots/) | Скриншоты для этого README. |

Авторы фотографий неба и условия использования указаны в [описании ресурсов неба](public/scenes/README.md).

## Публикация и CI

Для Vercel в [`vercel.json`](vercel.json) задана сборка `npm run build` с выходным каталогом `dist`. Укажите `VITE_WEATHER_API_KEY` в настройках окружений Production и Preview, где должен загружаться прогноз.

При обновлении `main` или пул-реквеста CI устанавливает зависимости, запускает линтер, тесты и сборку на Node.js 24. [Конфигурация GitHub Actions](.github/workflows/ci.yml)

## English quick start

NEBO shows current conditions, a 24-hour temperature curve, a three-day forecast and detail tiles for wind, sun and moon, precipitation, UV, pressure and visibility. [Open the live app](https://weather-app-sage-six-68.vercel.app/).

Use Git, Node.js 24.15 or newer within 24.x, npm and a [WeatherAPI key](https://www.weatherapi.com/).

1. Clone the repository and install dependencies.

   ```bash
   git clone https://github.com/bossmerej-ship-it/weather-app.git
   cd weather-app
   npm ci
   ```

2. Copy [`.env.example`](.env.example) to `.env.local` and set `VITE_WEATHER_API_KEY` to your key. Vite includes variables prefixed with `VITE_` in the browser bundle.
3. Run `npm run dev` and open the URL printed by Vite. NEBO starts with Astana on the first visit and remembers the last city afterwards. Press `/` or `Ctrl+K` to search for another location.

Run `npm run lint`, `npm test` and `npm run build` to check your changes. The production build goes to `dist`.
