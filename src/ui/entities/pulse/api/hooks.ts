import { useQuery } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { Pulse } from "@/shared/api";

/**
 * Стан усього сервера — те, з чого живе шапка й заголовок вкладки.
 *
 * Опитування, а не потік подій: стрічка подій прив'язана до однієї задачі, а
 * питання тут наскрізне — «що робиться взагалі». Дві секунди — це компроміс
 * між лічильником, який не має відставати, і запитом, який обходить прогони
 * всіх живих задач.
 *
 * `refetchIntervalInBackground` — не дрібниця, а весь сенс заголовка вкладки:
 * типово React Query спиняє опитування, щойно вкладка йде у фон, тобто рівно
 * тоді, коли на заголовок і дивляться. Хром усе одно притискає таймери фонової
 * вкладки приблизно до хвилини — і саме тому в заголовку хвилини, а не секунди.
 */
export const usePulse = () =>
  useQuery({
    queryKey: qk.pulse,
    queryFn: () => http.get<Pulse>("/api/pulse"),
    refetchInterval: 2000,
    refetchIntervalInBackground: true,
    staleTime: 0,
  });
