import type { LiveCall, LivePhase } from "@/shared/api";
import { fmt, useNow } from "@/shared/lib";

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
    <div className={`live live-${live.phase}`}>
      <span className="live-pulse" />

      <span className="live-what">
        <b>{live.label}</b>
        <span className="note"> · {PHASE[live.phase]}</span>
        {live.tool && <span className="live-tool">{live.tool}</span>}
      </span>

      <span className="live-model" title={live.sessionId ?? undefined}>
        {fmt.shortModel(live.model)}
        {live.effort && <span className="live-effort">{live.effort}</span>}
      </span>

      <span className="live-nums">
        <span title="ходів">{live.turns} х</span>
        <span title="запис у кеш">{fmt.tokens(u.cacheWrite)} ↑</span>
        <span title="читання кешу">{fmt.tokens(u.cacheRead)} ↓</span>
        <span title="вихід">{fmt.tokens(u.output)} →</span>
        {u.thinking > 0 && (
          <span className="live-think" title="токенів міркування">
            {fmt.tokens(u.thinking)} ◆
          </span>
        )}
        <span className="note">{fmt.stopwatch(now - live.startedAt)}</span>
      </span>
    </div>
  );
}
