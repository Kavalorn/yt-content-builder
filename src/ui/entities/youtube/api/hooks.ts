import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { QuotaState, YouTubeStatus } from "@/shared/api";

/**
 * Підключення каналу.
 *
 * Стан підключення — серверний, але змінюється він у чужій вкладці: людина йде
 * на сторінку згоди Google і повертається туди, а не сюди. Тому опитування тут
 * умовне — воно вмикається на час, поки та вкладка відкрита, і гасне, щойно
 * канал підключився. Постійно смикати ендпоінт немає за чим: без згоди відповідь
 * не змінюється роками.
 */

export const useYouTube = (waiting = false) =>
  useQuery({
    queryKey: qk.youtube,
    queryFn: () => http.get<YouTubeStatus>("/api/youtube"),
    refetchInterval: waiting ? 2000 : false,
    staleTime: waiting ? 0 : 30_000,
  });

/**
 * Квота на сьогодні.
 *
 * Опитується постійно, на відміну від стану підключення, і причина не в
 * швидкості змін, а в тому, ЩО саме показує число: скільки лишилось до
 * обнулення. Витрачає квоту не браузер, а крок публікації в черзі — тобто
 * зміну ніхто в цю вкладку не принесе. Хвилина відставання тут нічого не
 * коштує: одиниці витрачаються порціями по 1600, а не по одній.
 */
export const useYouTubeQuota = (enabled = true) =>
  useQuery({
    queryKey: qk.youtubeQuota,
    queryFn: () => http.get<QuotaState>("/api/youtube/quota"),
    enabled,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

/** Посилання на згоду. Відкривати його має компонент — попапи блокуються поза кліком. */
export function useConnectYouTube() {
  return useMutation({
    mutationFn: () => http.post<{ url: string }>("/api/youtube/auth"),
  });
}

/** Перепитати Google, як зараз зветься канал. Коштує одиницю квоти — звідси інвалідація. */
export function useRefreshChannel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.post<YouTubeStatus>("/api/youtube"),
    onSuccess: (status) => {
      client.setQueryData(qk.youtube, status);
      void client.invalidateQueries({ queryKey: qk.youtubeQuota });
    },
  });
}

export function useDisconnectYouTube() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => http.del<YouTubeStatus>("/api/youtube"),
    onSuccess: (status) => client.setQueryData(qk.youtube, status),
  });
}
