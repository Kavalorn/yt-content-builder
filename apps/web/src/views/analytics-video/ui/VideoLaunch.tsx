import type { AnalyticsLaunch, AnalyticsVideo } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { InfoTip, Note, SeriesChart } from "@/shared/ui";

/**
 * Старт: як відео набирало перші тижні — проти того, як це зазвичай буває на
 * каналі.
 *
 * Сіра смуга — середня половина інших відео того ж віку, лінія в ній —
 * типове. Вийти за смугу вгору — вже не випадковість; опинитись під нею на
 * третій день — привід дивитись на мініатюру й назву, поки YouTube ще
 * вирішує, кому показувати відео.
 */
export function VideoLaunch({ launch, video }: { launch: AnalyticsLaunch | null; video: AnalyticsVideo }) {
  if (!launch) return <Note className="text-xs">Старту ще немає в даних Google.</Note>;

  const score = video.launch;
  const shown = launch.days.filter((d) => d.views !== null || d.p50 !== null);
  const count = Math.max(shown.length, 2);

  return (
    <div className="grid gap-3">
      {score && (
        <p className="text-sm">
          За перші {score.days} {score.days === 1 ? "день" : "дн."} — <b className="font-medium">{fmt.whole(score.views)}</b>{" "}
          переглядів
          {score.ratio !== null && score.typical !== null ? (
            <>
              : це{" "}
              <b className={score.ratio >= 1.5 ? "text-success font-medium" : score.ratio <= 0.5 ? "text-destructive font-medium" : "font-medium"}>
                {fmt.times(score.ratio)}
              </b>{" "}
              від типового серед десяти попередніх відео ({fmt.whole(score.typical)}).
            </>
          ) : (
            <span className="text-muted-foreground">. Порівняти ні з чим: на каналі замало інших відео.</span>
          )}
        </p>
      )}

      <SeriesChart
        count={count}
        xLabel={(i) => (i === 0 ? "день виходу" : `день ${i + 1}`)}
        axisLabel={(i) => `${i + 1}`}
        series={[
          { key: "this", label: "це відео", values: launch.days.slice(0, count).map((d) => d.views), tone: "accent" },
          { key: "typical", label: "типове з попередніх", values: launch.days.slice(0, count).map((d) => d.p50), tone: "muted" },
        ]}
        band={
          launch.sample >= 3
            ? {
                label: "середня половина попередніх",
                lower: launch.days.slice(0, count).map((d) => d.p25),
                upper: launch.days.slice(0, count).map((d) => d.p75),
              }
            : undefined
        }
        format={fmt.whole}
        axisFormat={fmt.count}
        ariaLabel="Перегляди від дня виходу — накопичено, проти типового відео каналу"
      />
      <Note className="flex items-center gap-1 text-xs">
        накопичено від дня виходу
        {launch.sample < 3 && " · типового поки немає"}
        <InfoTip>
          {launch.sample >= 3
            ? `Вісь — дні від виходу. Типове — медіана ${launch.sample} попередніх відео, що прожили весь цей відрізок; смуга — їхня середня половина.`
            : "Вісь — дні від виходу. Для типового потрібно хоча б три попередні відео, що прожили стільки ж."}
        </InfoTip>
      </Note>
    </div>
  );
}
