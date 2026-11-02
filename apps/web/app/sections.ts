import {
  AudioLinesIcon,
  BoxesIcon,
  CalendarDaysIcon,
  ChartLineIcon,
  FlaskConicalIcon,
  ImageIcon,
  LayoutListIcon,
  LibraryBigIcon,
  LightbulbIcon,
  MusicIcon,
  SettingsIcon,
  TrendingUpIcon,
  WandSparklesIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  analyticsScreen,
  analyticsVideoScreen,
  calendarScreen,
  enhanceScreen,
  jobScreen,
  jobsScreen,
  libraryScreen,
  musicScreen,
  newJobScreen,
  settingsScreen,
  thumbsScreen,
  trendSourcesScreen,
  trendsScreen,
  voiceScreen,
} from "./screens";

/**
 * Розділи застосунку — і те, які адреси кожному належать.
 *
 * Список тут, а не в шапці, бо читають його двоє: сама шапка (щоб підсвітити
 * поточний розділ) і перехід між сторінками (щоб знати, у який бік гортати).
 * Дві копії цього списку розійшлися б мовчки — і підсвічений розділ поїхав би
 * в один бік, а сторінка в інший.
 *
 * Сторінки задачі й створення в навігації немає навмисно: у першу заходять зі
 * списку, у другу — кнопкою звідти ж, і обидві мають зрозумілий шлях назад.
 *
 * `under` — адреси, які теж належать розділу, хоч і не збігаються з ним.
 * Сторінка задачі — продовження списку, а не окремий розділ: підсвічувати в
 * навігації треба те, звідки людина прийшла.
 *
 * Значки — не прикраса: у смузі з пʼяти слів однакової довжини око щоразу
 * читало всі пʼять. Форма впізнається швидше за текст.
 *
 * У кожного розділу поруч лежить `load` — та сама стрілка, якою його тягне
 * власна сторінка, взята зі `screens.ts`. Вона тут не для краси: без неї перший
 * захід у розділ виглядає зламаним. Екрани вантажаться ліниво, і при першому
 * кліку обгортка зʼявляється порожня, програє на порожнечі весь перехід, і вже
 * потім приїжджає вміст — тобто анімації наче й не було, а вміст наче вискочив.
 * Погрівши код наперед, ми робимо перший перехід таким, як усі наступні.
 *
 * Береться вона зі спільного місця, а не пишеться тут ще раз: складальник
 * ділить код за місцем виклику, і другий такий самий `import()` дав би другий
 * шматок — гріли б ми один, а вантажився б інший.
 *
 * `group` — розділ ховається в меню групи, а не стоїть у смузі сам. Порядок у
 * списку від цього не міняється: перехід гортає за ним, і розділ із меню
 * лишається там, де й був, — між сусідами, які стоять ліворуч і праворуч від
 * кнопки групи.
 */
export type SectionGroup = "resources" | "sandbox";

export const GROUPS: Record<SectionGroup, { label: string; icon: LucideIcon }> = {
  resources: { label: "Ресурси", icon: BoxesIcon },
  sandbox: { label: "Пісочниця", icon: FlaskConicalIcon },
};

export const SECTIONS: {
  to: string;
  label: string;
  icon: LucideIcon;
  under?: string[];
  group?: SectionGroup;
  load: () => Promise<unknown>;
}[] = [
  {
    to: "/",
    label: "Задачі",
    icon: LayoutListIcon,
    under: ["/jobs", "/new"],
    load: jobsScreen,
  },
  { to: "/calendar", label: "Календар", icon: CalendarDaysIcon, load: calendarScreen },
  {
    to: "/analytics",
    label: "Аналітика",
    icon: ChartLineIcon,
    under: ["/analytics"],
    load: analyticsScreen,
  },
  {
    to: "/trends",
    label: "Тренди",
    icon: TrendingUpIcon,
    under: ["/trends"],
    load: trendsScreen,
  },
  { to: "/thumbs", label: "Мініатюри", icon: ImageIcon, group: "resources", load: thumbsScreen },
  { to: "/library", label: "Бібліотека", icon: LibraryBigIcon, group: "resources", load: libraryScreen },
  { to: "/music", label: "Музика", icon: MusicIcon, group: "resources", load: musicScreen },
  { to: "/voice", label: "Голос", icon: AudioLinesIcon, group: "resources", load: voiceScreen },
  {
    to: "/sandbox/enhance",
    label: "Покращення голосу",
    icon: WandSparklesIcon,
    group: "sandbox",
    load: enhanceScreen,
  },
  { to: "/settings", label: "Налаштування", icon: SettingsIcon, load: settingsScreen },
];

/**
 * Ідеї й ресерч — у хмарному AFFiNE, а не в нас.
 *
 * Усередину застосунку його не вбудуєш: app.affine.pro забороняє показувати
 * себе в рамці (`X-Frame-Options: SAMEORIGIN`), а кука його входу —
 * `SameSite=lax`, тож у рамці на чужому сайті він однаково був би без входу.
 * Тому це посилання в окрему вкладку, а не розділ: ні переходу, ні плашки, ні
 * коду, який треба гріти.
 *
 * `after` — розділ, за яким воно стоїть у смузі.
 */
export const IDEAS = {
  href: "https://app.affine.pro",
  label: "Ідеї",
  icon: LightbulbIcon,
  after: "/trends",
};

/**
 * Екрани, у які заходять зсередини розділів, а не зі смуги.
 *
 * Їхніх посилань у шапці немає, тобто навести на них заздалегідь неможливо, —
 * а в задачу заходять частіше, ніж у будь-який розділ. Тому вони гріються
 * разом з усіма, коли браузерові однаково нічого робити.
 */
const DEEP: (() => Promise<unknown>)[] = [
  jobScreen,
  analyticsVideoScreen,
  newJobScreen,
  trendSourcesScreen,
];

/** Тихо: не зігрілось — значить, зайде звичайним шляхом, з очікуванням. */
const warm = (load: () => Promise<unknown>): void => void load().catch(() => {});

/** Погріти код одного розділу — на наведення чи на фокус, поки не клацнули. */
export const warmSection = (i: number): void => {
  const section = SECTIONS[i];
  if (section) warm(section.load);
};

/**
 * Погріти все, коли браузер вільний.
 *
 * Наведенням покрито не всі шляхи: у розділ заходять і з клавіатури, і з
 * телефона, де наведення немає взагалі. Простій — єдиний момент, коли можна
 * забрати мережу й нічого не відкласти; через це саме `requestIdleCallback`, а
 * не таймер.
 */
export function warmAll(): () => void {
  const all = [...SECTIONS.map((s) => s.load), ...DEEP];
  const run = () => all.forEach(warm);

  if (typeof requestIdleCallback !== "function") {
    const timer = setTimeout(run, 2_000);
    return () => clearTimeout(timer);
  }

  const idle = requestIdleCallback(run, { timeout: 5_000 });
  return () => cancelIdleCallback(idle);
}

/**
 * Котрий це розділ за порядком у шапці; `-1` — жоден.
 *
 * Номер, а не назва, бо питання до нього одне: цей розділ лівіше чи правіше за
 * той, де людина щойно була.
 */
export function sectionOf(pathname: string): number {
  return SECTIONS.findIndex(
    ({ to, under = [] }) =>
      pathname === to || under.some((p) => pathname === p || pathname.startsWith(p + "/")),
  );
}
