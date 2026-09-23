import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { QuotaState, YouTubeStatus } from "@/shared/api";

/**
 * Канали.
 *
 * Стан підключення — серверний, але змінюється він у чужій вкладці: людина йде
 * на сторінку згоди Google і повертається туди, а не сюди. Тому опитування тут
 * умовне — воно вмикається на час, поки та вкладка відкрита (див.
 * `model/consent.ts`). Постійно смикати ендпоінт немає за чим: без згоди
 * відповідь не змінюється роками.
 */

export const useYouTube = (waiting = false) =>
  useQuery({
    queryKey: qk.youtube,
    queryFn: () => http.get<YouTubeStatus>("/api/youtube"),
    refetchInterval: waiting ? 2000 : false,
    staleTime: waiting ? 0 : 30_000,
  });

/**
 * Обраний канал.
 *
 * `ready` — відповідь уже є. До неї списки, що залежать від каналу, не
 * питаються зовсім: запит «усіх задач», який за мить заміниться запитом
 * задач одного каналу, показав би на мить чужі відео.
 */
export function useActiveChannel() {
  const { data, isPending } = useYouTube();
  return {
    channel: data?.channel ?? null,
    channels: data?.channels ?? [],
    active: data?.active ?? null,
    ready: !isPending,
  };
}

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

/** Відповідь будь-якої правки каналу — уже свіжий стан; кладемо його, не перепитуючи. */
const absorb = (client: QueryClient) => (status: YouTubeStatus) =>
  client.setQueryData(qk.youtube, status);

/**
 * Перейти на канал.
 *
 * Списки задач і аналітика тримають канал у ключі кешу — тож перемкнуться самі,
 * щойно зміниться обраний, а на знайомий канал — одразу з кешу.
 */
export function useSwitchChannel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      http.patch<YouTubeStatus>(`/api/youtube/channels/${id}`, { active: true }),
    onSuccess: absorb(client),
  });
}

/**
 * Пошта для «Business Inquiries».
 *
 * Картки публікації відкритих задач показують опис разом із нею — тож після
 * зміни їх перепитуємо, інакше на екрані лишилась би стара пошта.
 */
export function useChannelContact() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, email }: { id: string; email: string }) =>
      http.patch<YouTubeStatus>(`/api/youtube/channels/${id}`, { contactEmail: email }),
    onSuccess: (status) => {
      absorb(client)(status);
      void client.invalidateQueries({ queryKey: ["job"] });
    },
  });
}

/** Перепитати Google, як зараз зветься канал. Коштує одиницю квоти — звідси інвалідація. */
export function useRefreshChannel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.post<YouTubeStatus>(`/api/youtube/channels/${id}/refresh`),
    onSuccess: (status) => {
      absorb(client)(status);
      void client.invalidateQueries({ queryKey: qk.youtubeQuota });
    },
  });
}

/** Від'єднати: ключі забрати, канал із відео й історією лишити. */
export function useDisconnectChannel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.del<YouTubeStatus>(`/api/youtube/channels/${id}`),
    onSuccess: absorb(client),
  });
}

/**
 * Прибрати від'єднаний канал зі списку.
 *
 * Його відео переходять під обраний канал — список задач треба перепитати.
 */
export function useForgetChannel() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.del<YouTubeStatus>(`/api/youtube/channels/${id}?forget=1`),
    onSuccess: (status) => {
      absorb(client)(status);
      void client.invalidateQueries({ queryKey: qk.jobs });
    },
  });
}
