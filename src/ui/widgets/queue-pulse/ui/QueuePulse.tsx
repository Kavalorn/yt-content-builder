import { useState } from "react";
import type { Pulse } from "@/shared/api";
import { cn, fmt, useNow } from "@/shared/lib";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Progress,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/ui";
import { etaLabel, headline, ranMs, tabTitle, usePulse, type Headline } from "@/entities/pulse";
import { STEP_TITLES } from "@/entities/step";
import { useTabTitle } from "../lib/use-tab-title";
import { PulseBoard } from "./PulseBoard";

/**
 * Що робиться просто зараз — у шапці, трьома рівнями докладності.
 *
 * Слот один на весь сервер, тож стан машини — це один рядок, і потрібен він на
 * кожному екрані, а не лише в списку задач. Досі його не було ніде: щоб
 * дізнатись, чи ще йде рендер, доводилось відкрити задачу й знайти крок.
 *
 * Три рівні — це три різні питання, і кожне має свою ціну уваги. ЗНАЧОК
 * відповідає «зайнято чи ні» з відстані метра й не забирає нічого. ПІДКАЗКА
 * при наведенні — «чим саме, скільки вже й доки»: рівно те, заради чого раніше
 * перемикали вкладку. ВІКНО при натисканні — «в якому порядку піде решта й о
 * котрій звільниться»; це питання виникає раз на вечір, і рядком у шапці на
 * нього не відповісти.
 *
 * Лічильник тікає у вкладці від мітки часу, а не приходить готовим числом:
 * сервер опитується раз на дві секунди, і без власного годинника секунди
 * стрибали б через одну.
 */
