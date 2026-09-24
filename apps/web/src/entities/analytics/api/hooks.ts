import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type {
  AnalyticsBoard,
  AnalyticsPeriod,
  AnalyticsSweepResult,
  AnalyticsVideoDetail,
} from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";

/**
 * Числа каналу — обраного, за обраний проміжок.
 *
 * Читання й оновлення тут навмисно різні дії. `GET` не ходить у мережу взагалі
 * — це підрахунок над тим, що вже зібрано, і коштує він нуль; `POST` знімає
 * лічильники (квота YouTube) і запускає завантаження аналітики. Тому сторінка
 * не оновлює числа сама, відкриваючись: за неї це робить розклад або людина
 * кнопкою.
 *
 * Поки аналітика завантажується, перепитуємо часто — сторінка показує, що
 * саме зараз іде, і числа з'являються в міру того, як лягають. Решту часу —
 * рідко: Google рахує аналітику раз на добу.
 *
 * Зміна проміжку тримає попередні числа, поки їдуть нові: графік не блимає
 * порожнечею, а просто на мить тьмяніє.
 */
export function useAnalytics(period: AnalyticsPeriod) {
  const { active, ready } = useActiveChannel();
  return useQuery({
    queryKey: qk.analyticsOf(active, period),
    queryFn: () => {
      const params = new URLSearchParams({ period });
      if (active) params.set("channel", active);
      return http.get<AnalyticsBoard>(`/api/analytics?${params}`);
    },
    enabled: ready,
    placeholderData: keepPreviousData,
    refetchInterval: (q) =>
      q.state.data?.sweep.running || q.state.data?.deep.running ? 2000 : 120_000,
  });
}

/** Одне відео: старт, утримання, джерела, дні від виходу. */
export function useVideoAnalytics(id: string) {
  return useQuery({
    queryKey: qk.analyticsVideo(id),
    queryFn: () => http.get<AnalyticsVideoDetail>(`/api/analytics/videos/${encodeURIComponent(id)}`),
    refetchInterval: (q) => (q.state.data?.deep.running ? 2000 : 120_000),
  });
}

/** Зняти лічильники й почати забирати аналітику — просто зараз. */
export function useChannelSweep() {
  const cache = useQueryClient();

  return useMutation({
    mutationFn: (channel: string | null) =>
      http.post<AnalyticsSweepResult>("/api/analytics/sweep", { channel }),
    onSettled: () => cache.invalidateQueries({ queryKey: qk.analytics }),
  });
}
