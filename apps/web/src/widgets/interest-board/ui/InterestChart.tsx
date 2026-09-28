import { InfoTip, Note, Segmented, SeriesChart, type ChartSeries } from "@/shared/ui";
import { fmt } from "@/shared/lib";
import type { InterestBoard, InterestSource } from "@/shared/api";
import {
  pickedOf,
  SERIES_COLORS,
  SOURCE_LABEL,
  SOURCE_UNIT,
  SOURCES,
  useInterestPrefs,
  WEEK_OPTIONS,
  type InterestScale,
} from "@/entities/interest";

/**
 * Графік інтересу: вибрані теми одного джерела по тижнях.
 *
 * Одне джерело за раз — і це правило, а не обмеження екрана. Перегляди статті
 * й бали на Hacker News — різні величини, і дві осі на одному полотні малювали
 * б зв'язок, якого в даних немає. Порівнюються теми між собою, а не джерела.
 *
 * Два масштаби. «Числа» — як є: видно, що React читають у десять разів більше
 * за Bun. «0–100» — кожна тема до свого максимуму, як у Google Trends: так
 * видно форму малої теми поруч із великою, яка інакше притисла б її до нуля.
 */

const SOURCE_OPTIONS = SOURCES.map((value) => ({ value, label: SOURCE_LABEL[value] }));

const SCALE_OPTIONS: { value: InterestScale; label: string }[] = [
  { value: "abs", label: "числа" },
  { value: "index", label: "0–100" },
];

const DAY_MS = 86_400_000;

/** Кожна тема до свого максимуму: 100 — найкращий її тиждень у вікні. */
const indexed = (values: (number | null)[]): (number | null)[] => {
  const top = Math.max(0, ...values.filter((v): v is number => v !== null));
  return top > 0 ? values.map((v) => (v === null ? null : (v / top) * 100)) : values;
};

export function InterestChart({ board }: { board: InterestBoard }) {
  const source = useInterestPrefs((s) => s.source);
  const scale = useInterestPrefs((s) => s.scale);
  const weeks = useInterestPrefs((s) => s.weeks);
  const picked = useInterestPrefs((s) => s.picked);
  const slots = useInterestPrefs((s) => s.slots);
  const setSource = useInterestPrefs((s) => s.setSource);
  const setScale = useInterestPrefs((s) => s.setScale);
  const setWeeks = useInterestPrefs((s) => s.setWeeks);

  const chosen = pickedOf({ picked, slots }, board.topics.map((t) => t.id));
  const series: ChartSeries[] = [];
  const without: string[] = [];
  for (const p of chosen) {
    const topic = board.topics.find((t) => t.id === p.id)!;
    const row = topic.series.find((s) => s.source === source);
    if (!row) {
      without.push(topic.title);
      continue;
    }
    series.push({
      key: String(topic.id),
      label: topic.title,
      values: scale === "index" ? indexed(row.weekly) : row.weekly,
      tone: "accent",
      color: SERIES_COLORS[p.slot],
    });
  }

  // Точка — тиждень, що закінчується цією добою.
  const count = board.weeks;
  const weekEnd = (i: number) => board.end - (count - 1 - i) * 7 * DAY_MS;
  const long = count > 52;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={source} options={SOURCE_OPTIONS} onChange={(v: InterestSource) => setSource(v)} />
        <Segmented
          value={String(weeks)}
          options={WEEK_OPTIONS}
          onChange={(v) => setWeeks(Number(v))}
        />
        <div className="flex items-center gap-1">
          <Segmented value={scale} options={SCALE_OPTIONS} onChange={setScale} />
          <InfoTip>
            <ul>
              <li>
                <b className="font-medium">Числа</b> — {SOURCE_UNIT[source]} за тиждень як є: видно, яка тема більша.
              </li>
              <li>
                <b className="font-medium">0–100</b> — кожна тема до свого найкращого тижня у вікні, як у Google
                Trends: видно форму малої теми поруч із великою.
              </li>
              <li>Тиждень, у якому джерело ще не віддало останню добу, добудовано пропорційно.</li>
            </ul>
          </InfoTip>
        </div>
      </div>

      {chosen.length === 0 ? (
        <Note>оберіть теми праворуч</Note>
      ) : series.length === 0 ? (
        <Note>у вибраних тем немає джерела «{SOURCE_LABEL[source]}»</Note>
      ) : (
        <SeriesChart
          count={count}
          series={series}
          endLabels
          height={280}
          xLabel={(i) => `тиждень до ${fmt.day(weekEnd(i))}${long ? ` ${new Date(weekEnd(i)).getUTCFullYear()}` : ""}`}
          axisLabel={(i) => (long ? fmt.monthLabel(new Date(weekEnd(i)).toISOString().slice(0, 10)) : fmt.day(weekEnd(i)))}
          format={(v) => (scale === "index" ? String(Math.round(v)) : fmt.count(Math.round(v)))}
          ariaLabel={`${SOURCE_LABEL[source]}: ${SOURCE_UNIT[source]} за тиждень — ${series.map((s) => s.label).join(", ")}`}
        />
      )}

      {without.length > 0 && series.length > 0 && (
        <Note className="text-xs">
          без «{SOURCE_LABEL[source]}»: {without.join(", ")}
        </Note>
      )}
    </div>
  );
}
