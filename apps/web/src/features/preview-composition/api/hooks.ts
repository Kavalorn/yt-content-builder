import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { StudioStatus } from "@/shared/api";

/**
 * Remotion Studio — один на весь оркестратор, тому й стан у нього один.
 *
 * Але бачить він лише теку того каналу, з чиєю точкою входу піднятий. Тому
 * підіймає його задача: сервер знає, у чиїй теці її відео, і перепідійме
 * Studio з неї, якщо зараз він відкритий на іншому каналі.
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
