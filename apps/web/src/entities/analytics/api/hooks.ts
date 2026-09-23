import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { AnalyticsBoard, AnalyticsSweepResult } from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";

/**
 * Числа каналу — обраного.
 *
 * Читання й оновлення тут навмисно різні дії. `GET` не ходить у мережу взагалі —
 * це підрахунок над тим, що вже зібрано, і коштує він нуль; `POST` витрачає
 * квоту YouTube. Тому сторінка не оновлює числа сама, відкриваючись: за неї це
 * робить сторож за розкладом або людина кнопкою.
 *
 * Перепитуємо рідко — і не з економії. Перегляди YouTube рахує із затримкою в
 * години, а крива будується по днях: число, перепитане через хвилину, буде те
 * саме.
 *
 * Канал іде в ключ і в запит явно: перемкнувшись, сторінка не повинна й на мить
 * показати числа попереднього каналу під назвою нового.
 */
export function useAnalytics() {
  const { active, ready } = useActiveChannel();
  return useQuery({
    queryKey: qk.analyticsOf(active),
    queryFn: () =>
      http.get<AnalyticsBoard>(
        active ? `/api/analytics?channel=${encodeURIComponent(active)}` : "/api/analytics",
      ),
    enabled: ready,
    refetchInterval: (q) => (q.state.data?.sweep.running ? 2000 : 120_000),
  });
}

/** Зняти числа каналу просто зараз. Три одиниці квоти — і свіжий рядок у сьогоднішньому дні. */
export function useChannelSweep() {
  const cache = useQueryClient();

  return useMutation({
    mutationFn: (channel: string | null) =>
      http.post<AnalyticsSweepResult>("/api/analytics/sweep", { channel }),
    onSettled: () => cache.invalidateQueries({ queryKey: qk.analytics }),
  });
}
