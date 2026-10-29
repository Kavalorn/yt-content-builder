import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  http,
  qk,
  type AssetProbeHit,
  type AssetSet,
  type AssetSetInput,
  type LogoHunt,
  type LogoHuntPicks,
  type MemeHunt,
} from "@/shared/api";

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

/** Свій файл на місце наявного — файлом чи картинкою зі сторінки; назви лишаються. */
export const useReplaceAsset = () =>
  useSetsMutation((input: { id: string; name: string } & ({ file: File } | { url: string; hint: string })) => {
    const base = `${at(input.id)}/files/${encodeURIComponent(input.name)}/replace`;
    return "file" in input
      ? http.upload<AssetSet[]>(base, input.file)
      : http.post<AssetSet[]>(`${base}/url`, { url: input.url, name: input.hint });
  });

export const useDeleteAsset = () =>
  useSetsMutation(({ id, name }: { id: string; name: string }) =>
    http.del<AssetSet[]>(`${at(id)}/files/${encodeURIComponent(name)}`),
  );

/** Порожній список — назад до назв з імені файлу. */
export const useSetAssetAliases = () =>
  useSetsMutation(({ id, name, aliases }: { id: string; name: string; aliases: string[] }) =>
    http.put<AssetSet[]>(`${at(id)}/files/${encodeURIComponent(name)}`, { aliases }),
  );

/** Теги файлу — для пошуку на сторінці; порожній список — без тегів. */
export const useSetAssetTags = () =>
  useSetsMutation(({ id, name, tags }: { id: string; name: string; tags: string[] }) =>
    http.put<AssetSet[]>(`${at(id)}/files/${encodeURIComponent(name)}/tags`, { tags }),
  );

/** Категорії файлу («brainrot», «класика») — для пошуку на сторінці. */
export const useSetAssetCategories = () =>
  useSetsMutation(({ id, name, categories }: { id: string; name: string; categories: string[] }) =>
    http.put<AssetSet[]>(`${at(id)}/files/${encodeURIComponent(name)}/categories`, { categories }),
  );

/**
 * Пошуки інших знаків — сторінки бібліотеки (`jobId: null`) або кроку задачі.
 * Поки Claude шукає, список опитується: подій про пошук сервер не шле.
 */
export function useLogoHunts(jobId: string | null) {
  return useQuery({
    queryKey: qk.logoHunts(jobId),
    queryFn: () => http.get<LogoHunt[]>(`/api/library/logo-hunts${jobId ? `?job=${encodeURIComponent(jobId)}` : ""}`),
    refetchInterval: (q) => (q.state.data?.some((h) => h.status === "running") ? 2000 : false),
  });
}

/** Почати пошук і застосувати вибір — задачі через її крок: заміна правиться ще й у звіті кроку. */
const huntsAt = (jobId: string | null) =>
  jobId ? `/api/jobs/${encodeURIComponent(jobId)}/logos/hunts` : "/api/library/logo-hunts";

function useHuntsMutation<T>(jobId: string | null, fn: (input: T) => Promise<LogoHunt[]>, touchesLibrary = false) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (hunts) => {
      client.setQueryData(qk.logoHunts(jobId), hunts);
      if (touchesLibrary) void client.invalidateQueries({ queryKey: qk.assetSets });
    },
  });
}

/** Задачі — назви брендів зі звіту кроку, бібліотеці — файли наборів. */
export type HuntStart = { brands: string[]; note: string } | { files: { set: string; name: string }[]; note: string };

export const useStartLogoHunt = (jobId: string | null) =>
  useHuntsMutation(jobId, (input: HuntStart) => http.post<LogoHunt[]>(huntsAt(jobId), input));

/** `again` — бренди без вибору одразу шукати ще раз. */
export const useApplyLogoHunt = (jobId: string | null) =>
  useHuntsMutation(
    jobId,
    ({ id, ...body }: { id: string; picks: LogoHuntPicks; again: boolean; note: string }) =>
      http.post<LogoHunt[]>(`${huntsAt(jobId)}/${encodeURIComponent(id)}/apply`, body),
    true,
  );

export const useDismissLogoHunt = (jobId: string | null) =>
  useHuntsMutation(jobId, (id: string) => http.del<LogoHunt[]>(`/api/library/logo-hunts/${encodeURIComponent(id)}`));

/**
 * Пошуки мемів набору. Поки Claude шукає, список опитується. Пошук, що
 * скінчився пізніше, ніж набори прочитано, означає нові файли в наборі —
 * набори перечитуються; так і тоді, коли пошук закінчився на іншій вкладці.
 */
export function useMemeHunts(set: string) {
  const client = useQueryClient();
  return useQuery({
    queryKey: qk.memeHunts(set),
    queryFn: async () => {
      const hunts = await http.get<MemeHunt[]>(`${at(set)}/meme-hunts`);
      const read = client.getQueryState(qk.assetSets)?.dataUpdatedAt ?? 0;
      if (hunts.some((h) => h.added.length > 0 && (h.finishedAt ?? 0) > read)) {
        void client.invalidateQueries({ queryKey: qk.assetSets });
      }
      return hunts;
    },
    refetchInterval: (q) => (q.state.data?.some((h) => h.status === "running") ? 2000 : false),
  });
}

function useMemeHuntsMutation<T>(set: string, fn: (input: T) => Promise<MemeHunt[]>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (hunts) => client.setQueryData(qk.memeHunts(set), hunts),
  });
}

export const useStartMemeHunt = (set: string) =>
  useMemeHuntsMutation(set, (prompt: string) => http.post<MemeHunt[]>(`${at(set)}/meme-hunts`, { prompt }));

/** Закрити підсумок чи зупинити пошук; уже додане лишається в наборі. */
export const useDismissMemeHunt = (set: string) =>
  useMemeHuntsMutation(set, (id: string) => http.del<MemeHunt[]>(`${at(set)}/meme-hunts/${encodeURIComponent(id)}`));

/** Що знайшлося б у тексті — без кешу: відповідь про цей текст і лише зараз. */
export function useProbeAssets() {
  return useMutation({
    mutationFn: (text: string) => http.post<AssetProbeHit[]>("/api/library/probe", { text }),
  });
}
