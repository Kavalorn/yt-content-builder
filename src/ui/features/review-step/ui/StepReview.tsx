import type { Job, Step } from "@/shared/api";
import { Note } from "@/shared/ui";
import { hasResult, isBlocked } from "@/entities/step";
import { artifactsOf, type AssetsArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { MusicReview } from "./MusicReview";
import { RenderReview } from "./RenderReview";
import { ThumbReview } from "./ThumbReview";
import { ScenesReview } from "./ScenesReview";
import { ScriptReview } from "./ScriptReview";
import { VoiceReview } from "./VoiceReview";

/**
 * Панель під кроком: артефакти, а на паузі — те, чим її знімають.
 *
 * Пауз дві за змістом. `waiting` — крок відпрацював і показує результат перед
 * тим, як пустити пайплайн далі. `awaiting_input` — крок ще нічого не робив,
 * бо без відповіді людини не має що робити; зараз це тільки вибір треку.
 */
export function StepReview({ job, step }: { job: Job; step: Step }) {
  if (step.key === "voice" && step.status === "running") {
    return <Note>Це найдовший крок: близько чотирьох секунд генерації на кожну секунду звуку.</Note>;
  }

  if (!hasResult(step.status) && !isBlocked(step.status)) return null;

  switch (step.key) {
    case "script":
      return <ScriptReview jobId={job.id} step={step} />;
    case "voice":
      return <VoiceReview jobId={job.id} step={step} />;
    case "music":
      return <MusicReview job={job} step={step} />;
    case "assets": {
      const a = artifactsOf<AssetsArtifacts>(step);
      return (
        <ContinueBar
          jobId={job.id}
          step={step}
          note={[a.voiceStatic, a.bedStatic].filter(Boolean).join(" · ")}
        />
      );
    }
    case "scenes":
      return <ScenesReview job={job} step={step} />;
    case "render":
      return <RenderReview jobId={job.id} step={step} />;
    case "thumb":
      return <ThumbReview job={job} step={step} />;
  }
}
