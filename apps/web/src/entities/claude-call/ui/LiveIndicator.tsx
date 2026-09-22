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
  waiting: "чекає провайдера",
  done: "завершує",
};

export function LiveIndicator({ live }: { live: LiveCall | null }) {
  const now = useNow(live !== null);
  if (!live) return null;

  const u = live.usage;
  /*
   * Очікування виглядає інакше, і це не прикраса. Знімок у паузі раніше
   * показував «піднімається» — те саме, що й здоровий виклик у перші секунди,
   * тож відрізнити «щойно почали» від «стоїмо двадцяту хвилину» було годі.
   */
  const waiting = live.phase === "waiting" && live.retry !== null;
  const left = waiting ? Math.max(0, Math.ceil((live.retry!.until - now) / 1000)) : 0;
  /*
   * Скільки секунд від моделі нічого не приходило.
   *
   * Фаза каже «думає», але не каже, чи вона справді думає: провайдери, які
   * шифрують міркування, не шлють жодного значущого байта, і всі лічильники
   * стоять. Час іде завжди — тому саме він і відповідає на питання «стоїть чи
   * працює». Перші секунди мовчання нормальні й не показуються.
   */
  const still = Math.floor((now - live.movedAt) / 1000);
  const stuck = !waiting && live.phase !== "done" && still >= 3;

  return (
    <div className={cn(
      "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border px-3 py-2 text-xs",
      waiting ? "border-warning bg-warning/12" : "border-success bg-success/12",
    )}>
      <span
        className={cn(
          "size-2 shrink-0 rounded-full",
          waiting ? "bg-warning" : "bg-primary",
          live.phase !== "done" && "animate-pulse",
        )}
      />

      <span className="flex flex-wrap items-center gap-1.5">
        <b className="text-sm font-medium">{live.label}</b>
        <span className="text-muted-foreground">· {PHASE[live.phase]}</span>
        {live.tool && !waiting && (
          <Badge variant="secondary" className="font-mono">
            {live.tool}
          </Badge>
        )}
        {waiting && (
          <span className="text-warning" title={live.retry!.why}>
            · ще {left} с · спроба {live.retry!.attempt} зі {live.retry!.of}
          </span>
        )}
        {stuck && (
          <span
            className={cn("font-mono tabular-nums", still >= 60 ? "text-warning" : "text-muted-foreground")}
            title="скільки від моделі нічого не приходило"
          >
            · тиша {fmt.stopwatch(still * 1000)}
          </span>
        )}
      </span>

      <span className="text-muted-foreground ml-auto font-mono" title={live.sessionId ?? undefined}>
        {fmt.shortModel(live.model)}
        {live.effort && <span className="text-primary ml-1.5">{live.effort}</span>}
      </span>

      <span className="text-muted-foreground flex flex-wrap items-center gap-2.5 font-mono tabular-nums">
        <span title="ходів">{live.turns} х</span>
        <span title="запис у кеш">{fmt.exactTokens(u.cacheWrite)} ↑</span>
        <span title="читання кешу">{fmt.exactTokens(u.cacheRead)} ↓</span>
        <span title="вихід">{fmt.exactTokens(u.output)} →</span>
        {u.thinking > 0 && (
          <span className="text-primary" title="токенів міркування">
            {fmt.exactTokens(u.thinking)} ◆
          </span>
        )}
        <span>{fmt.stopwatch(now - live.startedAt)}</span>
      </span>
    </div>
  );
}
