import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk, type UsagePanel } from "@/shared/api";

/**
 * Приладова панель: баланс OpenRouter і ліміти підписки Claude.
 *
 * Опитування раз на хвилину нічого не коштує: ліміти Claude сервер тримає з
 * останнього виклику моделі, а баланс OpenRouter — у хвилинному кеші.
 */
export function useUsagePanel() {
  return useQuery({
    queryKey: qk.usage,
    queryFn: () => http.get<UsagePanel>("/api/usage"),
    refetchInterval: 60_000,
  });
}

/** Короткий виклик Haiku — кілька токенів підписки, тож лише кнопкою. */
export function useRefreshClaudeUsage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.post<UsagePanel>("/api/usage/claude/refresh"),
    onSuccess: (panel) => client.setQueryData(qk.usage, panel),
  });
}

/** `null` — прибрати дату. */
export function useSetSubscriptionEnds() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (ends: string | null) => http.put<UsagePanel>("/api/usage/claude/subscription", { ends }),
    onSuccess: (panel) => client.setQueryData(qk.usage, panel),
  });
}
