import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import { useActiveChannel } from "@/entities/youtube";
import type {
  PeopleAdded,
  PeopleBoard,
  PeopleSort,
  PeopleSweepResult,
  PeopleTranslation,
  SortDir,
  StoryDigest,
} from "@/shared/api";

/**
 * Стрічка людей обраного каналу: свій список, свої пости. Канал — у ключі
 * кешу й у кожному запиті.
 *
 * Опитується так само часто, як новини: обхід нічого не коштує, а пост
 * важливий у перші години.
 */

const useOwner = () => useActiveChannel().active;

export type PeopleFilters = {
  /** Нуль — увесь час: усе, що ще лежить у базі. */
  days?: number;
  accountId?: string | null;
  /** Підрядок у тексті поста чи процитованого. */
  q?: string;
  /** Порядок одним ключем; без нього — свіжі першими. */
  sort?: PeopleSort;
  /** Без напряму — природний для ключа. */
  dir?: SortDir;
  /** Лише принесене останнім обходом. */
  onlyNew?: boolean;
  limit?: number;
  offset?: number;
};

export function peopleQuery(filters: PeopleFilters): string {
  const params = new URLSearchParams();
  if (filters.days !== undefined) params.set("days", String(filters.days));
  if (filters.accountId) params.set("account", filters.accountId);
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.sort && filters.dir) params.set("dir", filters.dir);
  if (filters.onlyNew) params.set("new", "1");
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset) params.set("offset", String(filters.offset));
  return params.toString();
}

/** Обхід вручну відповідає лише в кінці — поступ, поки він висить, видно тільки зі стрічки. */
const SWEEP = ["people", "sweep"] as const;

export function usePeopleBoard(filters: PeopleFilters = {}) {
  const { active: owner, ready } = useActiveChannel();
  const sweeping = useIsMutating({ mutationKey: SWEEP }) > 0;
  const query = [peopleQuery(filters), owner ? `owner=${encodeURIComponent(owner)}` : ""].filter(Boolean).join("&");

  return useQuery({
    queryKey: qk.peopleBoard(owner, query),
    queryFn: () => http.get<PeopleBoard>(`/api/people${query ? `?${query}` : ""}`),
    enabled: ready,
    // Попередня сторінка тримається, поки їде нова, — але лише свого каналу.
    placeholderData: (previous, last) => (last?.queryKey[2] === (owner ?? "—") ? previous : undefined),
    refetchInterval: (q) => (sweeping ? 1000 : q.state.data?.sweep.running ? 2000 : 120_000),
    staleTime: 30_000,
  });
}

const useInvalidate = () => {
  const client = useQueryClient();
  // Дзвіночок, прибрана людина й обхід міняють і те, що лежить у підписках.
  return () => {
    void client.invalidateQueries({ queryKey: ["people"] });
    void client.invalidateQueries({ queryKey: qk.inbox });
  };
};

export function useSweepPeople() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationKey: SWEEP,
    mutationFn: () => http.post<PeopleSweepResult>("/api/people/sweep", { owner }),
    onSuccess: invalidate,
    onError: invalidate,
  });
}

/** Таймер обходу каналу, хвилинами; 0 — лише кнопкою. */
export function useSetPeopleSweep() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (minutes: number) =>
      http.patch<{ every: number; nextAt: number | null }>("/api/people/sweep", { minutes, owner }),
    onSuccess: invalidate,
  });
}

/** Додати за @ім'ям чи посиланням. Профіль читається одразу — це секунда. */
export function useAddPerson() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (handle: string) => http.post<{ id: string }>("/api/people/accounts", { handle, owner }),
    onSuccess: invalidate,
  });
}

/** Стартовий список про ШІ: тринадцять профілів по черзі з паузою — з пів хвилини. */
export function useStarterPeople() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: () => http.post<PeopleAdded>("/api/people/starter", { owner }),
    onSuccess: invalidate,
  });
}

export function useCopyPeople() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (from: string) => http.post<{ added: number }>("/api/people/copy", { from, owner }),
    onSuccess: invalidate,
  });
}

export function useTogglePerson() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      http.patch<{ ok: true }>(`/api/people/accounts/${encodeURIComponent(id)}`, { enabled, owner }),
    onSuccess: invalidate,
  });
}

/** Дзвіночок людини: її нові пости — у підписки. */
export function useNotifyPerson() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, notify }: { id: string; notify: boolean }) =>
      http.patch<{ ok: true }>(`/api/people/accounts/${encodeURIComponent(id)}`, { notify, owner }),
    onSuccess: invalidate,
  });
}

/**
 * Переклад поста українською. Запит висить, поки модель перекладає, — це
 * секунди; готовий лежить у базі й далі приїжджає разом зі стрічкою.
 */
export function useTranslatePost() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, force }: { id: string; force?: boolean }) =>
      http.post<PeopleTranslation>(`/api/people/posts/${encodeURIComponent(id)}/translation`, { force }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["people"] });
      void client.invalidateQueries({ queryKey: qk.inbox });
    },
  });
}

/**
 * «Коротко» й оцінка поста під обраний канал — як у новин. І після відмови
 * стрічку перепитуємо: сервер зберіг помилку, рядок має її знати.
 */
export function useSummarizePost() {
  const client = useQueryClient();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, force }: { id: string; force?: boolean }) =>
      http.post<StoryDigest>(`/api/people/posts/${encodeURIComponent(id)}/summary`, { force, owner }),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["people"] });
      void client.invalidateQueries({ queryKey: qk.inbox });
    },
  });
}

/** Своя зноска «хто це»: рядок — записати, `null` — прибрати. Спільна для всіх каналів. */
export function useSetPersonNote() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string | null }) =>
      http.patch<{ ok: true }>(`/api/people/accounts/${encodeURIComponent(id)}`, { note, owner }),
    onSuccess: invalidate,
  });
}

export function useDropPerson() {
  const invalidate = useInvalidate();
  const owner = useOwner();
  return useMutation({
    mutationFn: (id: string) =>
      http.del<{ ok: true }>(
        `/api/people/accounts/${encodeURIComponent(id)}${owner ? `?owner=${encodeURIComponent(owner)}` : ""}`,
      ),
    onSuccess: invalidate,
  });
}
