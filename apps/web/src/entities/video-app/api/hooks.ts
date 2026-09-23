import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { VideoAppsPayload } from "@/shared/api";

/**
 * Відео-аппи: Remotion-проєкти, у яких канали роблять свої відео.
 *
 * Стан тут міняється без людини рівно в одному випадку — поки ставляться
 * залежності нової аппи: хвилини `npm install` у фоні. Тоді список опитується,
 * щоб «ставлю залежності…» саме змінилось на «готова»; решту часу він
 * спокійний.
 */

export const useVideoApps = () =>
  useQuery({
    queryKey: qk.apps,
    queryFn: () => http.get<VideoAppsPayload>("/api/apps"),
    staleTime: 30_000,
    refetchInterval: (query) =>
      query.state.data?.apps.some((a) => a.install.running) ? 3000 : false,
  });

/**
 * Завести порожню аппу — і, з каналом, одразу віддати її йому.
 *
 * Канал після цього має аппу — перепитуємо й канали.
 */
export function useCreateApp() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; channel: string | null; skills: boolean }) =>
      http.post<VideoAppsPayload & { created: string }>("/api/apps", input),
    onSuccess: (payload) => {
      client.setQueryData(qk.apps, { apps: payload.apps, dir: payload.dir });
      void client.invalidateQueries({ queryKey: qk.youtube, exact: true });
    },
  });
}

/** Поставити залежності ще раз — після збою чи руками стертого node_modules. */
export function useInstallApp() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (path: string) => http.post<VideoAppsPayload>("/api/apps/install", { path }),
    onSuccess: (payload) => client.setQueryData(qk.apps, payload),
  });
}

export type Constitution = { path: string; text: string };

/** Конституція аппи — `CLAUDE.md`. Читається лише тоді, коли її відкрили. */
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

