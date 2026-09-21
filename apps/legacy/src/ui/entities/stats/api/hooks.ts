import { useQuery } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { Estimate, MusicMode } from "@/shared/api";

/**
 * Скільки триватиме прогін — за власними минулими.
 *
 * Питається до появи задачі, тож довжина й режим музики йдуть параметрами:
 * саме вони визначають відповідь. Кеш тримається довго — вибірка змінюється
 * не частіше, ніж раз на прогін, тобто раз на кілька годин.
 */
export const useEstimate = (targetSec: number, musicMode: MusicMode) =>
  useQuery({
    queryKey: qk.stats(targetSec, musicMode),
    queryFn: () =>
      http.get<Estimate>(`/api/stats?targetSec=${targetSec}&musicMode=${musicMode}`),
    staleTime: 5 * 60_000,
  });
