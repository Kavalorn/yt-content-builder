import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { ChannelSettings, QuotaState, YouTubeStatus } from "@/shared/api";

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
 * Квота на сьогодні — проєкту, через який ходить канал.
 *
 * Квота належить проєкту Google Cloud, а не каналу: канали спільного проєкту
 * ділять одну, канал зі своїм проєктом має свою. Тому питаємо її за каналом —
 * сервер сам знає, чий проєкт показати. Без каналу — обраний.
 *
 * Опитується постійно, на відміну від стану підключення, і причина не в
 * швидкості змін, а в тому, ЩО саме показує число: скільки лишилось до
 * обнулення. Витрачає квоту не браузер, а крок публікації в черзі — тобто
 * зміну ніхто в цю вкладку не принесе. Хвилина відставання тут нічого не
 * коштує: одиниці витрачаються порціями по 1600, а не по одній.
 */
export const useYouTubeQuota = (channel: string | null = null, enabled = true) =>
  useQuery({
    queryKey: qk.youtubeQuotaOf(channel),
    queryFn: () =>
      http.get<QuotaState>(
        channel ? `/api/youtube/quota?channel=${encodeURIComponent(channel)}` : "/api/youtube/quota",
      ),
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

/**
 * Своє в каналу: мова, категорія, приватність, стиль підкладки, ніша.
 *
 * Картки публікації відкритих задач показують приватність і категорію
 * каналу, поки їх не змінили в самій картці, — тож їх теж перепитуємо.
 */
export function useChannelSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, settings }: { id: string; settings: Partial<ChannelSettings> }) =>
      http.patch<YouTubeStatus>(`/api/youtube/channels/${id}`, { settings }),
    onSuccess: (status) => {
      absorb(client)(status);
      void client.invalidateQueries({ queryKey: ["job"] });
    },
  });
}

/**
 * Відео-аппа каналу: обрати наявну або (порожнім рядком) забрати.
 *
 * Список апп показує, хто в якій робить відео, — його теж перепитуємо.
 */
export function useChannelApp() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, app }: { id: string; app: string }) =>
      http.patch<YouTubeStatus>(`/api/youtube/channels/${id}`, { app }),
    onSuccess: (status) => {
      absorb(client)(status);
      void client.invalidateQueries({ queryKey: qk.apps });
    },
  });
}

/** Що повертає сервер, записавши клієнт власного проєкту. Секрету тут немає й бути не може. */
export type AddedClient = { clientId: string; project: string; url: string; redirectListed: boolean };

/**
 * Власний проєкт Google Cloud: файл client_secret → посилання на згоду через нього.
 *
 * Сама згода — окремо, у вкладці Google: цей виклик лише записує клієнт і
 * дає адресу. Список відомих проєктів у стані каналів після цього інший — його
 * перепитуємо.
 */
export function useAddClient() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { json: string; channel: string | null }) =>
      http.post<AddedClient>("/api/youtube/clients", input),
    onSuccess: () => void client.invalidateQueries({ queryKey: qk.youtube, exact: true }),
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
