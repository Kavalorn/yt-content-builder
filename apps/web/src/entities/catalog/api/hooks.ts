import { useEffect } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type {
  ImageLab,
  ImageModels,
  ImageShot,
  MusicBench,
  ThumbLibraryPlan,
  ThumbRef,
  ThumbTemplateInput,
  ThumbTemplates,
  ThumbValues,
  Track,
} from "@/shared/api";

/**
 * Що вже є на машині: голоси qwen3-tts і музичні підкладки.
 *
 * Обидва списки читаються з диска й змінюються хіба між прогонами, тож
 * перезапитувати їх немає сенсу — звідси довгий `staleTime`. Виняток —
 * генерація треку: поки вона триває, стан опитується щосекунди, бо іншого
 * джерела прогресу для неї немає.
 */

export const useVoices = () =>
  useQuery({
    queryKey: qk.voices,
    queryFn: () => http.get<string[]>("/api/voices"),
    staleTime: 10 * 60_000,
  });

/** `neededSec` підсвічує треки, що перекривають озвучку, — рахує це сервер. */
export const useTracks = (neededSec: number, enabled = true) =>
  useQuery({
    queryKey: qk.tracks(Math.round(neededSec)),
    queryFn: () => http.get<Track[]>(`/api/tracks?needed=${Math.round(neededSec)}`),
    enabled,
    staleTime: 5 * 60_000,
  });

// ── відібрані наперед ───────────────────────────────────────────────────────

/**
 * Пул автовибору спільний на все господарство, а не на чернетку у формі: це
 * властивість бібліотеки треків, і задача лише знімає з неї копію на старті.
 */
export const useTrackPool = () =>
  useQuery({
    queryKey: qk.pool,
    queryFn: () => http.get<string[]>("/api/tracks/pool"),
    staleTime: 60_000,
  });

export function useSaveTrackPool() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (tracks: string[]) => http.put<string[]>("/api/tracks/pool", { tracks }),
    // Відповідь — уже звірений із диском список, тож кладемо її як є.
    onSuccess: (pool) => client.setQueryData(qk.pool, pool),
  });
}

// ── правки каталогу ─────────────────────────────────────────────────────────

const refreshCatalog = (client: ReturnType<typeof useQueryClient>) => {
  void client.invalidateQueries({ queryKey: ["tracks"] });
};

export function useRenameTrack() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ path, name }: { path: string; name: string }) =>
      http.patch<{ ok: true; path: string }>("/api/tracks", { path, name }),
    onSuccess: () => refreshCatalog(client),
  });
}

export function useDeleteTrack() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (path: string) =>
      http.del<{ ok: true; usedBy: number }>(`/api/tracks?path=${encodeURIComponent(path)}`),
    onSuccess: () => refreshCatalog(client),
  });
}

// ── генерація поза задачею ──────────────────────────────────────────────────

export function useBench() {
  const client = useQueryClient();
  const bench = useQuery({
    queryKey: qk.bench,
    queryFn: () => http.get<MusicBench>("/api/tracks/bench"),
    // Поки генерація йде — щосекунди; коли стоїть — раз на пів хвилини, щоб
    // побачити прогін, запущений із сусідньої вкладки.
    refetchInterval: (query) => (query.state.data?.running ? 1000 : 30_000),
  });

  // Кінець прогону — єдина мить, коли в каталозі справді з'явився новий файл.
  // Без цього щойно добудований трек не видно в списку, поки хтось не оновить
  // вкладку: сам список читається з диска й перезапитувати його немає з чого.
  const finishedAt = bench.data && !bench.data.running ? bench.data.finishedAt : null;
  useEffect(() => {
    if (finishedAt) void client.invalidateQueries({ queryKey: ["tracks", "list"] });
  }, [finishedAt, client]);

  return bench;
}

export type GenerateInput = {
  /** Порожнє поле означає «як у конфігу» — сервер підставить своє. */
  name?: string;
  prompt?: string;
  durationSec: number;
  bpm?: number;
  vocal?: boolean;
};

export function useStartGeneration() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: GenerateInput) => http.post<MusicBench>("/api/tracks/bench", input),
    onSuccess: (state) => client.setQueryData(qk.bench, state),
  });
}

/**
 * Довша версія наявного треку.
 *
 * Той самий верстак і та сама стрічка, що в генерації, — бо це вона і є:
 * сервер бере зі зразка опис, темп, тональність і зерно й генерує наново.
 */
export type LongerInput = {
  /** Шлях до треку-зразка. */
  longerThan: string;
  durationSec: number;
  /** Порожньо — опис самого зразка, а якщо його немає, опис із config.json. */
  prompt?: string;
};

export function useMakeLonger() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: LongerInput) => http.post<MusicBench>("/api/tracks/bench", input),
    onSuccess: (state) => client.setQueryData(qk.bench, state),
  });
}

export function useCancelGeneration() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.del<MusicBench>("/api/tracks/bench"),
    onSuccess: (state) => client.setQueryData(qk.bench, state),
  });
}

// ── еталони стилю мініатюр ──────────────────────────────────────────────────
//
// Кожна дія віддає повний список — тека маленька, і другий запит по неї коштував
// би дорожче за самі дані.

export function useThumbRefs() {
  return useQuery({
    queryKey: qk.thumbRefs,
    queryFn: () => http.get<ThumbRef[]>("/api/thumbs/refs"),
  });
}

export function useUploadThumbRef() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => http.upload<ThumbRef[]>("/api/thumbs/refs", file),
    onSuccess: (refs) => client.setQueryData(qk.thumbRefs, refs),
  });
}

export function useDeleteThumbRef() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      http.del<ThumbRef[]>(`/api/thumbs/refs/${encodeURIComponent(name)}`),
    onSuccess: (refs) => client.setQueryData(qk.thumbRefs, refs),
  });
}

