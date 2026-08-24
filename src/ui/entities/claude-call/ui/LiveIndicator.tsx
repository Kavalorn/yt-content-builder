import type { LiveCall, LivePhase } from "@/shared/api";
import { cn, fmt, useNow } from "@/shared/lib";
import { Badge } from "@/shared/ui";

/**
 * Що модель робить прямо зараз.
 *
 * Один виклик на кроці «сцени» триває годину, і без цього рядка весь цей час
 * на екрані нічого не рухається.
 *
 * Тексту міркувань немає навмисно, і це не спрощення: CLI віддає
 * `thinking_delta` з порожнім рядком, у збереженій стрічці на диску теж
 * порожньо. Доступна лише кількість — її й показуємо.
 */

const PHASE: Record<LivePhase, string> = {
  starting: "піднімається",
  thinking: "думає",
  writing: "пише",
  tool: "працює",
  done: "завершує",
};

export function LiveIndicator({ live }: { live: LiveCall | null }) {
  const now = useNow(live !== null);
  if (!live) return null;

  const u = live.usage;

  return (
    <div className="border-success bg-success/12 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border px-3 py-2 text-xs">
      <span
        className={cn(
          "bg-primary size-2 shrink-0 rounded-full",
          live.phase !== "done" && "animate-pulse",
        )}
      />

      <span className="flex flex-wrap items-center gap-1.5">
        <b className="text-sm font-medium">{live.label}</b>
        <span className="text-muted-foreground">· {PHASE[live.phase]}</span>
        {live.tool && (
          <Badge variant="secondary" className="font-mono">
            {live.tool}
          </Badge>
        )}
      </span>

      <span className="text-muted-foreground ml-auto font-mono" title={live.sessionId ?? undefined}>
        {fmt.shortModel(live.model)}
        {live.effort && <span className="text-primary ml-1.5">{live.effort}</span>}
      </span>

      <span className="text-muted-foreground flex flex-wrap items-center gap-2.5 font-mono tabular-nums">
        <span title="ходів">{live.turns} х</span>
        <span title="запис у кеш">{fmt.tokens(u.cacheWrite)} ↑</span>
        <span title="читання кешу">{fmt.tokens(u.cacheRead)} ↓</span>
        <span title="вихід">{fmt.tokens(u.output)} →</span>
        {u.thinking > 0 && (
          <span className="text-primary" title="токенів міркування">
            {fmt.tokens(u.thinking)} ◆
          </span>
        )}
        <span>{fmt.stopwatch(now - live.startedAt)}</span>
      </span>
    </div>
  );
}
