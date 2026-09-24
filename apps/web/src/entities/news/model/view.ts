import type { CoverageStatus, NewsStory, SortDir, StorySort } from "@/shared/api";

/**
 * Як показувати покриття.
 *
 * Це головна колонка стрічки, і слова тут важливіші за колір: «ніхто ще не
 * брався» — це заклик, а «вже знімають» — попередження, що ви другий. Тому
 * підписи прямі, без евфемізмів.
 */

export const STATUS_LABEL: Record<CoverageStatus, string> = {
  open: "ніхто ще не брався",
  starting: "вже знімають",
  covered: "тема відпрацьована",
};

/** Те саме одним словом — для щільного списку, де на підпис є стовпчик завширшки зі слово. */
export const STATUS_SHORT: Record<CoverageStatus, string> = {
  open: "вільна",
  starting: "почали",
  covered: "зайнята",
};

export const STATUS_CLASS: Record<CoverageStatus, string> = {
  open: "bg-success/15 text-success border-success/30",
  starting: "bg-warning/15 text-warning border-warning/30",
  covered: "text-muted-foreground",
};

export const STATUS_FILTERS: { value: CoverageStatus | "all"; label: string }[] = [
  { value: "open", label: "вільні" },
  { value: "starting", label: "почали" },
  { value: "covered", label: "зайняті" },
  { value: "all", label: "усе" },
];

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
];

export const storySortDir = (sort: StorySort): SortDir =>
  STORY_SORTS.find((s) => s.value === sort)?.dir ?? "desc";

export const NEWS_WINDOWS: { value: string; label: string }[] = [
  { value: "1", label: "доба" },
  { value: "3", label: "3 дні" },
  { value: "7", label: "тиждень" },
  { value: "14", label: "2 тижні" },
];

/** Понад півтори — набирає швидше, ніж у середньому за своє життя. */
export const isHot = (story: NewsStory): boolean => (story.rising ?? 0) >= 1.5;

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
