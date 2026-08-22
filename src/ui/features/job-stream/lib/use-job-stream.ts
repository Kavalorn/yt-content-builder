import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/shared/api";
import type { LiveCall, LogEvent } from "@/shared/api";
import { useLiveCallSink } from "@/entities/claude-call";
import { useLogStore } from "../model/log-store";

/**
 * Підписка на події задачі.
 *
 * Сервер шле трьома різними речами по одному каналу, і розводить їх саме тут:
 * `state` — привід перечитати картку, `live` — знімок поточного виклику,
 * решта — рядки журналу. Через це ніде більше в інтерфейсі немає опитування:
 * усе, що змінюється, змінюється звідси.
 *
 * `ping` раз на 25 секунд тримає з'єднання живим і в журнал не потрапляє.
 */
export function useJobStream(jobId: string) {
  const client = useQueryClient();
  const setLive = useLiveCallSink(jobId);

  useEffect(() => {
    const { append, reset } = useLogStore.getState();
    reset(jobId);

    const source = new EventSource(`/api/jobs/${jobId}/events`);

    /*
     * Кожне підключення — привід перечитати картку.
     *
     * Стан кроку приходить подією, а подія, що припала на мить обриву, не
     * приходить ніколи: `useJob` не опитує сервер, тож картка лишалась би зі
     * старим станом до кінця життя вкладки. Саме так крок, який давно спинився
     * і чекає на людину, показувався як «працює».
     */
    source.onopen = () => {
      void client.invalidateQueries({ queryKey: qk.jobDetail(jobId) });
    };

    source.onmessage = (message) => {
      const event = JSON.parse(message.data) as LogEvent;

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
        default:
          append(jobId, event);
      }
    };

    source.onerror = () => {
      // EventSource перепідключається сам і шле `Last-Event-ID`, тож сервер
      // віддасть рівно те, що ми пропустили, — без дублів і без дірок.
    };

    return () => source.close();
  }, [jobId, client, setLive]);
}
