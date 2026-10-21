import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";
import type {
  NewsBoard,
  NewsSource,
  NewsSweepResult,
  ProviderId,
  StoryDigest,
  StoryTrailDetail,
  SummaryModel,
} from "@/shared/api";
import type { SortDir, StorySort } from "@/shared/api";
import type { FitFilter } from "../model/view";

/**
 * Стрічка джерел.
 *
 * Опитується частіше за дошку трендів, і причина не в нетерплячості: новина
 * живе годинами, а не тижнями, і саме перші години вирішують, чи лишиться від
 * випередження щось корисне. Обхід джерел при цьому нічого не коштує — це не
 * Data API.
 *
 * Стрічка — обраного каналу: свої джерела, своє приховане. Канал — у ключі
 * кешу й у кожному запиті.
 */

const useOwner = () => useActiveChannel().active;

export type NewsFilters = {
  /** Нуль — увесь час: усе, що ще лежить у базі. */
  days?: number;
  sourceId?: string | null;
  /** Підрядок у назві статті. */
  q?: string;
  /** Порядок одним ключем; без нього — помітне. */
  sort?: StorySort;
  /** Без напряму — природний для ключа. */
  dir?: SortDir;
  /** Оцінка під канал: від числа й вище або лише ще не оцінені. */
  fit?: FitFilter | null;
  withHidden?: boolean;
  /** Лише принесене останнім обходом. */
  onlyNew?: boolean;
  limit?: number;
  /** Скільки новин пропустити — тобто на якій ми сторінці. */
  offset?: number;
};

/** Рядок запиту стрічки — він же й те, чим одна її сторінка відрізняється від іншої. */
export function newsQuery(filters: NewsFilters): string {
  const params = new URLSearchParams();
  // Нуль — теж вікно: увесь час.
  if (filters.days !== undefined) params.set("days", String(filters.days));
  if (filters.sourceId) params.set("source", filters.sourceId);
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.sort && filters.dir) params.set("dir", filters.dir);
  if (filters.fit !== undefined && filters.fit !== null) params.set("fit", String(filters.fit));
  if (filters.withHidden) params.set("hidden", "1");
  if (filters.onlyNew) params.set("new", "1");
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset) params.set("offset", String(filters.offset));
  return params.toString();
}

/**
 * Обхід вручну — один довгий запит, що відповідає лише в кінці. Поступ, поки
 * він висить, видно тільки зі стрічки, тож стрічка тим часом перепитується
 * щосекунди: інакше вона дізналась би про обхід за дві хвилини, коли його вже
 * немає.
 */
const SWEEP = ["news", "sweep"] as const;

export function useNewsBoard(filters: NewsFilters = {}) {
  const { active: owner, ready } = useActiveChannel();
  const sweeping = useIsMutating({ mutationKey: SWEEP }) > 0;
  const query = [newsQuery(filters), owner ? `owner=${encodeURIComponent(owner)}` : ""]
    .filter(Boolean)
    .join("&");

  return useQuery({
    queryKey: qk.newsBoard(owner, query),
    queryFn: () => http.get<NewsBoard>(`/api/news${query ? `?${query}` : ""}`),
    enabled: ready,
    // Нова сторінка чи порядок тримають попередній список, поки їде відповідь, —
    // але лише свого каналу: чужа стрічка не має з'явитись навіть на мить.
    placeholderData: (previous, last) =>
      last?.queryKey[2] === (owner ?? "—") ? previous : undefined,
    refetchInterval: (q) => (sweeping ? 1000 : q.state.data?.sweep.running ? 2000 : 120_000),
    staleTime: 30_000,
  });
}

