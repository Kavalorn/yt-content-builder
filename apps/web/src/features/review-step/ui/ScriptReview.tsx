import type { Step } from "@/shared/api";
import { useFileText } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Button, InfoTip, Label, Stat, Stats } from "@/shared/ui";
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
    <div className="grid gap-3">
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
        <div className="grid gap-1.5">
          <Label asChild>
            <span>Джерела</span>
          </Label>
          {a.refs.map((ref) => {
            const read = a.refsRead?.some((u) => u.startsWith(ref.url)) ?? false;
            return (
              <div
                className={cn(
                  "bg-sunken flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md border-l-2 p-2 text-xs",
                  read ? "border-l-primary" : "border-l-warning",
                )}
                key={ref.url}
              >
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  title={ref.url}
                  className="text-primary max-w-full truncate hover:underline"
                >
                  {ref.url}
                </a>
                {ref.note && <i className="text-muted-foreground">{ref.note}</i>}
                {/* Прочитане й непрочитане розрізняються за слідом виклику
                    WebFetch у журналі, а не за обіцянкою в промпті. */}
                <Badge variant={read ? "default" : "warning"} className="ml-auto">
                  {read ? "прочитано" : "не відкрито"}
                </Badge>
              </div>
            );
          })}
        </div>
      )}

      {(a.sources?.length ?? 0) > 0 && (
        <div className="grid gap-1.5">
          <div className="flex items-center gap-1">
            <Label asChild>
              <span>Джерела зі сценарію</span>
            </Label>
            <InfoTip>
              Зрізані з тексту, щоб не поїхати в озвучку, — стануть в опис під таймкодами.
            </InfoTip>
          </div>
          {a.sources!.map((src, i) => (
            <div
              className="bg-sunken flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-md border-l-2 border-l-primary/40 p-2 text-xs"
              key={src.url}
            >
              <span className="text-muted-foreground tabular-nums">{i + 1}.</span>
              {src.title && <span className="min-w-0">{src.title}</span>}
              <a
                href={src.url}
                target="_blank"
                rel="noreferrer"
                title={src.url}
                className="text-primary max-w-full truncate hover:underline"
              >
                {src.url}
              </a>
            </div>
          ))}
        </div>
      )}

      {text && (
        <pre className="bg-sunken max-h-96 overflow-auto rounded-md border p-3 text-xs whitespace-pre-wrap">
          {text}
        </pre>
      )}

      <ContinueBar jobId={jobId} step={step} label="Годиться, далі">
        <span className="flex items-center gap-1">
          <Button variant="outline" disabled={retry.isPending} onClick={() => retry.mutate("script")}>
            {a.manual ? "Переміряти" : "Переписати"}
          </Button>
          <InfoTip>
            {a.manual
              ? "Ваш текст. Правте файл руками — «Переміряти» перечитає його з диска й перерахує довжину."
              : "Файл можна правити руками — далі береться те, що на диску."}
          </InfoTip>
        </span>
      </ContinueBar>
    </div>
  );
}
