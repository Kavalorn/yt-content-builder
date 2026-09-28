import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";
import type { InterestBoard, InterestLookup, InterestRefreshResult, InterestTopic } from "@/shared/api";

/**
 * Інтерес до тем обраного каналу.
 *
 * Питається рідко: ряди джерел міняються раз на добу, і перепитувати частіше
 * означало б дивитись на те саме число. Поки фон дочитує, — частіше, щоб
 * графік ожив, щойно дочитав.
 */

const useOwner = () => useActiveChannel().active;

export function useInterestBoard(weeks: number) {
  const { active: owner, ready } = useActiveChannel();
  const query = new URLSearchParams({ weeks: String(weeks), ...(owner ? { owner } : {}) });

  return useQuery({
    queryKey: qk.interestBoard(owner, weeks),
    queryFn: () => http.get<InterestBoard>(`/api/interest?${query}`),
    enabled: ready,
    // Інший період тримає попередній графік, поки їде новий, — але лише свого каналу.
    placeholderData: (previous, last) => (last?.queryKey[2] === (owner ?? "—") ? previous : undefined),
    refetchInterval: (q) => (q.state.data?.refreshing ? 3000 : 5 * 60_000),
    staleTime: 30_000,
  });
}

/**
 * Теми й позначки на дошці відео тримаються разом: нова тема мусить одразу
 * з'явитись і на картках, про які вона.
 */
const useInvalidate = () => {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: ["interest"] });
    void client.invalidateQueries({ queryKey: ["trends"] });
  };
};

/** Статті й пакети за словами — від кнопки, а не від кожної літери в полі. */
export function useInterestLookup() {
  return useMutation({
    mutationFn: (query: string) => http.get<InterestLookup>(`/api/interest/lookup?q=${encodeURIComponent(query)}`),
  });
}

/** Нова тема — з історією: відповідь приходить, коли два роки вже прочитані. */
export function useAddTopic() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (topic: { title: string; wiki: string | null }) =>
      http.post<InterestTopic>("/api/interest/topics", { ...topic, owner }),
    onSuccess: invalidate,
  });
}

export function useRemoveTopic() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (id: number) =>
      http.del<{ ok: true }>(`/api/interest/topics/${id}${owner ? `?owner=${encodeURIComponent(owner)}` : ""}`),
    onSuccess: invalidate,
  });
}

/** Перечитати хвости рядів просто зараз, не чекаючи фону. */
export function useRefreshInterest() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: () => http.post<InterestRefreshResult>("/api/interest/refresh", { owner }),
    onSuccess: invalidate,
    onError: invalidate,
  });
}
