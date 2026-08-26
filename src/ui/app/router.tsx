import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { CalendarPage } from "@/pages/calendar";
import { JobPage } from "@/pages/job";
import { JobsPage } from "@/pages/jobs";
import { MusicPage } from "@/pages/music";
import { NewJobPage } from "@/pages/new-job";
import { SettingsPage } from "@/pages/settings";
import { NewsPage } from "@/pages/news";
import { TrendSourcesPage } from "@/pages/trend-sources";
import { TrendsPage } from "@/pages/trends";
import { ThumbnailPage } from "@/pages/thumbnail";
import { Shell } from "./Shell";

/**
 * Маршрути.
 *
 * Раніше екран вибирався полем у zustand, і ціна цього була не в архітектурі, а
 * в щоденному: перезавантаження вкладки викидало на список задач, посилання на
 * задачу не існувало як поняття, а кнопка «назад» у браузері виходила з
 * застосунку. Тепер екран — це адреса: `/jobs/<id>` можна лишити відкритим на
 * ніч і повернутись до тієї самої задачі, а не шукати її в списку.
 *
 * Дерево описане кодом, а не файлами: файлові маршрути тягнуть за собою плагін
 * до збирача, а тут збирач — сам Bun, і сторінок рівно десять.
 *
 * Версія маршрутизатора прибита цвяхом (`1.169.2`) свідомо. Починаючи з 1.170
 * усередині `router-core` зʼявилось кільце імпортів `router.js` ↔
 * `load-client.js`, і збирач Bun у режимі розробки віддає в такому кільці
 * порожній модуль: сторінка падає ще до першого малювання з
 * `Cannot read properties of null (reading 'replaceRouteChunk')`. Перш ніж
 * піднімати версію, відкрийте будь-яку адресу й гляньте в консоль.
 *
 * `/` — список задач; він і є входом у все інше. Сторінка задачі й форма
 * створення живуть поруч із ним, а не в навігації: у першу заходять зі списку,
 * у другу — кнопкою звідти ж.
 */

const rootRoute = createRootRoute({ component: Shell });

const jobsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: JobsPage,
});

const jobRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/jobs/$jobId",
  component: JobPage,
});

const newJobRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/new",
  component: NewJobPage,
});

const calendarRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/calendar",
  component: CalendarPage,
});

const musicRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/music",
  component: MusicPage,
});

const thumbsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/thumbs",
  component: ThumbnailPage,
});

const trendsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trends",
  component: TrendsPage,
});

/*
 * Канали ніші — окремий екран, а не вкладка на дошці: дошку відкривають
 * щодня на хвилину, а список складають раз і надовго.
 */
const trendSourcesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trends/sources",
  component: TrendSourcesPage,
});

/*
 * Стрічка джерел — сусід дошки, а не її частина: дошка каже, що вже зайшло,
 * стрічка — про що ще ніхто не зняв.
 */
const newsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trends/news",
  component: NewsPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});

const routeTree = rootRoute.addChildren([
  jobsRoute,
  jobRoute,
  newJobRoute,
  calendarRoute,
  trendsRoute,
  trendSourcesRoute,
  newsRoute,
  musicRoute,
  thumbsRoute,
  settingsRoute,
]);

export const router = createRouter({ routeTree });

/*
 * Реєстрація робить адреси типізованими: `to="/jobs/$jobId"` без `jobId` у
 * `params` перестає збиратись, а не мовчки веде на сторінку без задачі.
 */
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
