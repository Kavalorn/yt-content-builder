import type { Step } from "@/shared/api";
import { useFileText } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Button, Note, Stat, Stats } from "@/shared/ui";
import { useRetryStep } from "@/entities/job";
import { artifactsOf, type ScriptArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";

/**
 * Сценарій перед озвучкою.
 *
 * Відхилення від цілі показується у відсотках, бо саме воно вирішує, чи варто
 * переписувати: озвучка двадцятихвилинного тексту — вісімдесят хвилин на
 * відеокарті, і дізнатись про перебір після неї дорого.
 */
export function ScriptReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<ScriptArtifacts>(step);
  const { data: text } = useFileText(a.scriptPath);
  const retry = useRetryStep(jobId);

  const drift =
    a.estimatedSec && a.targetSec
      ? Math.round(((a.estimatedSec - a.targetSec) / a.targetSec) * 100)
      : 0;

  return (
    <>
      <Stats>
        <Stat label="символів">{a.chars}</Stat>
        <Stat label="блоків">{a.blocks}</Stat>
        <Stat label="чанків">{a.chunks}</Stat>
        <Stat label="вийде">
          {fmt.minutes(a.estimatedSec ?? 0)}
          {drift !== 0 && ` (${drift > 0 ? "+" : ""}${drift}%)`}
        </Stat>
      </Stats>

      {text && <pre className="script">{text}</pre>}

      <ContinueBar jobId={jobId} step={step} label="Годиться, далі">
        <Button
          variant="ghost"
          disabled={retry.isPending}
          onClick={() => retry.mutate("script")}
        >
          Переписати
        </Button>
        <Note>Файл можна правити руками — далі береться те, що на диску.</Note>
      </ContinueBar>
    </>
  );
}
