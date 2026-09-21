/**
 * Хвіст сценарію з джерелами.
 *
 * Бот, який пише сценарії, дописує в кінець файлу рядок `SOURCES_JSON` і за ним
 * масив джерел. Це метадані, а не текст: у файл вони потрапляють тому, що
 * віддати два файли складніше, ніж один.
 *
 * Для конвеєра це означає рівно одне: до озвучки цей хвіст дійти не має. Далі
 * по ланцюгу сценарій читають як начитку — його міряють у символах, ріжуть на
 * чанки й промовляють уголос, — і півкілобайта посилань там стануть і зайвими
 * секундами в оцінці, і буквально прочитаними адресами в аудіо.
 *
 * Тому розбір тут робить дві речі одночасно: дістає джерела й віддає сценарій
 * без них. Одне без одного тут не буває — саме тому це одна функція, а не дві.
 */

/** Рядок, після якого в файлі починаються метадані. */
export const SOURCES_MARK = "SOURCES_JSON";

export type Source = { n: number; title: string; url: string };

export type ScriptTail = {
  /** Хвіст був. Саме за цим вирішується, чи переписувати файл. */
  found: boolean;
  /** Сценарій без хвоста — саме те, що можна віддавати в озвучку. */
  script: string;
  /** Розібрані джерела; порожньо — або їх не було, або хвіст не прочитався. */
  sources: Source[];
  /** Хвіст був, але JSON у ньому не розібрався. Текст — для журналу. */
  broken: string | null;
};

/** Рядок `SOURCES_JSON` сам по собі; пробіли з боків дозволені. */
const MARK_LINE = /^[ \t]*SOURCES_JSON[ \t]*$/m;

/** Скільки джерел має сенс: більше — і опис перетворюється на бібліографію. */
const MAX_SOURCES = 15;

/** Довша назва в описі однаково не читається, а місце з'їдає. */
const TITLE_MAX = 120;

/** Чим зазвичай відбивають назву сайту в кінці заголовка. */
const SITE_SEP = /\s+[-–—|·]\s+|\s+::\s+/g;

/** Мітки хоста, які не називають сайт: домени верхнього рівня й службові. */
const NOT_A_NAME = new Set([
  "www", "com", "org", "net", "io", "co", "uk", "ua", "dev", "app", "me", "info", "edu", "gov",
]);

/** Назва сайту коротка. Довший хвіст — це вже частина заголовка. */
const SITE_TAIL_MAX = 40;

/** Що лишиться після зрізу, має лишатись назвою, а не уламком. */
const TITLE_MIN = 15;

const squash = (text: string): string => text.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, "");

/**
 * Зрізати назву сайту з кінця заголовка.
 *
 * «Mixture of Experts Explained: How Sparse Activation - GuruSup» — назва
 * сайту тут не потрібна: в описі під нею одразу стоїть сама адреса, і сайт
 * видно з неї.
 *
 * Різати все після останнього тире не можна: у заголовках тире живе й саме по
 * собі («Sub-1-Bit Compression»), а «using llama.cpp» — це кінець назви, а не
 * підпис видавця. Тому рішення ухвалює не розділювач, а АДРЕСА: хвіст
 * зрізається лише тоді, коли він називає той самий сайт, куди веде посилання.
 * Збіг шукається по мітках хоста, тож «| NVIDIA Technical Blog» при
 * `developer.nvidia.com` теж упізнається.
 */
export function dropSite(title: string, url: string): string {
  /*
   * Ріжемо по ОСТАННЬОМУ розділювачу, а не розбираємо назву на частини.
   *
   * Тире всередині заголовка — звичайна річ («Mixture of Experts (MoE) — How
   * Sparse LLMs Scale - Yobitel»), і склеювання назви назад із шматків
   * з'їдало б його разом із підписом сайту.
   */
  const seps = [...title.matchAll(SITE_SEP)];
  const last = seps[seps.length - 1];
  if (!last || last.index === undefined) return title;

  const tail = title.slice(last.index + last[0].length).trim();
  if (!tail || tail.length > SITE_TAIL_MAX) return title;

  let labels: string[];
  try {
    labels = new URL(url).hostname.split(".");
  } catch {
    return title;
  }

  const hay = squash(tail);
  const names = labels.filter((l) => l.length >= 4 && !NOT_A_NAME.has(l.toLowerCase()));
  const isSite = names.some((label) => {
    const name = squash(label);
    return name.length >= 4 && (hay.includes(name) || name.includes(hay));
  });
  if (!isSite) return title;

  const cut = title.slice(0, last.index).trim();
  // Уламок гірший за зайвий підпис: «AI» замість «AI - Google» нічого не каже.
  return cut.length >= TITLE_MIN ? cut : title;
}

