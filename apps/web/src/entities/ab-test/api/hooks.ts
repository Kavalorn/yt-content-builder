import { useQuery } from "@tanstack/react-query";
import { http, qk, type AbTest } from "@/shared/api";

/**
 * A/B-тести всіх відео, найсвіжіші перші.
 *
 * Змінюються вони рідко — кнопкою в панелі задачі або раз на два тижні
 * фоном, — тож і питати їх часто нема чого.
 */
export const useAbTests = () =>
  useQuery({
    queryKey: qk.abTests,
    queryFn: () => http.get<AbTest[]>("/api/ab-tests"),
    staleTime: 60_000,
  });
