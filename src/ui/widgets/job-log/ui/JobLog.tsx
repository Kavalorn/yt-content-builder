import { useEffect, useMemo, useRef, useState } from "react";
import { cx, fmt } from "@/shared/lib";
import { Note } from "@/shared/ui";
import { useSaveSettings, useSettings } from "@/entities/settings";
import { useJobLog } from "@/features/job-stream";

/**
 * Журнал кроків.
 *
 * Прокрутка тримається внизу, доки людина сама не відгорнула вгору: під час
 * годинного кроку рядки йдуть постійно, і смикати читача до кінця, коли він
 * щось розглядає, — найшвидший спосіб зробити журнал непридатним.
 *
 * Галочка стоїть тут, а не в налаштуваннях, хоч і зберігається на сервері:
 * вмикають її не заздалегідь, а в ту хвилину, коли крок затягнувся і хочеться
 * побачити, чим модель зайнята. Вона ж і фільтр — знята, вона ховає й ті
 * репліки, що вже лежать у стрічці з попереднього разу.
 *
 * Розгорнутий стан — місцевий: це не властивість задачі, а те, як людина
 * дивиться на неї просто зараз. Перемикання задачі його скидає, і це правильно.
 */
export function JobLog({ jobId }: { jobId: string }) {
  const all = useJobLog(jobId);
  const { data: settings } = useSettings();
  const save = useSaveSettings();
  const [full, setFull] = useState(false);

  const talk = settings?.logTalk ?? false;
  const events = useMemo(
    () => (talk ? all : all.filter((e) => e.level !== "talk")),
    [all, talk],
  );

  const box = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  // Розгортання міняє висоту вікна журналу, тож низ доводиться ловити знову.
  useEffect(() => {
    const el = box.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [events, full]);

  useEffect(() => {
    if (!full) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    document.addEventListener("keydown", onKey);

    // Сторінка під журналом усе одно не видна, а коліщатко возило б її під ним.
    const kept = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = kept;
    };
  }, [full]);

  return (
    <div className={cx("log-wrap", full && "log-full")}>
      <div className="log-head">
        <span className="field-label">Журнал</span>

        <label className="tick-row">
          <span className="tick">
            <input
              type="checkbox"
              checked={talk}
              disabled={save.isPending || !settings}
              onChange={(e) => save.mutate({ logTalk: e.target.checked })}
            />
          </span>
          показувати, що модель каже по ходу
        </label>

        <button
          className="log-btn"
          onClick={() => setFull((on) => !on)}
          title={full ? "згорнути — або Esc" : "на весь екран"}
          aria-label={full ? "згорнути журнал" : "журнал на весь екран"}
        >
          {/* Кути назовні — розгорнути, кути всередину — згорнути. */}
          <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden>
            <path
              d={
                full
                  ? "M2 5H5V2M12 5H9V2M12 9H9V12M2 9H5V12"
                  : "M5.5 2H2V5.5M8.5 2H12V5.5M12 8.5V12H8.5M2 8.5V12H5.5"
              }
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </button>
      </div>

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
    </div>
  );
}
