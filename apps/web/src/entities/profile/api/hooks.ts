import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { Profile, ProfilesPayload, ProviderId } from "@/shared/api";

/**
 * Вибір моделі вже створеної задачі.
 *
 * Вибір робиться на кожен вид виклику окремо: сценарій може йти на підписці, а
 * картку публікації писати безкоштовна модель — робота там різна за вагою, а
 * ціна за помилку різна на порядок.
 *
 * Сервер приймає і одне значення на всі види одразу — цим і далі говорить
 * вкладка правки композиції, де вибирають модель на одну правку.
 */

export type ProfileChoice = {
  provider: ProviderId;
  model: string;
  effort: string | null;
};

export const useJobProfiles = (jobId: string) =>
  useQuery({
    queryKey: qk.jobProfiles(jobId),
    queryFn: () => http.get<ProfilesPayload>(`/api/jobs/${jobId}/profiles`),
  });

/**
 * Записати вибір.
 *
 * `confirmPaid` іде разом із вибором платної моделі — і сервер без нього її не
 * прийме. Питання ставить панель, але застава стоїть на сервері: вкладка,
 * відкрита зі вчора, не повинна вміти запустити платну модель повз питання.
 */
export type ProfileUpdate = {
  /** Вид виклику; без нього вибір лягає на всі одразу. */
  key?: string;
  choice?: ProfileChoice;
  /**
   * Кілька видів одразу — так лягає готовий набір.
   *
   * Одним запитом, а не чотирма: сервер приймає їх разом, а чотири окремі
   * лишали б задачу в напівзастосованому наборі рівно стільки, скільки йде
   * найповільніший із них.
   */
  profiles?: Record<string, ProfileChoice>;
  confirmPaid?: boolean;
};

/** Тіло запиту: один вид, кілька видів або одне значення на всі. */
const bodyOf = ({ key, choice, profiles, confirmPaid }: ProfileUpdate) => {
  if (profiles) return { ...profiles, confirmPaid };
  if (key && choice) return { [key]: choice, confirmPaid };
  return { ...choice, confirmPaid };
};

export function useUpdateProfiles(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (update: ProfileUpdate) =>
      http.patch<{ profiles: Record<string, Profile> }>(
        `/api/jobs/${jobId}/profiles`,
        bodyOf(update),
      ),
    onSuccess: ({ profiles }) => {
      client.setQueryData<ProfilesPayload>(qk.jobProfiles(jobId), (prev) =>
        prev ? { ...prev, profiles } : prev,
      );
    },
  });
}

/** Значення для однієї задачі — з типовим запасом, поки відповідь не прийшла. */
export const choiceOf = (
  payload: ProfilesPayload | undefined,
  key: string,
): ProfileChoice => {
  const row = payload?.profiles[key];
  return {
    provider: row?.provider ?? "anthropic",
    model: row?.model ?? "sonnet",
    effort: row?.effort ?? "medium",
  };
};

/** Обрана модель у каталозі — щоб показати її ціну й спитати про платну. */
export const modelOf = (payload: ProfilesPayload | undefined, choice: ProfileChoice) =>
  payload?.models.find((m) => m.provider === choice.provider && m.id === choice.model) ?? null;
