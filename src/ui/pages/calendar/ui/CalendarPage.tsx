import { useState } from "react";
import { fmt } from "@/shared/lib";
import { useWorkspace } from "@/shared/model";
import { Button, ErrorNote, Note } from "@/shared/ui";
import { planned, publishLine, useJobs } from "@/entities/job";
import { PublishCalendar, YouTubeLink } from "@/widgets/publish-calendar";

/**
 * Календар публікацій.
 *
 * Відповідає на питання, якого не було де поставити: коли на каналі наступне
 * відео і чи не зібралось їх три в один день. Списком задач це не читається —
 * там порядок за створенням, а канал живе за датами виходу.
 *
 * Своїх даних у сторінки немає: усе, що їй треба, вже приходить у списку задач
 * — призначена година, дата вивантаження і прогноз залишку. Тому й окремого
 * ендпоінта немає, а календар оновлюється разом зі списком.
 */

const MONTHS = [
  "січень",
  "лютий",
  "березень",
  "квітень",
  "травень",
  "червень",
  "липень",
  "серпень",
  "вересень",
  "жовтень",
  "листопад",
  "грудень",
];

/** Скільки найближчих подій показати списком під сіткою. */
const AHEAD = 6;

export function CalendarPage() {
  const open = useWorkspace((s) => s.open);
  const { data: jobs, error } = useJobs();

  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });

  const items = planned(jobs ?? []);
  const soon = items.filter((p) => p.slot.at >= Date.now()).slice(0, AHEAD);

  const shift = (by: number) => {
    const d = new Date(cursor.year, cursor.month + by, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  const thisMonth = cursor.year === now.getFullYear() && cursor.month === now.getMonth();

  return (
    <>
      <div className="page-head">
        <h2>Календар</h2>

        <div className="cal-nav">
          <button className="crumb" onClick={() => shift(-1)} title="попередній місяць">
            ‹
          </button>
          <span className="cal-month">
            {MONTHS[cursor.month]} {cursor.year}
          </span>
          <button className="crumb" onClick={() => shift(1)} title="наступний місяць">
            ›
          </button>
        </div>

        {!thisMonth && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCursor({ year: now.getFullYear(), month: now.getMonth() })}
          >
            сьогодні
          </Button>
        )}

        <span className="note cal-legend">
          <i className="k-published" /> вийшло
          <i className="k-scheduled" /> заплановано
          <i className="k-forecast" /> прогноз
        </span>
      </div>

      <ErrorNote error={error} />

      <PublishCalendar
        year={cursor.year}
        month={cursor.month}
        items={items}
        onPick={(job) => open(job.id)}
      />

      <div className="page-head cal-next-head">
        <h2>Найближчі</h2>
      </div>

      {soon.length === 0 ? (
        <Note>
          Попереду порожньо. Дата з'являється, коли в картці публікації виставлено годину, або
          доти — прогнозом, поки задача ще йде конвеєром.
        </Note>
      ) : (
        <div className="cal-next">
          {soon.map(({ job, slot }) => {
            const line = publishLine(job);
            // У запланованого підпис — це та сама дата, що ліворуч. Другий раз
            // вона нічого не додає, тож показуємо подробицю: чим воно є на
            // каналі, поки година не настала.
            const said = slot.kind === "scheduled" ? (line.hint ?? line.label) : line.label;

            return (
              <div className="cal-row" key={job.id}>
                <button type="button" className="cal-row-main" onClick={() => open(job.id)}>
                  <span className={`cal-when k-${slot.kind}`}>
                    {slot.exact ? fmt.stamp(slot.at) : `≈ ${fmt.stamp(slot.at)}`}
                  </span>
                  <span className="cal-row-title">{job.title}</span>
                  <span className="note">{said}</span>
                </button>

                <YouTubeLink job={job} />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
