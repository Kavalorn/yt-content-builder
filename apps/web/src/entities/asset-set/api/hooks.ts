import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk, type AssetProbeHit, type AssetSet, type AssetSetInput } from "@/shared/api";

/**
 * Набори бібліотеки. Кожна дія віддає повний список — кеш після неї правдивий
 * без перезапиту, як і в еталонів мініатюр.
 */
export function useAssetSets() {
  return useQuery({
    queryKey: qk.assetSets,
    queryFn: () => http.get<AssetSet[]>("/api/library"),
  });
}

function useSetsMutation<T>(fn: (input: T) => Promise<AssetSet[]>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (sets) => client.setQueryData(qk.assetSets, sets),
  });
}

const at = (id: string) => `/api/library/${encodeURIComponent(id)}`;

export const useCreateAssetSet = () =>
  useSetsMutation((input: Partial<AssetSetInput> & { name: string }) => http.post<AssetSet[]>("/api/library", input));

export const useUpdateAssetSet = () =>
  useSetsMutation(({ id, ...input }: AssetSetInput & { id: string }) => http.put<AssetSet[]>(at(id), input));

export const useDeleteAssetSet = () => useSetsMutation((id: string) => http.del<AssetSet[]>(at(id)));

export const useUploadAsset = () =>
  useSetsMutation(({ id, file }: { id: string; file: File }) => http.upload<AssetSet[]>(`${at(id)}/files`, file));

/** Картинка зі сторінки в браузері: забирає її сервер — браузеру чужий сайт її не віддасть. */
export const useAddAssetFromUrl = () =>
  useSetsMutation(({ id, url, name }: { id: string; url: string; name: string }) =>
    http.post<AssetSet[]>(`${at(id)}/files/url`, { url, name }),
  );

export const useDeleteAsset = () =>
  useSetsMutation(({ id, name }: { id: string; name: string }) =>
    http.del<AssetSet[]>(`${at(id)}/files/${encodeURIComponent(name)}`),
  );

/** Порожній список — назад до назв з імені файлу. */
export const useSetAssetAliases = () =>
  useSetsMutation(({ id, name, aliases }: { id: string; name: string; aliases: string[] }) =>
    http.put<AssetSet[]>(`${at(id)}/files/${encodeURIComponent(name)}`, { aliases }),
  );

/** Що знайшлося б у тексті — без кешу: відповідь про цей текст і лише зараз. */
export function useProbeAssets() {
  return useMutation({
    mutationFn: (text: string) => http.post<AssetProbeHit[]>("/api/library/probe", { text }),
  });
}
