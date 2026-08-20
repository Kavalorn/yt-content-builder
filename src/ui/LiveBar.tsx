import { useEffect, useState } from "react";
import type { LiveCall } from "./api";

/**
 * Що модель робить прямо зараз.
 *
 * Один виклик на кроці «сцени» триває годину, і без цього рядка весь цей час на
 * екрані нічого не рухається. Тут видно модель, рівень міркування, поточну
 * зайнятість і токени, що набігають.
 *
 * Тексту міркувань немає навмисно, і це не спрощення: CLI віддає
 * `thinking_delta` з порожнім рядком, у збереженій стрічці на диску теж порожньо.
 * Доступна лише кількість — її й показуємо, чесно назвавши «думає».
 */

const PHASE: Record<LiveCall["phase"], string> = {
  starting: "піднімається",
  thinking: "думає",
  writing: "пише",
  tool: "працює",
  done: "завершує",
};

const fmt = (n: number) =>
  n >= 1_000_000 ? `${(n / 1e6).toFixed(2)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);

function useTicker(active: boolean) {
  const [, force] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [active]);
}

export function LiveBar({ live }: { live: LiveCall | null }) {
  useTicker(live !== null);
  if (!live) return null;

  const sec = Math.round((Date.now() - live.startedAt) / 1000);
  const elapsed = sec < 60 ? `${sec} с` : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  const u = live.usage;

  return (
    <div className={`livebar ${live.phase}`}>
      <span className="pulse" />

      <span className="live-what">
        <b>{live.label}</b>
        <span className="muted"> · {PHASE[live.phase]}</span>
        {live.tool && <span className="live-tool">{live.tool}</span>}
      </span>

      <span className="live-model" title={live.sessionId ?? undefined}>
        {live.model ?? "—"}
        {live.effort && <span className="live-effort">{live.effort}</span>}
      </span>

      <span className="live-nums">
        <span title="ходів">{live.turns} х</span>
        <span title="запис у кеш">{fmt(u.cacheWrite)} ↑</span>
        <span title="читання кешу">{fmt(u.cacheRead)} ↓</span>
        <span title="вихід">{fmt(u.output)} →</span>
        {u.thinking > 0 && (
          <span className="live-think" title="токенів міркування">
            {fmt(u.thinking)} ◆
          </span>
        )}
        <span className="muted">{elapsed}</span>
      </span>
    </div>
  );
}
