import type { CoverageStatus, NewsStory, StorySort } from "@/shared/api";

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

export const STORY_SORTS: { value: StorySort; label: string; hint: string }[] = [
  { value: "heat", label: "Помітне", hint: "незвично багато уваги для свого джерела, з поправкою на вік" },
  { value: "growth", label: "Розганяється", hint: "балів за годину між двома останніми обходами" },
  { value: "fresh", label: "Свіже", hint: "просто за часом появи" },
];

export const NEWS_WINDOWS: { value: string; label: string }[] = [
  { value: "1", label: "доба" },
  { value: "3", label: "3 дні" },
  { value: "7", label: "тиждень" },
  { value: "14", label: "2 тижні" },
];

/** Понад півтори — набирає швидше, ніж у середньому за своє життя. */
export const isHot = (story: NewsStory): boolean => (story.rising ?? 0) >= 1.5;