// ── пісочниця моделей картинок OpenRouter ───────────────────────────────────

export function useImageModels() {
  return useQuery({
    queryKey: qk.imageModels,
    queryFn: () => http.get<ImageModels>("/api/thumbs/lab/models"),
    staleTime: 10 * 60_000,
  });
}

/** «Оновити» — сервер перечитує каталог, не чекаючи своєї години. */
export function useRefreshImageModels() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.get<ImageModels>("/api/thumbs/lab/models?refresh=1"),
    onSuccess: (data) => client.setQueryData(qk.imageModels, data),
  });
}

/**
 * Зірочка ставиться одразу, не чекаючи сервера: список перебудовується під
 * пальцем, а не через пів секунди.
 */
export function useToggleImageFavorite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { model: string; on: boolean }) =>
      http.put<string[]>("/api/thumbs/lab/favorites", input),
    onMutate: async ({ model, on }) => {
      await client.cancelQueries({ queryKey: qk.imageModels });
      const before = client.getQueryData<ImageModels>(qk.imageModels);
      if (before) {
        client.setQueryData<ImageModels>(qk.imageModels, {
          ...before,
          models: before.models.map((m) => (m.id === model ? { ...m, favorite: on } : m)),
        });
      }
      return { before };
    },
    onError: (_error, _input, ctx) => {
      if (ctx?.before) client.setQueryData(qk.imageModels, ctx.before);
    },
    onSettled: () => client.invalidateQueries({ queryKey: qk.imageModels }),
  });
}

/** Щойно прогін скінчився, галереї перечитуються — свіжі кадри лягають у «Кадри» самі. */
export function useImageLab() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: qk.imageLab,
    queryFn: () => http.get<ImageLab>("/api/thumbs/lab"),
    refetchInterval: (query) => (query.state.data?.running ? 1000 : 30_000),
  });
  const finishedAt = query.data?.running ? null : (query.data?.finishedAt ?? null);
  useEffect(() => {
    if (finishedAt) void client.invalidateQueries({ queryKey: qk.imageGalleries });
  }, [finishedAt, client]);
  return query;
}

export type ImageLabInput = {
  model: string;
  prompt: string;
  count: number;
  params: Record<string, string | number | boolean>;
  /** Шляхи референсів: еталони чи кадри пісочниці. */
  refs: string[];
  /** `provider.options`: постачальник → його власні параметри. */
  options: Record<string, Record<string, unknown>>;
  /** Значення змінних шаблону з обраної задачі — коли промпт їх має. */
  values?: ThumbValues;
  /** Назва тієї задачі — для сайдкара кадру. */
  from?: string;
  /** `false` — без файлів бібліотеки. */
  library?: boolean;
};

export type LabLibraryInput = {
  model: string;
  prompt: string;
  /** Скільки своїх референсів — бібліотека йде після них, у решту ліміту. */
  refs: number;
  values?: ThumbValues;
};

/**
 * Що з бібліотеки піде з цим промптом — до прогону. Поки промпт правлять,
 * видно попередню відповідь: плитки не блимають на кожну літеру.
 */
export function useLabLibrary(input: LabLibraryInput | null) {
  return useQuery({
    queryKey: qk.imageLabLibrary(input),
    queryFn: () => http.post<ThumbLibraryPlan>("/api/thumbs/lab/library", input),
    enabled: input !== null,
    placeholderData: keepPreviousData,
  });
}

export function useStartImageLab() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ImageLabInput) => http.post<ImageLab>("/api/thumbs/lab", input),
    onSuccess: (state) => client.setQueryData(qk.imageLab, state),
  });
}

export function useCancelImageLab() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.del<ImageLab>("/api/thumbs/lab"),
    onSuccess: (state) => client.setQueryData(qk.imageLab, state),
  });
}

/** Збережені кадри моделі — те, що вона вже малювала в цій пісочниці; `null` — усіх моделей. */
export function useImageGallery(model: string | null) {
  return useQuery({
    queryKey: qk.imageGallery(model),
    queryFn: () =>
      http.get<ImageShot[]>(
        `/api/thumbs/lab/gallery${model ? `?model=${encodeURIComponent(model)}` : ""}`,
      ),
  });
}

// ── шаблони кроку мініатюри ─────────────────────────────────────────────────

export function useThumbTemplates() {
  return useQuery({
    queryKey: qk.thumbTemplates,
    queryFn: () => http.get<ThumbTemplates>("/api/thumbs/templates"),
  });
}

/** Кожна дія віддає повний стан — список, типовий і перевірку напису. */
function useTemplatesMutation<T>(fn: (input: T) => Promise<ThumbTemplates>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (state) => client.setQueryData(qk.thumbTemplates, state),
  });
}

export const useCreateThumbTemplate = () =>
  useTemplatesMutation((input: ThumbTemplateInput) => http.post<ThumbTemplates>("/api/thumbs/templates", input));

export const useUpdateThumbTemplate = () =>
  useTemplatesMutation(({ id, ...input }: ThumbTemplateInput & { id: string }) =>
    http.put<ThumbTemplates>(`/api/thumbs/templates/${encodeURIComponent(id)}`, input),
  );

export const useDeleteThumbTemplate = () =>
  useTemplatesMutation((id: string) => http.del<ThumbTemplates>(`/api/thumbs/templates/${encodeURIComponent(id)}`));

/** Шаблон за замовчуванням каналу (без `channel` — обраного) і перевірка напису Клодом у режимі «авто». */
export const useConfigureThumbTemplates = () =>
  useTemplatesMutation((patch: { channel?: string | null; defaultId?: string | null; claudeCheck?: boolean }) =>
    http.patch<ThumbTemplates>("/api/thumbs/templates", patch),
  );
