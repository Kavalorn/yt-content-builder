import type { Step } from "@/shared/api";
import { useFileText } from "@/shared/api";
import { cx, fmt } from "@/shared/lib";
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
 *
 * Для свого тексту переписувати нема кому, тож замість «Переписати» тут
 * пропонується єдина дія, яка щось означає: поправити файл на диску й
 * переміряти його.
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

      {a.refs && a.refs.length > 0 && (
        <div className="refs">
          <span className="field-label">Джерела</span>
          {a.refs.map((ref) => {
            const read = a.refsRead?.some((u) => u.startsWith(ref.url)) ?? false;
            return (
              <div className={cx("ref", read ? "read" : "missed")} key={ref.url}>
                <a href={ref.url} target="_blank" rel="noreferrer" title={ref.url}>
                  {ref.url}
                </a>
                {ref.note && <i>{ref.note}</i>}
                {/* Прочитане й непрочитане розрізняються за слідом виклику
                    WebFetch у журналі, а не за обіцянкою в промпті. */}
                <b>{read ? "прочитано" : "не відкрито"}</b>
              </div>
            );
          })}
        </div>
      )}

      {text && <pre className="script">{text}</pre>}

      <ContinueBar jobId={jobId} step={step} label="Годиться, далі">
        <Button
          variant="ghost"
          disabled={retry.isPending}
          onClick={() => retry.mutate("script")}
        >
          {a.manual ? "Переміряти" : "Переписати"}
        </Button>
        <Note>
          {a.manual
            ? "Ваш текст. Правте файл руками — «Переміряти» перечитає його з диска й перерахує довжину."
            : "Файл можна правити руками — далі береться те, що на диску."}
        </Note>
      </ContinueBar>
    </>
  );
}
