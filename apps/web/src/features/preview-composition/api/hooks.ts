import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { StudioStatus } from "@/shared/api";

/**
 * Remotion Studio — один на весь оркестратор, тому й стан у нього один.
 *
 * Але бачить він лише ту відео-аппу, з якої піднятий, а аппи в каналів різні.
 * Тому підіймає його задача: сервер знає, у якій аппі її відео, і перепідійме
 * Studio там, якщо зараз він відкритий в іншій.
 */

export const useStudio = () =>
  useQuery({ queryKey: qk.studio, queryFn: () => http.get<StudioStatus>("/api/studio") });

export function useStartStudio() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) =>
      http.post<{ running: boolean; url: string }>(`/api/jobs/${jobId}/studio`),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.studio }),
  });
}

export function useStopStudio() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.del<{ running: boolean; url: string }>("/api/studio"),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.studio }),
  });
}