const isHttp = (value: string): boolean => /^https?:\/\//i.test(value);

/**
 * Адреса з поля `url`.
 *
 * Бот кладе туди не адресу, а markdown-посилання: `[https://a](https://a)`.
 * Перевірка «починається з http» відкидала такі рядки всі до одного — і хвіст
 * зрізався, лишаючи опис без джерел. Тобто розбирати обгортку тут обов'язково.
 *
 * З двох половинок переважує ТЕКСТ, а не ціль. Виглядає навиворіт, але саме
 * так у цих даних: трапляється `[справжня адреса](пошук google з нею ж
 * усередині)`, і ціль там — не джерело, а спосіб його знайти. Коли текст не
 * адреса (звичайне markdown-посилання), береться ціль.
 */
function cleanUrl(raw: string): string | null {
  let value = raw.trim().replace(/^<+|>+$/g, "").trim();

  if (value.startsWith("[")) {
    const split = value.lastIndexOf("](");
    if (split > 0 && value.endsWith(")")) {
      const text = value.slice(1, split).trim();
      const target = value.slice(split + 2, -1).trim();
      value = isHttp(text) ? text : target;
    }
  }

  value = unwrapSearch(value.trim());
  return isHttp(value) ? value : null;
}

/**
 * `google.com/search?q=<адреса>` — це не джерело, а дорога до нього.
 *
 * У списку такий рядок виглядає як помилка: людина натискає посилання на
 * статтю й потрапляє в пошук. Адреса всередині параметра — саме та, що треба.
 */
function unwrapSearch(value: string): string {
  try {
    const url = new URL(value);
    if (!/(^|\.)google\.[a-z.]+$/i.test(url.hostname) || !url.pathname.startsWith("/search")) {
      return value;
    }
    const q = url.searchParams.get("q") ?? "";
    return isHttp(q) ? q : value;
  } catch {
    return value;
  }
}

export function splitSources(text: string): ScriptTail {
  const at = text.search(MARK_LINE);
  if (at < 0) return { found: false, script: text, sources: [], broken: null };

  const script = text.slice(0, at).trimEnd();
  const tail = text.slice(at).replace(MARK_LINE, "").trim();

  const sources = parseSources(tail);

  // Хвіст зрізається в будь-якому разі, навіть коли не розібрався. Лишити його
  // у файлі означало б віддати ці рядки в озвучку — а це найгірший із двох
  // можливих наслідків: про зламаний JSON скаже журнал, а прочитану вголос
  // адресу вже нічим не виправити.
  return {
    found: true,
    script,
    sources,
    broken: sources.length === 0 ? tail.slice(0, 400) || "(після маркера порожньо)" : null,
  };
}

/**
 * Масив із хвоста.
 *
 * Шукаємо саме дужки, а не розбираємо хвіст цілком: між маркером і масивом
 * трапляється огорожа з трьох лапок, а після масиву — порожні рядки. Усе, що
 * не розібралось, — це порожній список, і це не помилка конвеєра.
 */
function parseSources(tail: string): Source[] {
  const start = tail.indexOf("[");
  const end = tail.lastIndexOf("]");
  if (start < 0 || end <= start) return [];

  let raw: unknown;
  try {
    raw = JSON.parse(tail.slice(start, end + 1));
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const out: Source[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { n, title, url } = item as { n?: unknown; title?: unknown; url?: unknown };

    if (typeof url !== "string") continue;
    const link = cleanUrl(url);
    if (!link) continue;

    const key = link.toLowerCase();
    if (seen.has(key)) continue;

    const name =
      typeof title === "string"
        ? dropSite(
            title
              .replace(/\s+/g, " ")
              .trim()
              // Кутові дужки YouTube не приймає в описі — ні в тексті, ні в назві.
              .replace(/[<>]/g, ""),
            link,
          ).slice(0, TITLE_MAX)
        : "";

    seen.add(key);
    out.push({
      n: typeof n === "number" && Number.isFinite(n) ? n : out.length + 1,
      title: name,
      url: link,
    });

    if (out.length >= MAX_SOURCES) break;
  }

  // Порядок беремо з номерів, якщо вони є: бот нумерує джерела за появою в
  // тексті, і це осмисленіший порядок, ніж той, у якому вони лягли в масив.
  return out.sort((a, b) => a.n - b.n);
}
