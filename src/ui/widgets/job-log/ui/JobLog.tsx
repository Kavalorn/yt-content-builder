import { useEffect, useRef } from "react";
import { fmt } from "@/shared/lib";
import { Note } from "@/shared/ui";
import { useJobLog } from "@/features/job-stream";

/**
 * Журнал кроків.
 *
 * Прокрутка тримається внизу, доки людина сама не відгорнула вгору: під час
 * годинного кроку рядки йдуть постійно, і смикати читача до кінця, коли він
 * щось розглядає, — найшвидший спосіб зробити журнал непридатним.
 */
export function JobLog({ jobId }: { jobId: string }) {
  const events = useJobLog(jobId);
  const box = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  useEffect(() => {
    const el = box.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [events]);

  return (
    <div
      className="log"
      ref={box}
      onScroll={(e) => {
        const el = e.currentTarget;
        pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
      }}
    >
      {events.length === 0 && <Note>журнал порожній</Note>}
      {events.map((event) => (
        <div key={event.id} className={`log-line ${event.level}`}>
          <span className="log-meta">
            {fmt.time(event.ts)} {event.step_key ? `[${event.step_key}] ` : ""}
          </span>
          {event.message}
        </div>
      ))}
    </div>
  );
}
