import { useState } from "react";
import type { Step } from "@/shared/api";
import { useFileText } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Button, InfoTip, Label, Stat, Stats } from "@/shared/ui";
import { useRetryStep } from "@/entities/job";
import { artifactsOf, type ScriptArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { ScriptEditor } from "./ScriptEditor";

/**
 * Сценарій перед озвучкою.
 *
 * Відхилення від цілі показується у відсотках, бо саме воно вирішує, чи варто
 * переписувати: озвучка двадцятихвилинного тексту — вісімдесят хвилин на
 * відеокарті, і дізнатись про перебір після неї дорого.
 *
 * Текст правиться просто тут, поки крок чекає «далі»: збережене лягає у файл і
 * міряється тим самим чанкером. Для свого тексту переписувати нема кому, тож
 * замість «Переписати» — «Переміряти»: перечитати файл із диска.
 */
export function ScriptReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<ScriptArtifacts>(step);
  const { data: text } = useFileText(a.scriptPath);
  const retry = useRetryStep(jobId);
  /** Текст, який зараз правлять. `null` — не правлять. */
  const [draft, setDraft] = useState<string | null>(null);
  const editable = step.status === "waiting" && Boolean(a.scriptPath);
  const dirty = draft !== null && editable;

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
            const failed = read ? null : (a.refsFailed?.find((f) => f.url === ref.url) ?? null);
            return (
              <div
                className={cn(
                  "bg-sunken flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md border-l-2 p-2 text-xs",
                  read ? "border-l-primary" : failed ? "border-l-destructive" : "border-l-warning",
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
                {/* Прочитане — за результатом WebFetch, а не за самим викликом:
                    404 чи порожня оболонка JavaScript — теж виклик. */}
                <Badge
                  variant={read ? "default" : failed ? "destructive" : "warning"}
                  className="ml-auto"
                  title={failed?.why}
                >
                  {read ? "прочитано" : failed ? "не прочиталось" : "не відкрито"}
                </Badge>
                {failed && <span className="text-muted-foreground basis-full">{failed.why}</span>}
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

      {text !== undefined && a.scriptPath && (
        <ScriptEditor
          jobId={jobId}
          path={a.scriptPath}
          text={text}
          editable={editable}
          draft={editable ? draft : null}
          onDraft={setDraft}
        />
      )}

      <ContinueBar
        jobId={jobId}
        step={step}
        label="Годиться, далі"
        blocked={dirty ? "спершу збережіть або скасуйте правку тексту" : undefined}
      >
        <span className="flex items-center gap-1">
          <Button
            variant="outline"
            disabled={retry.isPending || dirty}
            onClick={() => retry.mutate("script")}
          >
            {a.manual ? "Переміряти" : "Переписати"}
          </Button>
          <InfoTip>
            {a.manual
              ? "Ваш текст. «Переміряти» перечитає файл із диска й перерахує довжину."
              : "«Переписати» — модель напише текст заново, і правки пропадуть. Дрібне краще виправити кнопкою «Правити»."}
          </InfoTip>
        </span>
      </ContinueBar>
    </div>
  );
}
