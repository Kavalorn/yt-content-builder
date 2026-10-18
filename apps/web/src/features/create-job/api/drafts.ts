import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { DraftDetail, DraftRow } from "@/shared/api";
import type { Draft } from "../model/draft-store";

/**
 * Чернетки живуть на сервері, а не у вкладці.
 *
 * Спокуса покласти їх у localStorage велика — і хибна. Чернетка існує рівно
 * для того, щоб пережити те, чого не переживає вкладка: закритий браузер,
 * інший комп'ютер, почищений кеш. Сховище, яке зникає разом із тим, від чого
 * рятує, рятує лише від перезавантаження сторінки — а це найдешевша з бід.
 */

/** Тіло, яке їде на сервер: сама форма, без службового `savedId` і пам'яті форми. */
const bodyOf = ({ savedId: _, preset: __, ...form }: Draft) => form;

export const draftApi = {
  list: () => http.get<DraftRow[]>("/api/drafts"),
  read: (id: string) => http.get<DraftDetail>(`/api/drafts/${id}`),
  save: (draft: Draft) =>
    http.post<DraftRow>("/api/drafts", { id: draft.savedId, body: bodyOf(draft) }),
  remove: (id: string) => http.del<{ ok: true }>(`/api/drafts/${id}`),
};

export const useDrafts = () => useQuery({ queryKey: qk.drafts, queryFn: draftApi.list });

export function useSaveDraft() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: draftApi.save,
    onSuccess: () => client.invalidateQueries({ queryKey: qk.drafts }),
  });
}

/** Читання окремої чернетки — дія, а не підписка: її роблять по кліку. */
export const useReadDraft = () => useMutation({ mutationFn: draftApi.read });

export function useDeleteDraft() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: draftApi.remove,
    onSuccess: () => client.invalidateQueries({ queryKey: qk.drafts }),
  });
}
