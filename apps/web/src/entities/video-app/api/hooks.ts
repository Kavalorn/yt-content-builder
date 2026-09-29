import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { VideoAppsPayload } from "@/shared/api";

/**
 * Теки каналів у відео-аппі: у кожного каналу своя, залежності — спільні.
 *
 * Стан тут міняється без людини рівно в одному випадку — поки ставляться
 * залежності відео-аппи: хвилини `npm install` у фоні. Тоді список опитується,
 * щоб «ставлю залежності…» саме змінилось на «готова»; решту часу він
 * спокійний.
 */

export const useVideoApps = () =>
  useQuery({
    queryKey: qk.apps,
    queryFn: () => http.get<VideoAppsPayload>("/api/apps"),
    staleTime: 30_000,
    refetchInterval: (query) => (query.state.data?.install.running ? 3000 : false),
  });

/**
 * Завести каналу його теку — якщо не завелась, коли його підключали.
 *
 * Канал після цього має теку — перепитуємо й канали.
 */
export function useEnsureChannelApp() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (channel: string) => http.post<VideoAppsPayload & { created: string }>("/api/apps", { channel }),
    onSuccess: ({ created: _, ...payload }) => {
      client.setQueryData(qk.apps, payload);
      void client.invalidateQueries({ queryKey: qk.youtube, exact: true });
    },
  });
}

/** Поставити залежності ще раз — після збою чи руками стертого node_modules. */
export function useInstallApps() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.post<VideoAppsPayload>("/api/apps/install"),
    onSuccess: (payload) => client.setQueryData(qk.apps, payload),
  });
}

export type Constitution = { path: string; text: string };

/** Конституція теки каналу — `CLAUDE.md`. Читається лише тоді, коли її відкрили. */
export const useConstitution = (path: string | null) =>
  useQuery({
    queryKey: qk.constitution(path ?? ""),
    queryFn: () =>
      http.get<Constitution>(`/api/apps/constitution?path=${encodeURIComponent(path!)}`),
    enabled: path !== null,
    staleTime: 0,
  });

export function useSaveConstitution() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Constitution) => http.put<Constitution>("/api/apps/constitution", input),
    onSuccess: (saved) => client.setQueryData(qk.constitution(saved.path), saved),
  });
}
