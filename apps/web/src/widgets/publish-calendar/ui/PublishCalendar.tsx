import { PlayIcon } from "lucide-react";
import type { JobSummary } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cn } from "@/shared/lib";
import { dayKey, type Planned, type SlotKind } from "@/entities/job";

/**
 * Сітка місяця з публікаціями.
 *
 * Тиждень починається з понеділка — так само, як у голові в того, хто планує
 * канал. Клітинки завжди повні: місяць добивається сусідніми днями, інакше
 * перший ряд щомісяця має різну висоту, і сітка стрибає при перегортанні.
 *
 * Порожні дні лишаються порожніми навмисно. Календар публікацій цінний саме
 * прогалинами: видно, де на каналі тиша.
 *
 * У клітинки два різні дотики, і плутати їх не можна: сама плитка веде в
 * картку задачі, а пігулка збоку — на саме відео. Питання «що там із цим
 * відео» і «покажи його» — різні, і з календаря частіше друге.
 */

const WEEKDAYS = ["пн", "вт", "ср", "чт", "пт", "сб", "нд"];

/**
 * Колір події: вийшло, заплановано, намічено, прогноз. Той самий і в легенді.
 *
 * У наміченого та сама смужка, що й у запланованого, але пунктиром: дата в них
 * однакова, а тримають її різні — YouTube і ми. Суцільна лінія читається як
 * домовленість, і для того, що ще навіть не залито, це було б перебільшенням.
 */
export const SLOT_TONE: Record<SlotKind, string> = {
  published: "border-l-primary",
  scheduled: "border-l-warning",
  planned: "border-l-warning border-dashed",
  forecast: "border-l-muted-foreground/50",
};

/** Понеділок того тижня, у який потрапляє день. */
function weekStart(date: Date): Date {
  const d = new Date(date);
  const shift = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - shift);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Дні місяця з добивкою до цілих тижнів. */
export function monthDays(year: number, month: number): Date[] {
  const first = weekStart(new Date(year, month, 1));
  const last = new Date(year, month + 1, 0);
  const days: Date[] = [];

  for (let d = new Date(first); d <= last || days.length % 7 !== 0; d.setDate(d.getDate() + 1)) {
    days.push(new Date(d));
    // Шість тижнів — стеля будь-якого місяця; захист від нескінченного циклу.
    if (days.length >= 42) break;
  }

  return days;
}

export function PublishCalendar({
  year,
  month,
  items,
  onPick,
}: {
  year: number;
  month: number;
  items: Planned[];
  onPick: (job: JobSummary) => void;
}) {
  const byDay = new Map<string, Planned[]>();
  for (const item of items) {
    const key = dayKey(item.slot.at);
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }

  const today = dayKey(Date.now());

  return (
    <div className="grid gap-1.5">
      <div className="text-muted-foreground grid grid-cols-7 gap-1.5 text-center text-xs">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {monthDays(year, month).map((date) => {
          const key = dayKey(date.getTime());
          const list = byDay.get(key) ?? [];

          return (
            <div
              key={key}
              className={cn(
                "bg-card grid min-h-24 auto-rows-min content-start gap-1 rounded-md border p-1.5",
                date.getMonth() !== month && "opacity-40",
                key === today && "border-primary/60",
                date.getDay() % 6 === 0 && "bg-sunken",
              )}
            >
              <span
                className={cn(
                  "text-muted-foreground text-xs tabular-nums",
                  key === today && "text-primary font-medium",
                )}
              >
                {date.getDate()}
              </span>

              {list.map(({ job, slot }) => (
                <div
                  key={job.id}
                  className={cn(
                    "bg-sunken relative flex items-center gap-1 rounded border-l-2 p-1",
                    SLOT_TONE[slot.kind],
                  )}
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    onClick={() => onPick(job)}
                    title={`${job.title} — ${new Date(slot.at).toLocaleString("uk-UA")}`}
                  >
                    {job.thumb ? (
                      <img
                        src={`${fileUrl(job.thumb)}&v=${job.thumbAt}`}
                        alt=""
                        loading="lazy"
                        className="h-6 w-10 shrink-0 rounded-xs object-cover"
                      />
                    ) : (
                      <span className="bg-accent h-6 w-10 shrink-0 rounded-xs" />
                    )}
                    <span className="line-clamp-2 text-[11px] leading-tight">{job.title}</span>
                  </button>

                  <YouTubeLink job={job} />
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Посилання на саме відео — якщо воно вже на каналі.
 *
 * `url` є в усього, що доїхало до YouTube, зокрема й у відкладеного: воно там
 * лежить приватним до призначеної години. Тому підпис розрізняє ці два випадки —
 * інакше посилання, яке відкриває «нічого» для всіх, крім власника каналу,
 * виглядало б поламаним.
 *
 * Підпису немає, тож `aria-label` обов'язковий: без нього це посилання нікуди —
 * і для читалки, і для підказки браузера.
 */
export function YouTubeLink({ job }: { job: JobSummary }) {
  if (!job.publish.url) return null;

  const shown = job.publish.privacy === "public" || job.publish.privacy === "unlisted";
  const label = shown ? "відкрити на YouTube" : "відкрити на YouTube — поки видно лише вам";

  return (
    <a
      className="text-primary hover:bg-primary/15 grid size-5 shrink-0 place-items-center rounded-xs"
      href={job.publish.url}
      target="_blank"
      rel="noreferrer"
      title={label}
      aria-label={label}
    >
      <PlayIcon className="size-3 fill-current" />
    </a>
  );
}
