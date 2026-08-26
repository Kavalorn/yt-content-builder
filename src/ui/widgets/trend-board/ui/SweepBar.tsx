import { RefreshCwIcon } from "lucide-react";
import { Button, ErrorNote, Note, Progress } from "@/shared/ui";
import { cn, fmt, useNow } from "@/shared/lib";
import type { TrendBoard } from "@/shared/api";
import { useSweepTrends } from "@/entities/trend";

/**
 * Коли ми востаннє дивились на нішу — і чого це коштувало.
 *
 * Ціна показується ДО натискання, а не після, і це головне в цій смужці. Обхід
 * витрачає ту саму добову квоту, з якої йде публікація: одиниць на нього
 * потрібно мало, але людина має бачити скільки саме, перш ніж натиснути, —
 * інакше «оновити» стає кнопкою з невідомими наслідками.
 *
 * Дата останнього обходу тут не для порядку. Швидкість набору рахується з
 * різниці двох обходів, тож дошка, яку не обходили тиждень, показує вчорашню
 * правду з учорашніми числами — і мовчати про це не можна.
 */
export function SweepBar({ board }: { board: TrendBoard }) {
  const sweep = useSweepTrends();
  const { sweep: state } = board;

  // Годинник іде тільки поки є що рахувати: під час обходу — секунди роботи,
  // у спокої — час до наступного автоматичного.
  const now = useNow(state.running || state.nextAt !== null, state.running ? 1000 : 30_000);

  const percent = state.total ? Math.round((state.done / state.total) * 100) : 0;

  return (
    <div className="grid gap-2 rounded-lg border bg-sunken px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <b className="text-sm">Обхід ніші</b>

        <span className="text-muted-foreground text-xs">
          {board.channels.filter((c) => c.enabled).length} каналів · {state.cost} одиниць квоти
        </span>

        {state.running ? (
          <span className="text-primary text-xs">
            іде: {state.done} з {state.total}
            {state.channel && ` — ${state.channel}`} · {fmt.stopwatch(now - state.startedAt)}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs">{lastLine(state)}</span>
        )}

        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          disabled={state.running || sweep.isPending || !state.affordable || state.cost === 0}
          title={
            state.cost === 0
              ? "спершу додайте канали"
              : state.affordable
                ? `забере ${state.cost} одиниць квоти`
                : "лишок квоти бережеться під публікацію"
          }
          onClick={() => sweep.mutate()}
        >
          <RefreshCwIcon className={cn(state.running && "animate-spin")} />
          Обійти зараз
        </Button>
      </div>

      {state.running && <Progress value={percent} className="h-1.5" />}

      <Note className="text-xs">
        {state.nextAt === null
          ? "Автоматичного обходу немає — увімкніть trends.sweepHours у config.json."
          : state.nextAt <= now
            ? "Автоматичний обхід піде найближчим часом."
            : `Сам піде о ${fmt.hhmm(state.nextAt)} — через ${fmt.span((state.nextAt - now) / 1000)}.`}
        {!state.affordable &&
          " Зараз не піде: лишок квоти бережеться під публікацію готового відео."}
      </Note>

      {state.last?.error && (
        <Note className="text-warning text-xs">Минулого разу: {state.last.error}</Note>
      )}

      <ErrorNote error={sweep.error} />
    </div>
  );
}

function lastLine(state: TrendBoard["sweep"]): string {
  const last = state.last;
  if (!last?.finished_at) return "ще жодного обходу";

  const parts = [
    `востаннє ${fmt.stamp(last.finished_at)}`,
    `${last.channels} каналів`,
    `${last.videos} відео`,
  ];
  if (last.fresh > 0) parts.push(`${last.fresh} нових`);
  parts.push(`${last.units} одиниць`);

  return parts.join(" · ");
}
