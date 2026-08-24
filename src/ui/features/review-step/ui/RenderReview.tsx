import type { Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Note, Stat, Stats } from "@/shared/ui";
import { artifactsOf, type RenderArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

export function RenderReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<RenderArtifacts>(step);

  return (
    <div className="grid gap-3">
      {a.path && (
        <>
          <Stats>
            <Stat label="розмір">{fmt.megabytes(a.bytes ?? 0)}</Stat>
            {a.frames && <Stat label="кадрів">{a.frames}</Stat>}
            {a.fps && <Stat label="швидкість">{a.fps} к/с</Stat>}
            {a.elapsedSec && <Stat label="за">{fmt.minutes(a.elapsedSec)}</Stat>}
          </Stats>
          <video
            controls
            preload="none"
            className="bg-sunken w-full rounded-lg border"
            src={fileUrl(a.path)}
          />
          <Note className="font-mono text-xs">{a.path}</Note>
        </>
      )}
      <ContinueBar jobId={jobId} step={step} />
    </div>
  );
}
