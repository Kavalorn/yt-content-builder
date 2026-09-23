import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";
import type {
  CoverageStatus,
  NewsBoard,
  NewsSource,
  NewsSweepResult,
  StorySort,
} from "@/shared/api";

/**
 * Стрічка джерел.
 *
 * Опитується частіше за дошку трендів, і причина не в нетерплячості: новина
 * живе годинами, а не тижнями, і саме перші години вирішують, чи лишиться від
 * випередження щось корисне. Обхід джерел при цьому нічого не коштує — це не
 * Data API.
 *
 * Стрічка — обраного каналу: свої джерела, своє приховане, а «чи вже зняли»
 * звіряється з його конкурентами. Канал — у ключі кешу й у кожному запиті.
 */

const useOwner = () => useActiveChannel().active;

export type NewsFilters = {
  days?: number;
  status?: CoverageStatus | "all";
  sourceId?: string | null;
  sort?: StorySort;
  withHidden?: boolean;
  limit?: number;
};

function toQuery(filters: NewsFilters): string {
  const params = new URLSearchParams();
  if (filters.days) params.set("days", String(filters.days));
  if (filters.status) params.set("status", filters.status);
  if (filters.sourceId) params.set("source", filters.sourceId);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.withHidden) params.set("hidden", "1");
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  return params.toString();
}

export function useNewsBoard(filters: NewsFilters = {}) {
  const { active: owner, ready } = useActiveChannel();
  const query = [toQuery(filters), owner ? `owner=${encodeURIComponent(owner)}` : ""]
    .filter(Boolean)
    .join("&");

  return useQuery({
    queryKey: qk.newsBoard(owner, query),
    queryFn: () => http.get<NewsBoard>(`/api/news${query ? `?${query}` : ""}`),
    enabled: ready,
    refetchInterval: (q) => (q.state.data?.sweep.running ? 2000 : 120_000),
    staleTime: 30_000,
  });
}

const useInvalidate = () => {
  const client = useQueryClient();
  // Обхід джерел міняє й покриття тем на дошці трендів — б'ємо по обох.
  return () => {
    void client.invalidateQueries({ queryKey: ["news"] });
    void client.invalidateQueries({ queryKey: ["trends"] });
  };
};

export function useSweepNews() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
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
