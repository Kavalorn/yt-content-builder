import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { InboxBoard, InboxItem } from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";

/**
 * Що принесли підписки обраного каналу — люди й джерела з дзвіночком.
 *
 * Сторінку, де це показувалось (Головну), прибрано 2026-10-18; дзвіночки й
 * клієнт лишились, щоб підписки можна було показати деінде.
 *
 * Перепитується щохвилини: нове приносять обходи на сервері, і сказати про це
 * інтерфейсу вони не можуть. Частіше нема сенсу — людей обходять раз на пів
 * години, джерела раз на годину.
 */

const EVERY_MS = 60_000;

export type InboxRef = Pick<InboxItem, "kind" | "id">;

const useOwner = () => useActiveChannel().active;

function useInboxQuery(query: string) {
  const { active: owner, ready } = useActiveChannel();
  const full = [query, owner ? `owner=${encodeURIComponent(owner)}` : ""].filter(Boolean).join("&");
  return useQuery({
    queryKey: qk.inboxOf(owner, query),
    queryFn: () => http.get<InboxBoard>(`/api/inbox${full ? `?${full}` : ""}`),
    enabled: ready,
    // Попередня сторінка тримається, поки їде нова, — але лише свого каналу.
    placeholderData: (previous, last) => (last?.queryKey[1] === (owner ?? "—") ? previous : undefined),
    refetchInterval: EVERY_MS,
    staleTime: 20_000,
  });
}

export function useInbox(page: { limit: number; offset: number }) {
  const params = new URLSearchParams({ limit: String(page.limit) });
  if (page.offset) params.set("offset", String(page.offset));
  return useInboxQuery(params.toString());
}

/** Лише скільки непрочитаного — для смуги розділів. */
export function useInboxCount() {
  return useInboxQuery("limit=0");
}

const keyOf = (ref: InboxRef) => `${ref.kind}:${ref.id}`;

/**
 * Позначити прочитаним. Зникає одразу, не чекаючи відповіді: це найчастіша дія
 * з підписками, і секунда паузи після кожного кліку робила б її важкою.
 */
export function useReadItems() {
  const client = useQueryClient();
  const owner = useOwner();
  return useMutation({
    mutationFn: (items: InboxRef[]) => http.post<{ ok: true }>("/api/inbox/read", { items, owner }),
    onMutate: async (items) => {
      await client.cancelQueries({ queryKey: qk.inbox });
      const gone = new Set(items.map(keyOf));
      client.setQueriesData<InboxBoard>({ queryKey: qk.inbox }, (board) =>
        board
          ? {
              ...board,
              items: board.items.filter((item) => !gone.has(keyOf(item))),
              unread: Math.max(0, board.unread - gone.size),
              page: { ...board.page, total: Math.max(0, board.page.total - gone.size) },
            }
          : board,
      );
    },
    onSettled: () => void client.invalidateQueries({ queryKey: qk.inbox }),
  });
}

/** Усе прочитано — до межі `upTo` з показаної відповіді: принесене пізніше лишається. */
export function useReadAll() {
  const client = useQueryClient();
  const owner = useOwner();
  return useMutation({
    mutationFn: (upTo: number) => http.post<{ read: number }>("/api/inbox/read-all", { upTo, owner }),
    onSettled: () => void client.invalidateQueries({ queryKey: qk.inbox }),
  });
}
