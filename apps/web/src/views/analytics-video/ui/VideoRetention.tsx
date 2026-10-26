import type { AnalyticsRetention, AnalyticsVideo } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { InfoTip, Note, SeriesChart } from "@/shared/ui";

/**
 * Утримання: яка частка глядачів дивиться кожну мить відео.
 *
 * Вертикальні лінії — розділи з опису: так видно не «на 3:12», а «на початку
 * розділу "Рішення"», і саме з цим можна щось зробити в наступному
 * сценарії. Три речі сказано словами над кривою — скільки лишилось після
 * вступу, де йдуть найшвидше і чи тримає відео краще за схожі на YouTube, — бо
 * шукати їх очима щоразу довго.
 *
 * Понад сто відсотків — не помилка: так YouTube показує повтори — глядачі
 * перемотали назад і подивились місце ще раз.
 */
export function VideoRetention({
  retention,
  video,
}: {
  retention: AnalyticsRetention | null;
  video: AnalyticsVideo;
}) {
  if (!retention) {
    return (
      <Note className="flex items-center gap-1 text-xs">
        Кривої утримання ще немає
        <InfoTip>Google будує її, коли переглядів набереться достатньо.</InfoTip>
      </Note>
    );
  }

  const duration = video.durationSec;
  const at = (i: number) => (retention.points[i]?.at ?? 0) * duration;
  const guides = retention.chapters.map((c) => ({
    index: Math.max(0, Math.min(retention.points.length - 1, Math.round((c.at / Math.max(1, duration)) * retention.points.length) - 1)),
    label: c.title,
  }));
  const avg = video.lifetime?.avgViewPct ?? null;

  return (
    <div className="grid gap-3">
      <ul className="grid gap-1 text-sm">
        {retention.hold30 !== null && (
          <li>
            Через 30 секунд дивиться <b className="font-medium">{fmt.percent(Math.min(1, retention.hold30))}</b> тих, хто
            почав.
          </li>
        )}
        {avg !== null && (
          <li>
            У середньому дивляться <b className="font-medium">{fmt.percent(avg)}</b> відео
            {video.lifetime?.avgViewSec != null && (
              <span className="text-muted-foreground">
                {" "}
                — {fmt.clock(video.lifetime.avgViewSec)} з {fmt.clock(duration)}
              </span>
            )}
            .
          </li>
        )}
        {retention.aboveTypical !== null && (
          <li className="flex flex-wrap items-center gap-x-1">
            Краще за схожі відео на <b className="font-medium">{fmt.percent(retention.aboveTypical)}</b>{" "}
            тривалості
            <InfoTip>
              Порівняння YouTube з відео схожої довжини: частка кривої, де це відео тримає глядачів
              краще за типове.
            </InfoTip>
          </li>
        )}
        {retention.drops.length > 0 && (
          <li>
            Найшвидше йдуть:{" "}
            {retention.drops.map((d, i) => (
              <span key={d.at}>
                {i > 0 && "; "}
                <b className="font-medium tabular-nums">{fmt.clock(d.at)}</b>
                {d.chapter && <span className="text-muted-foreground"> («{d.chapter}»)</span>}
                <span className="text-destructive"> −{fmt.percent(d.loss)}</span>
              </span>
            ))}
            .
          </li>
        )}
      </ul>

      <SeriesChart
        count={retention.points.length}
        xLabel={(i) => fmt.clock(at(i))}
        series={[
          {
            key: "watch",
            label: "дивляться",
            values: retention.points.map((p) => p.watch),
            tone: "accent",
            area: true,
          },
        ]}
        guides={guides}
        format={fmt.percent}
        axisFormat={(v) => fmt.percent(v)}
        ariaLabel="Утримання: частка глядачів у кожну мить відео"
      />

      {retention.chapters.length > 0 && (
        <div className="grid gap-1">
          <div className="flex items-center gap-1 text-xs">
            <span className="text-muted-foreground">Розділи й скільки за кожен пішло</span>
            <InfoTip>
              Частка тих, хто почав дивитись. Розділи наших відео — блоки сценарію, тож так видно, який акт
              губить глядачів. Перший рахується від початку відео: у вступі йдуть найбільше з будь-якого відео.
            </InfoTip>
          </div>
          <ol className="text-muted-foreground grid gap-x-6 gap-y-0.5 text-xs sm:grid-cols-2">
            {retention.chapters.map((c) => (
              <li key={c.at} className="flex gap-2">
                <span className="text-foreground w-10 shrink-0 tabular-nums">{fmt.clock(c.at)}</span>
                <span className="min-w-0 flex-1 truncate">{c.title}</span>
                {c.loss !== null && c.loss > 0 && (
                  <span className="text-destructive shrink-0 tabular-nums">−{fmt.percent(c.loss)}</span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
