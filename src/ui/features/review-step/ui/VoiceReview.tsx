import type { Step } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { AudioPlayer, Stat, Stats } from "@/shared/ui";
import { artifactsOf, type VoiceArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

export function VoiceReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<VoiceArtifacts>(step);
  const audio = a.mp3 ?? a.wav;

  return (
    <>
      <Stats>
        <Stat label="тривалість">{fmt.clock(a.durationSec ?? 0)}</Stat>
        <Stat label="речень">{a.sentences}</Stat>
        <Stat label="слів">{a.words}</Stat>
        {(a.problems?.length ?? 0) > 0 && (
          <Stat label="зауваження QC">{a.problems!.join(", ")}</Stat>
        )}
      </Stats>

      {audio && (
        <AudioPlayer className="player" src={fileUrl(audio)} durationSec={a.durationSec ?? null} />
      )}

      <ContinueBar jobId={jobId} step={step} />
    </>
  );
}
