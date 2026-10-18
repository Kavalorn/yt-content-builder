import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { TelegramState } from "@/shared/api";

/**
 * Telegram-бот: стан і дії над ним. Поки чинне посилання для прив'язки,
 * стан перепитується щокілька секунд — щоб «прив'язано» з'явилось, щойно в
 * Telegram натиснули Start.
 */
export function useTelegram() {
  return useQuery({
    queryKey: qk.telegram,
    queryFn: () => http.get<TelegramState>("/api/telegram"),
    refetchInterval: (q) => (q.state.data?.link ? 3000 : 60_000),
  });
}

function useAction<I>(run: (input: I) => Promise<TelegramState>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (next) => client.setQueryData(qk.telegram, next),
  });
}

export const useSaveTelegramToken = () =>
  useAction((token: string) => http.put<TelegramState>("/api/telegram/token", { token }));

export const useRemoveTelegramToken = () => useAction<void>(() => http.del<TelegramState>("/api/telegram/token"));

export const useTelegramLink = () => useAction<void>(() => http.post<TelegramState>("/api/telegram/link"));

export const useUnlinkTelegram = () => useAction<void>(() => http.del<TelegramState>("/api/telegram/chat"));

export function useTelegramTest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.post<{ ok: true }>("/api/telegram/test"),
    onSettled: () => void client.invalidateQueries({ queryKey: qk.telegram }),
  });
}
