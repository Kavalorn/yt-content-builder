import { useEffect, useState } from "react";
import { ChevronRightIcon, GaugeIcon, PencilIcon, RefreshCwIcon, XIcon } from "lucide-react";
import type { UsagePanel, UsageWindowView } from "@/shared/api";
import { cn, fmt, useNow } from "@/shared/lib";
import { Button, ErrorNote, InfoTip, Input } from "@/shared/ui";
import { useRefreshClaudeUsage, useSetSubscriptionEnds, useUsagePanel } from "@/entities/usage";

const OPEN_KEY = "ycb.usageDock.open";
/** Від цієї ширини панель стає поряд зі сторінкою (1500 px), а не поверх неї. */
const ROOMY = "(min-width: 1900px)";
const DAY_MS = 86_400_000;

/**
 * Розгорнута чи ні — зручність вкладки: пам'ятаємо, а без сховища вирішує
 * ширина вікна. Рама малюється й на сервері, де нема ні сховища, ні вікна, —
 * тож до монтування стан невідомий (`null`) і панелі не видно: інакше перша
 * розмітка розійшлася б із серверною.
 */
function useDockOpen() {
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(OPEN_KEY);
    } catch {
      // приватне вікно
    }
    setOpen(saved !== null ? saved === "1" : window.matchMedia(ROOMY).matches);
  }, []);
  const set = (next: boolean) => {
    setOpen(next);
    try {
      localStorage.setItem(OPEN_KEY, next ? "1" : "0");
    } catch {
      // приватне вікно
    }
  };
  return [open, set] as const;
}

/**
 * Приладова панель справа, поза потоком сторінки: баланс OpenRouter, ліміти
 * підписки Claude (5 годин і тиждень) і дата кінця підписки.
 *
 * Прилипає до правого краю поверх усього. На широкому вікні стоїть у полі
 * поряд зі сторінкою; на вузькому згортається в язичок, щоб не закривати
 * вміст, і розгортається кліком.
 */
export function UsageDock() {
  const { data } = useUsagePanel();
  const [open, setOpen] = useDockOpen();

  if (open === null) return null;
  if (!open) {
    const five = data?.claude.fiveHour;
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="баланс і ліміти"
        className="bg-card/90 hover:border-primary/50 fixed top-[76px] right-3 z-20 flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs shadow-lg backdrop-blur-md transition-colors"
      >
        <GaugeIcon className="text-primary size-4" />
        {five && <span className={cn("font-mono tabular-nums", tone(five, data?.claude.status))}>{percent(five)}</span>}
      </button>
    );
  }

  return (
    <aside
      aria-label="Баланс і ліміти"
      className="bg-card/90 fixed top-[76px] right-3 z-20 grid w-52 grid-cols-1 gap-3 rounded-2xl border p-3 text-xs shadow-lg backdrop-blur-md"
    >
      <button
        type="button"
        onClick={() => setOpen(false)}
        title="згорнути"
        className="text-muted-foreground hover:text-foreground absolute top-2 right-2 p-0.5"
      >
        <ChevronRightIcon className="size-4" />
      </button>

      <OpenRouterBlock value={data?.openrouter} />
      <div className="bg-border h-px" />
      {data ? <ClaudeBlock claude={data.claude} /> : <span className="text-muted-foreground">завантажую…</span>}
    </aside>
  );
}

function OpenRouterBlock({ value }: { value: UsagePanel["openrouter"] | undefined }) {
  return (
    <div className="grid gap-0.5 pr-5">
      <div className="text-muted-foreground flex items-center gap-1">
        OpenRouter
        <InfoTip>
          Баланс рахунку: поповнено мінус витрачено. «Сьогодні» — витрати цього ключа з півночі UTC.
        </InfoTip>
      </div>
      {value === undefined ? (
        <span className="text-muted-foreground">…</span>
      ) : value === null ? (
        <span className="text-muted-foreground">немає ключа</span>
      ) : "error" in value ? (
        <span className="text-destructive">{value.error}</span>
      ) : (
        <>
          <span className="font-mono text-lg leading-tight font-semibold tabular-nums">
            ${value.balance.toFixed(2)}
          </span>
          {value.today !== null && (
            <span className="text-muted-foreground font-mono tabular-nums">
              сьогодні ${value.today < 0.01 && value.today > 0 ? value.today.toFixed(3) : value.today.toFixed(2)}
            </span>
          )}
        </>
      )}
    </div>
  );
}

