import type { Step } from "@/shared/api";
import { artifactsOf, type StoryboardArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { SceneNotes } from "./SceneNotes";

export function StoryboardReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<StoryboardArtifacts>(step);

  return (
    <div className="grid gap-3">
      {a.sceneNotesPath && (
        <SceneNotes step={step} path={a.sceneNotesPath} sections={a.sections} by={a.by ?? "model"} />
      )}
      <ContinueBar jobId={jobId} step={step} />
    </div>
  );
}
