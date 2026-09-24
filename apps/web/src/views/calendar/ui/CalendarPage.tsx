import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn, fmt } from "@/shared/lib";
import { Button, ErrorNote, InfoTip, Note } from "@/shared/ui";
import { planned, publishLine, useJobs, useOpenJob } from "@/entities/job";
import { PublishCalendar, SLOT_TONE, YouTubeLink } from "@/widgets/publish-calendar";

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

/* Класи виписані як є: Tailwind шукає їх у коді рядком, склеєних не бачить. */
const LEGEND = [
  { kind: "published", label: "вийшло", tone: "bg-primary" },
  { kind: "scheduled", label: "заплановано на каналі", tone: "bg-warning" },
  { kind: "planned", label: "намічено — ще не залито", tone: "bg-warning/40" },
  { kind: "forecast", label: "прогноз", tone: "bg-muted-foreground/50" },
] as const;

export function CalendarPage() {
  const open = useOpenJob();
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
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Календар</h2>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => shift(-1)}
            title="попередній місяць"
          >
            <ChevronLeftIcon />
          </Button>
          <span className="min-w-36 text-center text-sm">
            {MONTHS[cursor.month]} {cursor.year}
          </span>
          <Button variant="ghost" size="icon-sm" onClick={() => shift(1)} title="наступний місяць">
            <ChevronRightIcon />
          </Button>
        </div>

        {!thisMonth && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCursor({ year: now.getFullYear(), month: now.getMonth() })}
          >
            сьогодні
          </Button>
        )}

        <span className="text-muted-foreground ml-auto flex flex-wrap items-center gap-3 text-xs">
          {LEGEND.map((k) => (
            <span key={k.kind} className="inline-flex items-center gap-1.5">
              <i className={cn("h-3 w-0.5 rounded-full", k.tone)} />
              {k.label}
            </span>
          ))}
        </span>
      </div>

      <ErrorNote error={error} />

      <PublishCalendar
        year={cursor.year}
        month={cursor.month}
        items={items}
        onPick={(job) => open(job.id)}
      />

      <h2 className="text-lg font-semibold">Найближчі</h2>

      {soon.length === 0 ? (
        <Note className="flex items-center gap-1">
          Попереду порожньо
          <InfoTip>
            Дата з'являється, коли в картці публікації виставлено годину — навіть якщо відео ще не
            залито, — або доти прогнозом, поки задача йде конвеєром.
          </InfoTip>
        </Note>
      ) : (
        <div className="grid gap-1.5">
          {soon.map(({ job, slot }) => {
            const line = publishLine(job);
            // У запланованого підпис — це та сама дата, що ліворуч. Другий раз
            // вона нічого не додає, тож показуємо подробицю: чим воно є на
            // каналі, поки година не настала.
            const dated = slot.kind === "scheduled" || slot.kind === "planned";
            const said = dated ? (line.hint ?? line.label) : line.label;

            return (
              <div
                className={cn(
                  "bg-sunken flex flex-wrap items-center gap-3 rounded-md border-l-2 p-2.5",
                  SLOT_TONE[slot.kind],
                )}
                key={job.id}
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1 text-left"
                  onClick={() => open(job.id)}
                >
                  <span className="font-mono text-xs tabular-nums">
                    {slot.exact ? fmt.stamp(slot.at) : `≈ ${fmt.stamp(slot.at)}`}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">{job.title}</span>
                  <span className="text-muted-foreground text-xs">{said}</span>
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
