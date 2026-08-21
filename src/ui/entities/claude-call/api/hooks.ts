import { useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { ClaudeCall, LiveCall } from "@/shared/api";

/**
 * Звернення до Claude: що вже коштувало і що йде прямо зараз.
 *
 * Живий знімок навмисно лежить у кеші запитів, хоч приходить потоком:
 * вкладку могли відкрити посеред годинного виклику, і тоді потік ще мовчить, а
 * стан треба звідкись узяти. Запит дає перше значення, SSE — усі наступні.
 */

export const useCalls = (jobId: string, enabled = true) =>
  useQuery({
    queryKey: qk.jobCalls(jobId),
    queryFn: () => http.get<ClaudeCall[]>(`/api/jobs/${jobId}/calls`),
    enabled,
  });

export const useLiveCall = (jobId: string) =>
  useQuery({
    queryKey: qk.jobLive(jobId),
    queryFn: () => http.get<LiveCall | null>(`/api/jobs/${jobId}/live`),
    staleTime: Infinity,
  });

/** Точка, куди потік кладе знімки: єдиний, хто пише в кеш живого виклику. */
export function useLiveCallSink(jobId: string) {
  const client = useQueryClient();
  return (live: LiveCall | null) => client.setQueryData(qk.jobLive(jobId), live);
}
