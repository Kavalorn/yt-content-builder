"use client";

import { ErrorNote } from "@/shared/ui";
import { choiceOf, ProfileRows, useJobProfiles, useUpdateProfiles } from "@/entities/profile";
import type { ProfileChoice } from "@/entities/profile";

/**
 * Змінити модель уже створеній задачі — на кожен вид виклику окремо.
 *
 * Раніше тут стояв один вибір на все відео. Це було чесно, поки модель була
 * одна на трьох рівнях; тепер робота в цих чотирьох викликах різна за вагою —
 * сцени пишуть код годину, а картку публікації складають за хвилину, — і
 * платити за них однаково немає причин.
 *
 * Діє на всі виклики, що ще не відбулись: перезапустити крок дешевше, ніж
 * дочекатись, поки слабка модель зламає композицію.
 */
export function ModelTuner({ jobId }: { jobId: string }) {
  const { data } = useJobProfiles(jobId);
  const update = useUpdateProfiles(jobId);

  if (!data) return null;

  const value: Record<string, ProfileChoice> = Object.fromEntries(
    Object.keys(data.profiles).map((key) => [key, choiceOf(data, key)]),
  );

  return (
    <div className="grid gap-3">
      <ProfileRows
        payload={data}
        value={value}
        disabled={update.isPending}
        note="Діє на всі виклики цього виду, які ще не відбулись."
        onChange={(key, choice, confirmedPaid) =>
          update.mutate({ key, choice, confirmPaid: confirmedPaid })
        }
        onPreset={(profiles, confirmedPaid) =>
          update.mutate({ profiles, confirmPaid: confirmedPaid })
        }
      />
      <ErrorNote error={update.error} />
    </div>
  );
}
