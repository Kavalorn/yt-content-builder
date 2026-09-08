import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { MusicBench, ThumbBench, ThumbRef, Track } from "@/shared/api";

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

// ── пісочниця мініатюр ──────────────────────────────────────────────────────

export function useThumbBench() {
  return useQuery({
    queryKey: qk.thumbBench,
    queryFn: () => http.get<ThumbBench>("/api/thumbs/bench"),
    // Поки прогін іде або чекає слот — щосекунди: кадри дописуються по одному,
    // і саме з цього опитування вони й з'являються на сторінці. Коли не
    // працює — раз на пів хвилини, щоб побачити прогін із сусідньої вкладки.
    refetchInterval: (query) => {
      const d = query.state.data;
      // `d?.place` без `?? null` дало б `undefined !== null` на порожніх даних —
      // тобто секундне опитування ще до першої відповіді.
      return d?.running || (d?.place ?? null) !== null ? 1000 : 30_000;
    },
  });
}

export type ThumbTestInput = {
  prompt: string;
  count: number;
  width: number;
  height: number;
};

export function useStartThumbTest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ThumbTestInput) => http.post<ThumbBench>("/api/thumbs/bench", input),
    onSuccess: (state) => client.setQueryData(qk.thumbBench, state),
  });
}

export function useCancelThumbTest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.del<ThumbBench>("/api/thumbs/bench"),
    onSuccess: (state) => client.setQueryData(qk.thumbBench, state),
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
