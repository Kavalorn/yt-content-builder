import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon, ChevronRightIcon, FileTextIcon } from "lucide-react";
import type { Step } from "@/shared/api";
import { fetchText, useFileText } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Button, ErrorNote, InfoTip, Label, Stat, Stats } from "@/shared/ui";
import { useFixScript, useRetryStep, useReviewScript } from "@/entities/job";
import { FindSourcesToggle } from "@/entities/settings";
import { artifactsOf, type ScriptArtifacts } from "../model/artifacts";
import { ContinueBar } from "./ContinueBar";
import { ReviewButton, ScriptCritique } from "./ScriptCritique";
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
 *
 * «Оцінити» — модель читає текст як редактор ролика для каналу; за вибраними
 * зауваженнями вона ж і переписує, поки крок чекає. Поки переписує, текст не
 * правиться і «далі» не тиснеться: інакше в озвучку пішов би старий.
 */
export function ScriptReview({ jobId, step }: { jobId: string; step: Step }) {
  const a = artifactsOf<ScriptArtifacts>(step);
  const { data: text } = useFileText(a.scriptPath);
  const retry = useRetryStep(jobId);
  const review = useReviewScript(jobId);
  const fix = useFixScript(jobId);
  /** Текст, який зараз правлять. `null` — не правлять. */
  const [draft, setDraft] = useState<string | null>(null);
  const waiting = step.status === "waiting" && Boolean(a.scriptPath);
  const editable = waiting && !fix.isPending;
  const dirty = draft !== null && editable;
  const modelBusy = review.isPending || fix.isPending;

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

      {!a.manual && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Label asChild>
            <span>Матеріал</span>
          </Label>
          {a.material && (
            <span className="text-muted-foreground text-xs tabular-nums">
              {a.material.chars.toLocaleString("uk-UA")} знаків на сценарій у{" "}
              {a.material.needed.toLocaleString("uk-UA")}
              {Boolean(a.material.retold) && ` · чуже відео: ${a.material.retold!.toLocaleString("uk-UA")}`}
            </span>
          )}
          {a.material?.thin && <Badge variant="warning">замало</Badge>}
          <span className="ml-auto flex items-center gap-1">
            <FindSourcesToggle />
            <InfoTip side="left">
              <p>
                Тексту в посиланнях і дослідженні проти довжини сценарію. Менше ніж півтора сценарію —
                «замало»: тоді модель розтягує текст на довжину.
              </p>
              <p>
                Субтитри чужого відео сюди не входять: це переказ. Модель бере з нього тему й те, що вже сказано,
                а факти звіряє з першоджерелами.
              </p>
              <p>
                Авто — у такому разі модель сама шукає два-три першоджерела й пише й з них. Вручну — лише з
                того, що дали.
              </p>
              <p>Перемикач один на всі задачі; «Переписати» піде вже з ним.</p>
            </InfoTip>
          </span>
        </div>
      )}

      {a.research && (
        <div className="grid gap-1.5">
          <Label asChild>
            <span>Дослідження</span>
          </Label>
          <div
            className={cn(
              "bg-sunken flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border-l-2 p-2 text-xs",
              a.research.read ? "border-l-primary" : "border-l-warning",
            )}
          >
            <FileTextIcon className="text-primary size-3.5 shrink-0" />
            <span className="min-w-0 truncate" title={a.research.name}>
              {a.research.name}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {a.research.chars.toLocaleString("uk-UA")} знаків
            </span>
            <Badge variant={a.research.read ? "default" : "warning"} className="ml-auto">
              {a.research.read ? "прочитано" : "не відкрито"}
            </Badge>
          </div>
        </div>
      )}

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

      {(a.refsFound?.length ?? 0) > 0 && (
        <div className="grid gap-1.5">
          <div className="flex items-center gap-1">
            <Label asChild>
              <span>Добрані джерела</span>
            </Label>
            <InfoTip>Сторінки, яких не було в референсах: модель знайшла й прочитала їх сама.</InfoTip>
          </div>
          {a.refsFound!.map((url) => (
            <div
              className="bg-sunken flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md border-l-2 border-l-primary/40 p-2 text-xs"
              key={url}
            >
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                title={url}
                className="text-primary max-w-full truncate hover:underline"
              >
                {url}
              </a>
            </div>
          ))}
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
          actions={
            <ReviewButton
              pending={review.isPending}
              disabled={modelBusy || dirty}
              onClick={() => review.mutate()}
            />
          }
        />
      )}

      <ErrorNote error={review.error ?? fix.error} />

      {a.review && text !== undefined && a.scriptPath && (
        <ScriptCritique
          key={`${a.review.at}-${a.review.fixedAt ?? 0}`}
          jobId={jobId}
          review={a.review}
          text={text}
          scriptPath={a.scriptPath}
          beforeFixPath={a.beforeFixPath}
          waiting={waiting}
          locked={modelBusy || dirty}
          fixing={fix.isPending}
          onFix={(issues) =>
            fix.mutate({
              issues,
              paths: [a.scriptPath!, ...(a.beforeFixPath ? [a.beforeFixPath] : [])],
            })
          }
        />
      )}

      {a.sceneNotesPath && <SceneNotes step={step} path={a.sceneNotesPath} sections={a.sceneNotesSections} />}

      <ContinueBar
        jobId={jobId}
        step={step}
        label="Годиться, далі"
        blocked={
          dirty
            ? "спершу збережіть або скасуйте правку тексту"
            : fix.isPending
              ? "модель переписує текст"
              : undefined
        }
      >
        <span className="flex items-center gap-1">
          <Button
            variant="outline"
            disabled={retry.isPending || dirty || modelBusy}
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

/**
 * Опис сцен — що показати в кожному блоці й на яких фактах. Його написала
 * модель разом із текстом, і з нього крок «Сцени» будує картинку. Згорнутий:
 * головне в картці — текст.
 *
 * Файл читається заново після кожного прогону кроку: «Переписати» кладе новий
 * опис туди ж, де лежав старий.
 */
function SceneNotes({ step, path, sections }: { step: Step; path: string; sections?: number }) {
  const [open, setOpen] = useState(false);
  const notes = useQuery({
    queryKey: ["file", path, step.finished_at],
    queryFn: () => fetchText(path),
    enabled: open,
    staleTime: Infinity,
    retry: false,
  });

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="hover:text-foreground flex items-center gap-1"
          onClick={() => setOpen((was) => !was)}
        >
          {open ? <ChevronDownIcon className="size-3.5" /> : <ChevronRightIcon className="size-3.5" />}
          <Label asChild>
            <span>Опис сцен</span>
          </Label>
        </button>
        <InfoTip>
          <p>
            Модель написала його разом із текстом: що показати в кожному блоці, точні цифри, імена й
            цитати з джерел. З нього крок «Сцени» будує картинку; начитка при цьому важить більше.
          </p>
          <p>Немає опису — сцени будуються з самої начитки.</p>
        </InfoTip>
        {sections !== undefined && (
          <span className="text-muted-foreground ml-auto text-xs tabular-nums">розділів: {sections}</span>
        )}
      </div>
      {open && notes.data !== undefined && (
        <pre className="bg-sunken max-h-96 overflow-auto rounded-md border p-3 text-xs whitespace-pre-wrap">
          {notes.data}
        </pre>
      )}
      {open && notes.error && <span className="text-destructive text-xs">{notes.error.message}</span>}
    </div>
  );
}
