import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { PresetInput, ProfilePreset, ProfilesPayload } from "@/shared/api";

/**
 * Набори моделей: заведення, правка, прибирання.
 *
 * Окремого списку наборів ніхто не читає: набори їдуть у тій самій відповіді,
 * що й вибір моделей, — у картці задачі, у формі створення й у типовому виборі.
 * Тому після правки новий список кладеться прямо в ці відповіді, а не
 * чекає перепиту: інакше щойно заведений набір на мить зникав би з панелі, у
 * якій його завели.
 */

const refresh = (client: QueryClient) => (list: ProfilePreset[]) => {
  const put = (prev: ProfilesPayload | undefined) => (prev ? { ...prev, presets: list } : prev);
  client.setQueryData<ProfilesPayload>(qk.defaults, put);
  // Панелі задач: `["job", id, "profiles"]` — лише вони, не вся картка.
  client.setQueriesData<ProfilesPayload>(
    { predicate: (q) => q.queryKey[0] === "job" && q.queryKey[2] === "profiles" },
    put,
  );
};

export type PresetSave = Partial<PresetInput> & { id?: string };

/** Завести новий набір (без `id`) або поправити наявний. */
export function useSavePreset() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: PresetSave) =>
      id
        ? http.patch<ProfilePreset[]>(`/api/presets/${encodeURIComponent(id)}`, input)
        : http.post<ProfilePreset[]>("/api/presets", input),
    onSuccess: refresh(client),
  });
}

export function useDeletePreset() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.del<ProfilePreset[]>(`/api/presets/${encodeURIComponent(id)}`),
    onSuccess: refresh(client),
  });
}
