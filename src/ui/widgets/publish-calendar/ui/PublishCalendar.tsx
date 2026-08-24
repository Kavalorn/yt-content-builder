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
 *
 * У клітинки два різні дотики, і плутати їх не можна: сама плитка веде в
 * картку задачі, а пігулка збоку — на саме відео. Питання «що там із цим
 * відео» і «покажи його» — різні, і з календаря частіше друге.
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
                <div key={job.id} className={cx("cal-item", `k-${slot.kind}`)}>
                  <button
                    type="button"
                    className="cal-item-open"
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
 * Квадрат, а не пігулка: поруч із прямокутною мініатюрою в тісній клітинці
 * кругле око чіпляє першим, хоч головне тут — саме відео. Іконка замість «▶»
 * тому, що гліф у різних шрифтах різного розміру й сидить не по центру рядка,
 * а тут усе міряється пікселями. Підпису немає, тож `aria-label` обов'язковий:
 * без нього це посилання нікуди — і для читалки, і для підказки браузера.
 */
export function YouTubeLink({ job }: { job: JobSummary }) {
  if (!job.publish.url) return null;

  const shown = job.publish.privacy === "public" || job.publish.privacy === "unlisted";
  const label = shown
    ? "відкрити на YouTube"
    : "відкрити на YouTube — поки видно лише вам";

  return (
    <a
      className="cal-yt"
      href={job.publish.url}
      target="_blank"
      rel="noreferrer"
      title={label}
      aria-label={label}
    >
      <svg viewBox="0 0 14 14" width="11" height="11" aria-hidden>
        <path d="M4.4 2.6 11.2 7 4.4 11.4Z" fill="currentColor" />
      </svg>
    </a>
  );
}
