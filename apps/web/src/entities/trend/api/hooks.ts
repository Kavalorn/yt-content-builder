import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";
import type {
  TrendBoard,
  TrendChannel,
  TrendDiscovery,
  TrendIdea,
  TrendSort,
  TrendSweepResult,
} from "@/shared/api";

/**
 * Дошка трендів.
 *
 * Фільтри їдуть на сервер, а не застосовуються тут, і це не педантизм: у базі
 * можуть лежати тисячі відео, а на екрані видно сотню. Клієнту нема чого
 * тримати решту в пам'яті лише заради того, щоб її відкинути.
 *
 * Дошка — обраного каналу: у кожного свій список конкурентів і своє приховане.
 * Канал іде в ключ кешу й у кожен запит (`owner`), тож перемкнувшись, сторінка
 * показує дошку іншого каналу, а не секунду чужу.
 */

/** Чия розвідка: обраний канал. `null` — каналів ще немає. */
const useOwner = () => useActiveChannel().active;

const ownerQuery = (owner: string | null) => (owner ? `owner=${encodeURIComponent(owner)}` : "");

export type TrendFilters = {
  days?: number;
  shorts?: "all" | "only" | "none";
  sort?: TrendSort;
  channelId?: string | null;
  minOutlier?: number;
  withHidden?: boolean;
  /** Розмір сторінки. Екрану, якому потрібні лише канали, відео ні до чого. */
  limit?: number;
  /** Скільки відео пропустити — тобто на якій ми сторінці. */
  offset?: number;
};

function toQuery(filters: TrendFilters): string {
  const params = new URLSearchParams();
  if (filters.days) params.set("days", String(filters.days));
  if (filters.shorts) params.set("shorts", filters.shorts);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.channelId) params.set("channel", filters.channelId);
  if (filters.minOutlier) params.set("minOutlier", String(filters.minOutlier));
  if (filters.withHidden) params.set("hidden", "1");
  // Нуль — теж число: ним просять канали без жодного відео.
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset) params.set("offset", String(filters.offset));
  return params.toString();
}

/**
 * Поки обхід іде, питаємо часто — заради поступу; далі рідко.
 *
 * Дошка змінюється тільки від обходу, а він трапляється раз на пів дня. Друга
 * причина рідкості — числа тут не про секунди: «набирає 2 тис. переглядів за
 * годину» не стає іншим від того, що ми перепитали через хвилину.
 */
export function useTrendBoard(filters: TrendFilters = {}) {
  const { active: owner, ready } = useActiveChannel();
  const query = [toQuery(filters), ownerQuery(owner)].filter(Boolean).join("&");

  return useQuery({
    queryKey: qk.trendBoard(owner, query),
    queryFn: () => http.get<TrendBoard>(`/api/trends${query ? `?${query}` : ""}`),
    // Поки не відомо, чия дошка, не питаємо зовсім: інакше на мить з'явилась би чужа.
    enabled: ready,
    refetchInterval: (q) => (q.state.data?.sweep.running ? 2000 : 60_000),
    staleTime: 10_000,
  });
}

/** Усе, що міняє зібране, б'є по одному префіксу — інакше дошка лишалась би вчорашньою. */
const useInvalidate = () => {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: ["trends"] });
};

/**
 * Обійти канали просто зараз.
 *
 * Відповідь приходить після обходу — це десятки секунд, — тому вся сторінка
 * живе з `sweep.running` у дошці, а не з цього стану очікування: перезавантажена
 * вкладка має показувати той самий поступ.
 */
export function useSweepTrends() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: () => http.post<TrendSweepResult>("/api/trends/sweep", { owner }),
    onSuccess: invalidate,
    onError: invalidate,
  });
}

/**
 * Знайти канали ніші словами.
 *
 * Мутація, а не запит, і це не формальність: пошук може коштувати квоти, тож
 * він має відбуватись від натискання, а не від набраного в полі тексту. Кеш
 * тут теж зайвий — двічі те саме не шукають.
 */
export function useDiscoverChannels() {
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ query, paid }: { query: string; paid?: boolean }) =>
      http.post<TrendDiscovery>("/api/trends/discover", { query, paid, owner }),
  });
}

/** Додати канал за посиланням або @ручкою. Коштує одиницю квоти. */
export function useFollowChannel() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (query: string) =>
      http.post<{ channel: TrendChannel; added: boolean }>("/api/trends/channels", { query, owner }),
    onSuccess: invalidate,
  });
}

export function useUnfollowChannel() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (id: string) =>
      http.del<{ ok: true }>(`/api/trends/channels/${id}${owner ? `?${ownerQuery(owner)}` : ""}`),
    onSuccess: invalidate,
  });
}

export function useToggleChannel() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      http.patch<{ ok: true }>(`/api/trends/channels/${id}`, { enabled, owner }),
    onSuccess: invalidate,
  });
}

/** Прибрати ідею з дошки або повернути назад — лише на дошці цього каналу. */
export function useHideVideo() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) =>
      http.patch<{ ok: true }>(`/api/trends/videos/${id}`, { hidden, owner }),
    onSuccess: invalidate,
  });
}

/**
 * Узяти список конкурентів в іншого нашого каналу — для сусіда в тій самій
 * ніші. Приховане в кожного лишається своє.
 */
export function useCopyTrends() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (from: string) => http.post<{ added: number }>("/api/trends/copy", { from, owner }),
    onSuccess: invalidate,
  });
}

/**
 * Підказки з рядка пошуку YouTube. Квоти не коштують нічого, тож можна вільно.
 *
 * Кеш довгий навмисно: це про звички пошуку, а не про сьогоднішні новини.
 */
export function useSearchSuggest(query: string) {
  const trimmed = query.trim();
  // Мова підказок — мова каналу: люди шукають словами тієї мови, якою він говорить.
  const owner = useOwner();

  return useQuery({
    queryKey: [...qk.trendSuggest(trimmed), owner ?? "—"],
    queryFn: () =>
      http.get<string[]>(
        `/api/trends/suggest?q=${encodeURIComponent(trimmed)}${owner ? `&${ownerQuery(owner)}` : ""}`,
      ),
    enabled: trimmed.length > 1,
    staleTime: 6 * 3_600_000,
  });
}

/** Необов'язковий крок: попросити модель назвати теми. Один виклик на натискання. */
export function useTrendIdeas() {
  const owner = useOwner();
  return useMutation({
    mutationFn: (input: { count?: number; days?: number }) =>
      http.post<TrendIdea[]>("/api/trends/ideas", { ...input, owner }),
  });
}
