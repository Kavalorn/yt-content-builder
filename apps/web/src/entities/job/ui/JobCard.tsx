import Link from "next/link";
import { ExternalLinkIcon, ImageOffIcon } from "lucide-react";
import type { JobSummary } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Card, Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui";
import { StepDot, STEP_TITLES, stepStatusLabel } from "@/entities/step";
import { jobStatusLabel, laneLabel } from "../model/status";
import { publishLine, type PublishTone } from "../model/publish";

/**
 * Картка в списку задач.
 *
 * Раніше тут були назва, стан і вісім крапок — усе, що оркестратор знає про
 * СЕБЕ, і нічого про відео. Тому відрізнити задачу від задачі можна було лише
 * читанням назви, а на головне питання — «воно вже на каналі?» — список не
 * відповідав узагалі: доводилось відкривати кожну.
 *
 * Тепер картка показує саме відео: мініатюру, з якою воно вийде, довжину,
 * стан на YouTube і те, коли публікації чекати. Крапки лишились, але з ролі
 * єдиного змісту перейшли в роль підпису — де саме зараз конвеєр.
 *
 * Уся картка — одна ціль для кліку (посилання розтягнуте псевдоелементом), а
 * поверх неї лежить рівно одне справжнє посилання: на відео в YouTube. Тому це
 * `article` з посиланням усередині, а не саме посилання: посилання в посилання
 * не вкладають.
 *
 * Назва веде на адресу задачі, а не смикає обробник: `/jobs/<id>` можна
 * відкрити в сусідній вкладці середньою кнопкою — а саме так і дивляться два
 * прогони поруч.
 *
 * Слово «помилка» — єдине місце картки, під яким сховано текст: він буває на
 * двадцять рядків лінта, і рядком у картці з нього не вийшло б нічого, крім
 * каші. Підказка ж відповідає на питання «яка саме» там, де воно виникає, — і
 * не вимагає відкривати задачу заради одного речення.
 */

const TONE: Record<PublishTone, string> = {
  "on-air": "text-primary",
  planned: "text-warning",
  waiting: "text-warning",
  idle: "text-muted-foreground",
  bad: "text-destructive",
};

export function JobCard({ job }: { job: JobSummary }) {
  const line = publishLine(job);

  // Що з конвеєром просто зараз: працює важливіше за те, що чекає людину, а
  // обидва — важливіші за мовчазне «у черзі».
  const busy =
    job.steps.find((s) => s.status === "running") ??
    job.steps.find((s) => s.status === "waiting" || s.status === "awaiting_input") ??
    job.steps.find((s) => s.status === "failed");

  /*
   * Місце в черзі витісняє мітку кроку, а не додається до неї.
   *
   * Поки задача стоїть, крок під нею не робиться, і показувати «Рендер —
   * очікує» на відео, перед яким ще двоє, означає обіцяти роботу, якої зараз
   * немає. Номер відповідає на справжнє питання — скільки чекати.
   */
  const place = job.queue && job.queue.place > 0 ? job.queue : null;

  const seconds = job.durationSec ?? job.target_sec;

  /*
   * Текст зриву. У кроці він точніший — це те, на чому обірвалась саме ця
   * робота; у задачі лежить те саме, але вже переказане чергою, тож він тут
   * запасний. Кроки списку несуть `error` тільки в тому, що впав.
   */
  const failure = (step?: { error: string | null }) => step?.error ?? job.error ?? null;

  /**
   * Слово, під яким лежить текст зриву.
   *
   * Обгортка потрібна не лише заради підказки: усю картку накриває розтягнуте
   * посилання на задачу (`after:inset-0`), і без власного шару наведення сюди
   * просто не доходить — його ловить посилання.
   */
  const withReason = (word: string, reason: string | null) =>
    reason ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="relative z-10 cursor-help underline decoration-dotted underline-offset-2"
            onClick={(e) => e.preventDefault()}
          >
            {word}
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-h-64 max-w-sm overflow-y-auto font-mono text-[11px] leading-relaxed break-words whitespace-pre-wrap">
          {reason}
        </TooltipContent>
      </Tooltip>
    ) : (
      word
    );

  return (
    <Card className="group relative gap-0 overflow-hidden py-0 transition-colors hover:border-primary/40">
      <div className="bg-sunken relative aspect-video w-full">
        {job.thumb ? (
          <img
            src={`${fileUrl(job.thumb)}&v=${job.thumbAt}`}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <span className="text-muted-foreground flex size-full items-center justify-center gap-2 text-xs">
            <ImageOffIcon className="size-4" />
            мініатюри ще немає
          </span>
        )}

        <span className="absolute inset-x-2 top-2 flex items-center gap-1.5">
          {place ? (
            <Badge variant="secondary" className="gap-1.5 backdrop-blur">
              <b className="text-primary">{place.place}</b>
              {laneLabel(place.lane)}
            </Badge>
          ) : (
            busy && (
              <Badge variant="secondary" className="gap-1.5 backdrop-blur">
                <StepDot status={busy.status} className="size-2" />
                {STEP_TITLES[busy.key]}
                <i
                  className={cn(
                    "not-italic",
                    busy.status === "failed" ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {busy.status === "failed"
                    ? withReason(stepStatusLabel(busy.status), failure(busy))
                    : stepStatusLabel(busy.status)}
                </i>
              </Badge>
            )
          )}
        </span>

        <span
          className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-xs tabular-nums backdrop-blur"
          title={job.durationSec ? "фактична довжина" : "ціль"}
        >
          {job.durationSec ? fmt.clock(seconds) : `~${fmt.clock(seconds)}`}
        </span>

        {job.publish.url && (
          <a
            className="text-primary absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-xs backdrop-blur hover:underline"
            href={job.publish.url}
            target="_blank"
            rel="noreferrer"
            title="відкрити на YouTube"
          >
            YouTube <ExternalLinkIcon className="size-3" />
          </a>
        )}
      </div>

      <div className="flex flex-col gap-1.5 p-3">
        <Link
          className="line-clamp-2 text-sm leading-snug font-medium after:absolute after:inset-0 hover:text-primary"
          href={`/jobs/${job.id}`}
        >
          {job.title}
        </Link>

        <span className={cn("flex flex-wrap items-baseline gap-x-1.5 text-xs", TONE[line.tone])}>
          <b className="font-medium">{line.label}</b>
          {line.hint && (
            <i className={cn("not-italic", line.flaw ? "text-destructive" : "text-muted-foreground")}>
              {line.hint}
            </i>
          )}
        </span>

        <span className="text-muted-foreground flex flex-wrap items-baseline gap-x-1.5 text-xs">
          <span className={cn(job.status === "failed" && "text-destructive")}>
            {job.status === "failed"
              ? withReason(jobStatusLabel(job.status), failure())
              : job.startAt
                ? `${jobStatusLabel(job.status)} на ${fmt.stamp(job.startAt)}`
                : jobStatusLabel(job.status)}
          </span>
          <span>· {fmt.day(job.created_at)}</span>
          {job.cost_usd > 0 && <span>· {fmt.money(job.cost_usd)}</span>}
        </span>

        <span className="mt-1 flex gap-1">
          {job.steps.map((step) => (
            <StepDot
              key={step.key}
              status={step.status}
              className="size-1.5"
              title={`${STEP_TITLES[step.key]} — ${stepStatusLabel(step.status)}`}
            />
          ))}
        </span>
      </div>
    </Card>
  );
}