function ClaudeBlock({ claude }: { claude: UsagePanel["claude"] }) {
  const refresh = useRefreshClaudeUsage();
  const busy = refresh.isPending || claude.refreshing;
  // Час «оновлено … тому» йде сам, раз на хвилину.
  const now = useNow(true, 60_000);

  return (
    <div className="grid gap-2">
      <div className="text-muted-foreground flex items-center gap-1">
        {claude.plan ?? "Claude"}
        <InfoTip>
          Ліміти підписки приходять самі з кожним викликом Claude в роботі — тут останній знімок.
          Кнопка оновлення робить короткий виклик Haiku (кілька токенів підписки). Дату кінця
          підписки Claude Code не повідомляє — її вписують тут.
        </InfoTip>
        <button
          type="button"
          onClick={() => refresh.mutate()}
          disabled={busy}
          title="оновити — виклик Haiku, кілька токенів"
          className="hover:text-foreground ml-auto p-0.5 disabled:opacity-50"
        >
          <RefreshCwIcon className={cn("size-3.5", busy && "animate-spin")} />
        </button>
      </div>

      <WindowRow label="5 год" window={claude.fiveHour} status={claude.status} resets={fmt.hhmm} />
      <WindowRow label="тиждень" window={claude.sevenDay} status={claude.status} resets={weekday} />

      <span className="text-muted-foreground">
        {claude.observedAt
          ? `знімок ${ago(now - claude.observedAt)}`
          : "ще не було викликів — оновіть"}
      </span>
      <ErrorNote error={refresh.error} />

      <div className="bg-border h-px" />
      <SubscriptionRow ends={claude.subscriptionEnds} now={now} />
    </div>
  );
}

function WindowRow({
  label,
  window,
  status,
  resets,
}: {
  label: string;
  window: UsageWindowView | null;
  status: string | null;
  resets: (ts: number) => string;
}) {
  if (!window) {
    return (
      <div className="flex justify-between">
        <span>{label}</span>
        <span className="text-muted-foreground">—</span>
      </div>
    );
  }
  const share = Math.round(window.utilization * 100);
  return (
    <div className="grid gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <span>{label}</span>
        <span className="text-muted-foreground font-mono tabular-nums">
          <b className={cn("font-semibold", tone(window, status))}>{share}%</b>
          {window.reset ? " · скинуто" : ` · до ${resets(window.resetsAt)}`}
        </span>
      </div>
      <div className="bg-secondary ring-border/70 h-1.5 overflow-hidden rounded-full ring-1 ring-inset">
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", barTone(window, status))}
          style={{ width: `${Math.max(share, window.utilization > 0 ? 2 : 0)}%` }}
        />
      </div>
    </div>
  );
}

function SubscriptionRow({ ends, now }: { ends: string | null; now: number }) {
  const set = useSetSubscriptionEnds();
  const [editing, setEditing] = useState(false);

  if (editing || (!ends && set.isPending)) {
    return (
      <div className="grid gap-1">
        <span className="text-muted-foreground">підписка до</span>
        <div className="flex items-center gap-1">
          <Input
            type="date"
            autoFocus
            defaultValue={ends ?? ""}
            className="h-7 px-2 text-xs"
            onChange={(e) => {
              if (!e.target.value) return;
              set.mutate(e.target.value, { onSuccess: () => setEditing(false) });
            }}
          />
          <Button variant="ghost" size="icon-sm" title="скасувати" onClick={() => setEditing(false)}>
            <XIcon className="size-3.5" />
          </Button>
        </div>
        <ErrorNote error={set.error} />
      </div>
    );
  }

  if (!ends) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="text-muted-foreground hover:text-foreground text-left underline-offset-2 hover:underline"
      >
        вказати, до коли підписка
      </button>
    );
  }

  const left = daysLeft(ends, now);
  return (
    <div className="grid gap-0.5">
      <div className="flex items-center justify-between gap-2">
        <span>підписка</span>
        <span className="flex items-center gap-1">
          <b
            className={cn(
              "font-mono font-semibold tabular-nums",
              left <= 3 ? "text-amber-500" : "text-foreground",
            )}
          >
            {left < 0 ? "минула" : `${left} дн`}
          </b>
          <button
            type="button"
            onClick={() => setEditing(true)}
            title="змінити дату"
            className="text-muted-foreground hover:text-foreground p-0.5"
          >
            <PencilIcon className="size-3" />
          </button>
        </span>
      </div>
      <span className="text-muted-foreground">
        до {fmt.day(new Date(`${ends}T00:00:00`).getTime())}
      </span>
    </div>
  );
}

/** Колір частки: спокійно, увага, край. Відмова підписки — край, хоч би яка частка. */
const tone = (w: UsageWindowView, status: string | null | undefined) =>
  status === "rejected" && !w.reset
    ? "text-destructive"
    : w.utilization >= 0.9
      ? "text-destructive"
      : w.utilization >= 0.7
        ? "text-amber-500"
        : "text-foreground";

const barTone = (w: UsageWindowView, status: string | null) =>
  (status === "rejected" && !w.reset) || w.utilization >= 0.9
    ? "bg-destructive"
    : w.utilization >= 0.7
      ? "bg-amber-500"
      : "bg-primary";

const percent = (w: UsageWindowView) => `${Math.round(w.utilization * 100)}%`;

/** `пн, 03:00` — тижневе вікно скидається за кілька днів, і сама година без дня нічого не каже. */
const weekday = (ts: number) =>
  new Date(ts).toLocaleString("uk-UA", { weekday: "short", hour: "2-digit", minute: "2-digit" });

const ago = (ms: number) => (ms < 60_000 ? "щойно" : `${fmt.span(ms / 1000)} тому`);

/** Скільки днів до кінця дня `ends` за місцевим часом; мінус — уже минула. */
function daysLeft(ends: string, now: number): number {
  const end = new Date(`${ends}T00:00:00`).getTime();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.round((end - today.getTime()) / DAY_MS);
}
