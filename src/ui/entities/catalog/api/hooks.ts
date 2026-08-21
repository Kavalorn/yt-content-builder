import { useQuery } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { Track } from "@/shared/api";

/**
 * Що вже є на машині: голоси qwen3-tts і музичні підкладки.
 *
 * Обидва списки читаються з диска й змінюються хіба між прогонами, тож
 * перезапитувати їх немає сенсу — звідси довгий `staleTime`.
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
