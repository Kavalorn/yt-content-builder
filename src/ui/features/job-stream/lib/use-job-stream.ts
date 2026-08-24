import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/shared/api";
import type { LiveCall, LogEvent } from "@/shared/api";
import { useLiveCallSink } from "@/entities/claude-call";
import { useLogStore } from "../model/log-store";

/**
 * Підписка на події задачі.
 *
 * Сервер шле кількома різними речами по одному каналу, і розводить їх саме тут:
 * `state` — привід перечитати картку, `live` — знімок поточного виклику,
 * `backlog` — уся історія задачі однією пачкою, решта — рядки журналу. Через це
 * ніде більше в інтерфейсі немає опитування: усе, що змінюється, змінюється
 * звідси.
 *
 * `ping` раз на 25 секунд тримає з'єднання живим і в журнал не потрапляє.
 */

/**
 * Скільки мовчання вважати обривом.
 *
 * `EventSource` сам перепідключається лише тоді, коли БАЧИТЬ розрив. Сокет,
 * який помер тихо — ноутбук поспав, змінилась мережа, — лишає його у стані
 * «відкрито» назавжди: помилки немає, даних теж. Саме для цього сервер пінгує
 * кожні 25 секунд: два пропущені поспіль означають, що каналу вже немає, хай
 * що думає про це браузер. Задача при цьому може стояти годинами (ліміт моделі),
 * тож замерзла вкладка виявляється не одразу — і виглядає як «нічого не працює».
 */
const SILENCE_MS = 60_000;

export function useJobStream(jobId: string) {
  const client = useQueryClient();
  const setLive = useLiveCallSink(jobId);

  useEffect(() => {
    const { append, reset } = useLogStore.getState();
    reset(jobId);

    let source: EventSource | null = null;
    let silence: ReturnType<typeof setTimeout> | null = null;
    let lastId = 0;
    let stopped = false;

    /** Канал живий — відлік мовчання починається заново. */
    const heard = () => {
      if (silence) clearTimeout(silence);
      silence = setTimeout(() => {
        if (stopped) return;
        source?.close();
        open();
      }, SILENCE_MS);
    };

    const open = () => {
      /*
       * `after` потрібен саме тут: `Last-Event-ID` браузер шле лише за власним,
       * автоматичним перепідключенням, а це — наше, ручне. Без нього сервер
       * віддав би всю історію задачі наново.
       */
      source = new EventSource(`/api/jobs/${jobId}/events?after=${lastId}`);

      /*
       * Кожне підключення — привід перечитати картку.
       *
       * Стан кроку приходить подією, а подія, що припала на мить обриву, не
       * приходить ніколи: `useJob` не опитує сервер, тож картка лишалась би зі
       * старим станом до кінця життя вкладки. Саме так крок, який давно спинився
       * і чекає на людину, показувався як «працює».
       */
      source.onopen = () => {
        heard();
        void client.invalidateQueries({ queryKey: qk.jobDetail(jobId) });
      };

      source.onmessage = (message) => {
        heard();
        const event = JSON.parse(message.data) as LogEvent;
        if (event.id > lastId) lastId = event.id;

        switch (event.level) {
          case "ping":
            return;
          case "state":
            void client.invalidateQueries({ queryKey: qk.jobDetail(jobId) });
            void client.invalidateQueries({ queryKey: qk.jobCalls(jobId) });
            void client.invalidateQueries({ queryKey: qk.jobs });
            return;
          case "live":
            // Порожнє повідомлення означає, що виклик завершився.
            setLive(event.message ? (JSON.parse(event.message) as LiveCall) : null);
            return;
          case "backlog":
            // Уся історія однією подією — і одним оновленням журналу.
            append(jobId, JSON.parse(event.message) as LogEvent[]);
            return;
          default:
            append(jobId, event);
        }
      };

      source.onerror = () => {
        // EventSource перепідключається сам і шле `Last-Event-ID`, тож сервер
        // віддасть рівно те, що ми пропустили, — без дублів і без дірок.
      };

      heard();
    };

    open();

    return () => {
      stopped = true;
      if (silence) clearTimeout(silence);
      source?.close();
    };
  }, [jobId, client, setLive]);
}
