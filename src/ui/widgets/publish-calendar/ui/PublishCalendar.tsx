import type { JobSummary } from "@/shared/api";
import { fileUrl } from "@/shared/api";
import { cx } from "@/shared/lib";
import { dayKey, type Planned } from "@/entities/job";

/**
 * Сітка місяця з публікаціями.
 *
 * Тиждень починається з понеділка — так само, як у голові в того, хто планує
 * канал. Клітинки завжди повні: місяць добивається сусідніми днями, інакше
 * перший ряд щомісяця має різну висоту, і сітка стрибає при перегортанні.
 *
 * Порожні дні лишаються порожніми навмисно. Календар публікацій цінний саме
 * прогалинами: видно, де на каналі тиша.
 */

const WEEKDAYS = ["пн", "вт", "ср", "чт", "пт", "сб", "нд"];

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
    <div className="cal">
      <div className="cal-week">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>

      <div className="cal-grid">
        {monthDays(year, month).map((date) => {
          const key = dayKey(date.getTime());
          const list = byDay.get(key) ?? [];

          return (
            <div
              key={key}
              className={cx(
                "cal-day",
                date.getMonth() !== month && "off",
                key === today && "today",
                date.getDay() % 6 === 0 && "weekend",
              )}
            >
              <span className="cal-num">{date.getDate()}</span>

              {list.map(({ job, slot }) => (
                <button
                  type="button"
                  key={job.id}
                  className={cx("cal-item", `k-${slot.kind}`)}
                  onClick={() => onPick(job)}
                  title={`${job.title} — ${new Date(slot.at).toLocaleString("uk-UA")}`}
                >
                  {job.thumb ? (
                    <img src={`${fileUrl(job.thumb)}&v=${job.thumbAt}`} alt="" loading="lazy" />
                  ) : (
                    <span className="cal-nothumb" />
                  )}
                  <span className="cal-title">{job.title}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
