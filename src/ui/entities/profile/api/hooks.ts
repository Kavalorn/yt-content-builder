import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, qk } from "@/shared/api";
import type { Profile, ProfilesPayload } from "@/shared/api";

/**
 * Модель і глибина міркування вже створеної задачі.
 *
 * Вибір робиться один раз на відео і лягає на всі види викликів — так вирішено
 * навмисно, тож і сервер приймає одне значення на всіх, а не таблицю по кроках.
 */

export const useJobProfiles = (jobId: string) =>
  useQuery({
    queryKey: qk.jobProfiles(jobId),
    queryFn: () => http.get<ProfilesPayload>(`/api/jobs/${jobId}/profiles`),
  });

export function useUpdateProfiles(jobId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: { model: string; effort: string }) =>
      http.patch<{ profiles: Record<string, Profile> }>(`/api/jobs/${jobId}/profiles`, patch),
    onSuccess: ({ profiles }) => {
      client.setQueryData<ProfilesPayload>(qk.jobProfiles(jobId), (prev) =>
        prev ? { ...prev, profiles } : prev,
      );
    },
  });
}

/** Значення однакове для всіх видів викликів — беремо перше. */
export const chosen = (payload: ProfilesPayload | undefined) => {
  const first = Object.values(payload?.profiles ?? {})[0];
  return { model: first?.model ?? "sonnet", effort: first?.effort ?? "medium" };
};