export function QueuePulse() {
  const [open, setOpen] = useState(false);
  const { data, dataUpdatedAt } = usePulse();

  const running = Boolean(data?.running?.step?.startedAt);
  const now = useNow(running) + skew(data?.now, dataUpdatedAt);

  const head = headline(data, now);
  useTabTitle(tabTitle(head));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <button
              type="button"
              className={cn(
                "relative flex items-center gap-2 overflow-hidden rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                head.tone === "run" && "border-primary/30 bg-primary/10",
                head.tone === "you" && "border-warning/40 bg-warning/10",
                head.tone === "idle" &&
                  "border-border/60 text-muted-foreground hover:text-foreground",
              )}
              aria-label="черга й час"
            >
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  head.tone === "run" && "bg-primary animate-pulse shadow-[0_0_8px_var(--primary)]",
                  head.tone === "you" && "bg-warning",
                  head.tone === "idle" && "bg-muted-foreground/40",
                )}
              />

              <span className="font-medium">{head.label}</span>

              {head.note && (
                <i className="text-muted-foreground hidden not-italic sm:inline">{head.note}</i>
              )}

              {head.ranMs !== null && (
                <span
                  className={cn(
                    "font-mono tabular-nums",
                    head.over ? "text-warning" : "text-primary",
                  )}
                >
                  {fmt.stopwatch(head.ranMs)}
                </span>
              )}

              {head.expectedSec ? (
                <i className="text-muted-foreground hidden not-italic lg:inline">
                  / ~{fmt.span(head.expectedSec)}
                </i>
              ) : null}

              {head.waiting > 0 && (
                <span className="bg-secondary text-secondary-foreground rounded px-1 tabular-nums">
                  +{head.waiting}
                </span>
              )}

              {head.blocked > 0 && head.tone !== "you" && (
                <span className="bg-warning/20 text-warning rounded px-1 tabular-nums">
                  {head.blocked}
                </span>
              )}

              {/* Смужка пройденого — тонка нитка по низу значка. Окремого рядка
                  вона не варта, а «дванадцять хвилин із двадцяти пʼяти» очима
                  рахувати довше, ніж бачити. */}
              {head.progress !== null && (
                <span
                  className={cn(
                    "absolute inset-x-0 bottom-0 h-px transition-[width] duration-500",
                    head.over ? "bg-warning" : "bg-primary",
                  )}
                  style={{ width: `${Math.round(head.progress * 100)}%` }}
                />
              )}
            </button>
          </DialogTrigger>
        </TooltipTrigger>

        <TooltipContent className="w-72 max-w-none p-3">
          <Tip head={head} now={now} pulse={data} />
        </TooltipContent>
      </Tooltip>

      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Черга</DialogTitle>
          <DialogDescription>
            Працює завжди одна задача — решта стоїть, і час старту кожної це враховує.
          </DialogDescription>
        </DialogHeader>

        {data && <PulseBoard pulse={data} now={now} onLeave={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Другий рівень: чим зайнято, скільки вже йде й коли звільниться.
 *
 * Тут з'являється те, чого немає у значку, — назва відео й час закінчення.
 * Назва відповідає на «чиє це», час — на «чи встигну зробити щось інше»;
 * обидва задовгі для шапки й задрібні для окремого вікна.
 */
function Tip({ head, now, pulse }: { head: Headline; now: number; pulse: Pulse | undefined }) {
  const run = pulse?.running ?? null;
  const step = run?.step;
  const ran = ranMs(run, now);

  return (
    <div className="grid gap-2">
      {run && step ? (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <b className="font-medium">{STEP_TITLES[step.key]}</b>
            <span
              className={cn("font-mono tabular-nums", head.over ? "text-warning" : "text-primary")}
            >
              {ran !== null && fmt.stopwatch(ran)}
              {step.expectedSec ? (
                <i className="opacity-60"> / ~{fmt.span(step.expectedSec)}</i>
              ) : null}
            </span>
          </div>

          {head.progress !== null && (
            <Progress className="h-1" value={Math.round(head.progress * 100)} />
          )}

          <p className="text-muted-foreground line-clamp-2 leading-snug">{run.title}</p>

          <p className="text-muted-foreground">
            {run.leftSec !== null && <>лишилось ~{fmt.span(run.leftSec)}</>}
            {run.etaAt && <> · буде {etaLabel(run.etaAt, now)}</>}
            {step.runs === 0 && <> · цей крок ще не міряли</>}
          </p>
        </>
      ) : head.tone === "you" ? (
        <p>Конвеєр стоїть: рішення чекають {head.blocked}.</p>
      ) : (
        <p className="text-muted-foreground">Нічого не працює — черга порожня.</p>
      )}

      {(head.waiting > 0 || head.blocked > 0) && (
        <div className="text-muted-foreground border-t pt-2">
          {head.waiting > 0 && (
            <p>
              у черзі ще {head.waiting}
              {head.totalLeftSec !== null && <> · разом ~{fmt.span(head.totalLeftSec)}</>}
              {head.etaAt && <> · звільниться {etaLabel(head.etaAt, now)}</>}
            </p>
          )}
          {head.blocked > 0 && head.tone !== "you" && (
            <p className="text-warning">{head.blocked} чекає вашого рішення</p>
          )}
        </div>
      )}

      <p className="text-muted-foreground/70 border-t pt-2">натисніть — уся черга</p>
    </div>
  );
}

/**
 * Розбіжність годинників вкладки й сервера.
 *
 * Зазвичай це та сама машина й нуль, але вкладку відкривають і з ноутбука в
 * сусідній кімнаті, а мітка початку кроку — час СЕРВЕРА. Різниця в хвилину
 * перетворила б щойно початий рендер на годинний.
 *
 * Рахується від часу ПРИЙОМУ відповіді, а не від `Date.now()` при малюванні:
 * друге змінюється щоразу, і поправка разом із ним — лічильник смикався б на
 * секунду назад від кожного зайвого перемальовування.
 */
const skew = (serverNow: number | undefined, receivedAt: number) =>
  serverNow && receivedAt ? serverNow - receivedAt : 0;
