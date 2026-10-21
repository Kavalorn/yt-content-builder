import type { NewsStory, SortDir, StorySort } from "@/shared/api";

/**
 * Порядки стрічки. `dir` — природний напрям: з нього порядок починається, коли
 * його обирають; перемикач напряму лише перевертає.
 */
export const STORY_SORTS: { value: StorySort; label: string; hint: string; dir: SortDir }[] = [
  {
    value: "heat",
    label: "Помітне",
    hint: "незвично багато уваги для свого джерела, з поправкою на вік",
    dir: "desc",
  },
  {
    value: "outlier",
    label: "Множник",
    hint: "у скільки разів більше балів за типове для джерела, без поправки на вік",
    dir: "desc",
  },
  {
    value: "growth",
    label: "Розганяється",
    hint: "балів за годину між двома останніми обходами",
    dir: "desc",
  },
  { value: "score", label: "Бали", hint: "просто найбільші числа — між джерелами несумірні", dir: "desc" },
  { value: "comments", label: "Коментарі", hint: "скільки сперечаються — окремо від балів", dir: "desc" },
  { value: "fresh", label: "Дата", hint: "за часом появи", dir: "desc" },
  {
    value: "source",
    label: "Джерело",
    hint: "групами за назвою джерела, у групі — найбільший множник спершу",
    dir: "asc",
  },
  { value: "fit", label: "Оцінка", hint: "наскільки пасує каналу; без оцінки — у кінці", dir: "desc" },
];

export const storySortDir = (sort: StorySort): SortDir =>
  STORY_SORTS.find((s) => s.value === sort)?.dir ?? "desc";

/** Напрям словами свого мірила: «новіші спершу» читається швидше за «за спаданням». */
export const SORT_WAYS: Record<StorySort, Record<SortDir, string>> = {
  heat: { desc: "помітніші спершу", asc: "тихіші спершу" },
  outlier: { desc: "більший спершу", asc: "менший спершу" },
  growth: { desc: "швидші спершу", asc: "повільніші спершу" },
  score: { desc: "більше спершу", asc: "менше спершу" },
  comments: { desc: "більше спершу", asc: "менше спершу" },
  fresh: { desc: "новіші спершу", asc: "старіші спершу" },
  source: { asc: "А → Я", desc: "Я → А" },
  fit: { desc: "найкраща спершу", asc: "найслабша спершу" },
};

/**
 * Відбір за оцінкою під канал. Межі ті самі, що й у підписах оцінки: 8 —
 * рівно в тему, 6 — близько, 4 — поруч.
 */
export type FitFilter = number | "none";

export const FIT_FILTERS: { value: FitFilter; label: string; short: string }[] = [
  { value: 8, label: "від 8 — рівно в тему", short: "≥8" },
  { value: 6, label: "від 6 — близько", short: "≥6" },
  { value: 4, label: "від 4 — поруч", short: "≥4" },
  { value: "none", label: "ще без оцінки", short: "без" },
];

export const isFitFilter = (value: unknown): value is FitFilter =>
  FIT_FILTERS.some((f) => f.value === value);

/**
 * Порядок стрічки — один: вибрали інший стовпець — він і став порядком.
 * Ланцюжком (2026-10-17) прожило добу: щаблі після першого майже нічого не
 * міняли, а керувати ними було складніше, ніж користі з них.
 */
export type StoryOrder = { sort: StorySort; dir: SortDir };

/** Поки людина нічого не вибрала — помітне. */
export const DEFAULT_SORT: StorySort = "heat";

/** Що стоїть на екрані: вибраний порядок або за замовчуванням, без напряму — з природним. */
export const shownSort = (sort?: StorySort, dir?: SortDir): StoryOrder => {
  const key = sort ?? DEFAULT_SORT;
  return { sort: key, dir: dir ?? storySortDir(key) };
};

/** Скорочено — щоб рядок керування не розповзався; повна назва в підказці. */
export const NEWS_WINDOWS: { value: string; label: string; title: string }[] = [
  { value: "1", label: "1д", title: "доба" },
  { value: "3", label: "3д", title: "3 дні" },
  { value: "7", label: "7д", title: "тиждень" },
  { value: "14", label: "14д", title: "2 тижні" },
  { value: "0", label: "усе", title: "увесь час — статті лежать місяць" },
];

/** Понад півтори — набирає швидше, ніж у середньому за своє життя. */
export const isHot = (story: NewsStory): boolean => (story.rising ?? 0) >= 1.5;

/** Темп зараз: розганяється, набирає як звичайно чи стала — менше бала за годину. */
export type StoryPace = "hot" | "steady" | "flat";

export const paceOf = (story: NewsStory): StoryPace =>
  isHot(story) ? "hot" : story.growth !== null && story.growth < 1 ? "flat" : "steady";

/**
 * Чим джерело міряє увагу — і як це назвати.
 *
 * У GitHub увага — зірки, і вони йдуть тижнями, тож сервер порівнює там не
 * суму, а темп: зірок за добу життя репозиторію. Тоді й типове для GitHub —
 * темп, а множник — «у скільки разів швидше».
 */
export type ScoreUnits = {
  /** Після самого числа: «240 балів», «1800 зірок». */
  score: string;
  /** Після типового: «типово 90 балів», «типово 270 зірок за добу». */
  base: string;
  /** Підказка до множника. */
  multiplier: string;
};

const POINTS: ScoreUnits = {
  score: "балів",
  base: "балів",
  multiplier: "у скільки разів більше уваги, ніж у типового матеріалу цього ж джерела",
};

const STARS: ScoreUnits = {
  score: "зірок",
  base: "зірок за добу",
  multiplier: "у скільки разів швидше набирає зірки, ніж типовий новий репозиторій",
};

export const unitsOf = (kind: string): ScoreUnits => (kind === "github" ? STARS : POINTS);
