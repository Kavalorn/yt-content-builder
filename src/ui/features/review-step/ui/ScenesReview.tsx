import type { Job, Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { Stat, Stats } from "@/shared/ui";
import { StudioPreview } from "@/features/preview-composition";
import { artifactsOf, type ScenesArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Композиція перед рендером.
 *
 * Кадрів на один більше, ніж актів: останній — усередині кінцівки. Вона не
 * акт, у timeline.csv її немає, і колись саме вона була єдиним шматком відео,
 * який ніхто не бачив до рендеру.
 */
export function ScenesReview({ job, step }: { job: Job; step: Step }) {
  const a = artifactsOf<ScenesArtifacts>(step);
  const compositionId = a.compositionId ?? job.composition_id;

  return (
    <>
      <Stats>
        <Stat label="актів">{a.acts?.length ?? 0}</Stat>
        <Stat label="кадрів">{a.stills?.length ?? 0}</Stat>
      </Stats>

      {(a.stills?.length ?? 0) > 0 && (
        <div className="stills">
          {a.stills!.map((src) => (
            <img key={src} src={fileUrl(src)} alt="" loading="lazy" />
          ))}
        </div>
      )}

      {compositionId && <StudioPreview compositionId={compositionId} slug={job.slug} />}

      <ContinueBar
        jobId={job.id}
        step={step}
        note="Перегляд вище показує все відео зі звуком. Рендер займе близько години, тож дивитись краще зараз."
      />
    </>
  );
}
