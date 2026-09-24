import { RefreshCwIcon } from "lucide-react";
import { Button, ErrorNote, InfoTip, Progress } from "@/shared/ui";
import { cn, fmt, useNow } from "@/shared/lib";
import type { TrendBoard } from "@/shared/api";
import { useSweepTrends } from "@/entities/trend";

/**
 * Коли ми востаннє дивились на нішу — одним рядком у шапці дошки.
 *
 * Ціна обходу написана на самій кнопці, ДО натискання: обхід витрачає ту саму
 * добову квоту, з якої йде публікація, і «оновити» не має бути кнопкою з
 * невідомими наслідками. Скільки квоти лишилось — у підказці тієї ж кнопки:
 * питання «чи вистачить» виникає тоді ж, коли й «скільки коштує».
 *
 * Вік даних тут не для порядку. Швидкість набору рахується з різниці двох
 * обходів, тож дошка, яку не обходили тиждень, показує вчорашню правду з
 * учорашніми числами — і мовчати про це не можна.
 */
export function SweepBar({ board, className }: { board: TrendBoard; className?: string }) {
  const sweep = useSweepTrends();
  const { sweep: state, quota } = board;

  // Годинник іде тільки поки є що рахувати: під час обходу — секунди роботи,
  // у спокої — вік останнього й час до наступного.
  const now = useNow(true, state.running ? 1000 : 30_000);

  const percent = state.total ? Math.round((state.done / state.total) * 100) : 0;
  const finished = state.last?.finished_at ?? null;

  return (
    <div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1", className)}>
      {state.running ? (
        <span className="text-primary flex min-w-0 items-center gap-2 text-xs">
          <Progress value={percent} className="h-1.5 w-20 shrink-0" />
          <span className="truncate">
            {state.done} з {state.total}
            {state.channel && ` · ${state.channel}`} · {fmt.stopwatch(now - state.startedAt)}
          </span>
        </span>
      ) : (
        <span
          className="text-muted-foreground flex flex-wrap items-center gap-x-1 text-xs"
          title={finished ? fmt.stamp(finished) : undefined}
        >
          {finished ? `оновлено ${ago(now - finished)}` : "обходу ще не було"}
          {finished && state.last && state.last.fresh > 0 && ` · +${state.last.fresh} нових`}
          {" · "}
          {state.nextAt === null ? (
            <>
              лише вручну
              <InfoTip>Самі обходи вмикає trends.sweepHours у config.json.</InfoTip>
            </>
          ) : state.nextAt <= now ? (
            "наступне — незабаром"
          ) : (
            `наступне о ${fmt.hhmm(state.nextAt)}`
          )}
        </span>
      )}

      {!state.running && !state.affordable && state.cost > 0 && (
        <span className="text-warning flex items-center gap-1 text-xs">
          квоти бракує
          <InfoTip>
            Обхід забере {state.cost} од., а лишок квоти ({fmt.whole(quota.left)}) бережеться під
            публікацію готового відео.
          </InfoTip>
        </span>
      )}

      {!state.running && state.last?.error && (
        <span className="text-warning flex items-center gap-1 text-xs">
          минулий обхід — з помилками
          <InfoTip>{state.last.error}</InfoTip>
        </span>
      )}

      <Button
        size="sm"
        variant="outline"
        className="ml-auto"
        disabled={state.running || sweep.isPending || !state.affordable || state.cost === 0}
        title={
          state.cost === 0
            ? "спершу додайте канали"
            : `забере ${state.cost} од. квоти · лишилось ${fmt.whole(quota.left)} з ${fmt.whole(quota.limit)}`
        }
        onClick={() => sweep.mutate()}
      >
        <RefreshCwIcon className={cn(state.running && "animate-spin")} />
        Оновити
        {state.cost > 0 && <span className="text-muted-foreground">{state.cost} од.</span>}
      </Button>

      {sweep.error && (
        <div className="basis-full">
          <ErrorNote error={sweep.error} />
        </div>
      )}
    </div>
  );
}

/** «щойно», «3 год тому», «вчора», «4 дн. тому». */
function ago(ms: number): string {
  const hours = ms / 3_600_000;
  if (hours < 1) return "щойно";
  const age = fmt.age(hours);
  return age === "вчора" ? age : `${age} тому`;
}