/** Хід однієї історії густіше, ніж у стрічці, — для великого графіка. Поки він відкритий, перепитується. */
export function useStoryTrail(id: string) {
  return useQuery({
    queryKey: qk.newsTrail(id),
    queryFn: () => http.get<StoryTrailDetail>(`/api/news/stories/${encodeURIComponent(id)}/trail`),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}

const useInvalidate = () => {
  const client = useQueryClient();
  // Обхід джерел міняє й покриття тем на дошці трендів, а дзвіночок і
  // прибране — те, що лежить у підписках: б'ємо по всіх.
  return () => {
    void client.invalidateQueries({ queryKey: ["news"] });
    void client.invalidateQueries({ queryKey: ["trends"] });
    void client.invalidateQueries({ queryKey: qk.inbox });
  };
};

export function useSweepNews() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationKey: SWEEP,
    mutationFn: () => http.post<NewsSweepResult>("/api/news/sweep", { owner }),
    onSuccess: invalidate,
    onError: invalidate,
  });
}

/** Додати стрічку RSS або Atom. Перевіряється одразу, при додаванні. */
export function useAddFeed() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (url: string) => http.post<NewsSource>("/api/news/sources", { url, owner }),
    onSuccess: invalidate,
  });
}

export function useDropSource() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (id: string) =>
      http.del<{ ok: true }>(
        `/api/news/sources/${encodeURIComponent(id)}${owner ? `?owner=${encodeURIComponent(owner)}` : ""}`,
      ),
    onSuccess: invalidate,
  });
}

export function useToggleSource() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      http.patch<{ ok: true }>(`/api/news/sources/${encodeURIComponent(id)}`, { enabled, owner }),
    onSuccess: invalidate,
  });
}

/** Дзвіночок джерела: нове з нього — у підписки. */
export function useNotifySource() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, notify }: { id: string; notify: boolean }) =>
      http.patch<{ ok: true }>(`/api/news/sources/${encodeURIComponent(id)}`, { notify, owner }),
    onSuccess: invalidate,
  });
}

export function useHideStory() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) =>
      http.patch<{ ok: true }>(`/api/news/stories/${encodeURIComponent(id)}`, { hidden, owner }),
    onSuccess: invalidate,
  });
}

/**
 * Джерела за замовчуванням — Hacker News, Techmeme, Lobsters і GitHub.
 *
 * Новий канал їх сам не отримує: це технічні стрічки, а ніша в нього може бути
 * будь-яка. Кнопкою — коли це справді його ніша.
 */
export function useDefaultSources() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: () => http.post<{ added: number }>("/api/news/defaults", { owner }),
    onSuccess: invalidate,
  });
}

/** Узяти список джерел в іншого нашого каналу. */
export function useCopyNews() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (from: string) => http.post<{ added: number }>("/api/news/copy", { from, owner }),
    onSuccess: invalidate,
  });
}

/**
 * Короткий зміст новини й оцінка під канал `owner`.
 *
 * Запит висить, поки все складається: сторінка статті й виклик моделі — це
 * секунди, а на зайнятій безкоштовній моделі й хвилини. Готове лягає в базу
 * й приїжджає разом зі стрічкою, тож після нього стрічку перепитують.
 */
export const summarizeStory = (id: string, opts: { owner: string | null; force?: boolean }) =>
  http.post<StoryDigest>(`/api/news/stories/${encodeURIComponent(id)}/summary`, {
    force: opts.force,
    owner: opts.owner,
  });

/** Зміст однієї новини під обраний канал — кнопкою в її рядку. */
export function useSummarizeStory() {
  const client = useQueryClient();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, force }: { id: string; force?: boolean }) => summarizeStory(id, { owner, force }),
    // І після відмови: сервер зберіг помилку, стрічка має її знати. Підписки теж показують зміст.
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["news"] });
      void client.invalidateQueries({ queryKey: qk.inbox });
    },
  });
}

/** Модель, якою складається короткий зміст, — одна на всі канали. */
export const useSummaryModel = () =>
  useQuery({
    queryKey: qk.summaryModel,
    queryFn: () => http.get<SummaryModel>("/api/news/summary-model"),
    staleTime: 60_000,
  });

/**
 * Вибрати модель короткого змісту.
 *
 * Платна їде лише з `confirmPaid`: питання ставить панель, але застава стоїть
 * на сервері.
 */
export function useSaveSummaryModel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { provider: ProviderId; model: string; confirmPaid?: boolean }) =>
      http.patch<SummaryModel>("/api/news/summary-model", input),
    onSuccess: (next) => client.setQueryData(qk.summaryModel, next),
  });
}
