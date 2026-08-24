import { ErrorNote } from "@/shared/ui";
import { chosen, ModelPicker, useJobProfiles, useUpdateProfiles } from "@/entities/profile";

/**
 * Змінити модель уже створеній задачі.
 *
 * Діє на всі виклики, що ще не відбулись: перезапустити крок дешевше, ніж
 * дочекатись, поки слабка модель зламає композицію.
 */
export function ModelTuner({ jobId }: { jobId: string }) {
  const { data } = useJobProfiles(jobId);
  const update = useUpdateProfiles(jobId);

  if (!data) return null;
  const current = chosen(data);

  return (
    <div className="grid gap-3">
      <ModelPicker
        model={current.model}
        effort={current.effort}
        efforts={data.efforts}
        models={data.models}
        pricedAt={data.pricedAt}
        disabled={update.isPending}
        onChange={(next) => update.mutate(next)}
      />
      <ErrorNote error={update.error} />
    </div>
  );
}
