import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { AnalyticsBoard, AnalyticsSweepResult } from "@/shared/api";

/**
 * Числа каналу.
 *
 * Читання й оновлення тут навмисно різні дії. `GET` не ходить у мережу взагалі —
 * це підрахунок над тим, що вже зібрано, і коштує він нуль; `POST` витрачає
 * квоту YouTube. Тому сторінка не оновлює числа сама, відкриваючись: за неї це
 * робить сторож за розкладом або людина кнопкою.
 *
 * Перепитуємо рідко — і не з економії. Перегляди YouTube рахує із затримкою в
 * години, а крива будується по днях: число, перепитане через хвилину, буде те
 * саме.
 */
export function useAnalytics() {
  return useQuery({
    queryKey: qk.analytics,
    queryFn: () => http.get<AnalyticsBoard>("/api/analytics"),
    refetchInterval: (q) => (q.state.data?.sweep.running ? 2000 : 120_000),
  });
}

/** Зняти числа просто зараз. Три одиниці квоти — і свіжий рядок у сьогоднішньому дні. */
export function useChannelSweep() {
  const cache = useQueryClient();

  return useMutation({
    mutationFn: () => http.post<AnalyticsSweepResult>("/api/analytics/sweep"),
    onSettled: () => cache.invalidateQueries({ queryKey: qk.analytics }),
  });
}
