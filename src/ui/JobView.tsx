import { useCallback, useEffect, useRef, useState } from "react";
import {
  api,
  STEP_TITLES,
  type JobDetail,
  type LiveCall,
  type LogEvent,
  type Step,
  type StepKey,
} from "./api";
import { LiveBar } from "./LiveBar";
import { Models } from "./Models";
import { Sessions } from "./Sessions";
import { StepGate } from "./StepGate";

const fmtDuration = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

function elapsed(step: Step): string | null {
  if (!step.started_at) return null;
  const end = step.finished_at ?? Date.now();
  const sec = Math.round((end - step.started_at) / 1000);
  if (sec < 60) return `${sec} с`;
  return `${Math.floor(sec / 60)} хв`;
}

export function JobView({ jobId, onDeleted }: { jobId: string; onDeleted: () => void }) {
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [events, setEvents] = useState<LogEvent[]>([]);
  const [live, setLive] = useState<LiveCall | null>(null);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  const reload = useCallback(async () => {
    try {
      setDetail(await api.job(jobId));
    } catch (err) {
      setError((err as Error).message);
    }
  }, [jobId]);

  useEffect(() => {
    setEvents([]);
    setDetail(null);
    setLive(null);
    void reload();

    // Вкладку могли відкрити посеред годинного виклику — тоді в потоці ще
    // нічого не було, і поточний стан треба спитати окремо.
    void api.live(jobId).then(setLive).catch(() => setLive(null));

    const source = new EventSource(`/api/jobs/${jobId}/events`);
    source.onmessage = (message) => {
      const event = JSON.parse(message.data) as LogEvent;
      if (event.level === "ping") return;
      // Службова подія «стан змінився» приходить без тексту — вона лише привід
      // перечитати картку, а в журналі їй робити нічого.
      if (event.level === "state") {
        void reload();
        return;
      }
      // Знімок виклику приходить двічі на секунду й у журнал не потрапляє:
      // порожнє повідомлення означає, що виклик завершився.
      if (event.level === "live") {
        setLive(event.message ? (JSON.parse(event.message) as LiveCall) : null);
        return;
      }
      setEvents((prev) => [...prev.slice(-4000), event]);
    };
    source.onerror = () => {
      /* EventSource перепідключається сам */
    };

    return () => source.close();
  }, [jobId, reload]);

  useEffect(() => {
    const el = logRef.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [events]);

  if (error) return <div className="card"><div className="err">{error}</div></div>;
  if (!detail) return <div className="card"><span className="muted">завантажую…</span></div>;

  const { job, steps } = detail;
  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await reload();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="card">
      <div className="row spread" style={{ alignItems: "flex-start" }}>
        <div>
          <h2 style={{ marginBottom: 6 }}>{job.title}</h2>
          <div>
            <span className="stat">
              ціль <b>{Math.round(job.target_sec / 60)} хв</b>
            </span>
            {job.state.voiceSec && (
              <span className="stat">
                озвучка <b>{fmtDuration(job.state.voiceSec)}</b>
              </span>
            )}
            {job.composition_id && (
              <span className="stat">
                композиція <b>{job.composition_id}</b>
              </span>
            )}
            <span className="stat">
              витрачено <b>${job.cost_usd.toFixed(2)}</b>
            </span>
          </div>
        </div>
        <div className="row">
          {(job.status === "running" || job.status === "pending") && (
            <button className="ghost small" onClick={() => act(() => api.cancel(job.id))}>
              зупинити
            </button>
          )}
          <button
            className="ghost small"
            onClick={() => {
              if (confirm("Видалити задачу? Файли на диску лишаться.")) {
                void api.remove(job.id).then(onDeleted);
              }
            }}
          >
            видалити
          </button>
        </div>
      </div>

      {job.error && <div className="err">{job.error}</div>}

      <LiveBar live={live} />

      <Sessions job={job} />
      <Models jobId={job.id} />

      <div style={{ marginTop: 12 }}>
        {steps.map((step) => (
          <div className="step" key={step.key}>
            <div className="step-head">
              <span className={`dot ${step.status}`} />
              <span className="step-title">{STEP_TITLES[step.key as StepKey]}</span>
              <span className="muted small">
                {elapsed(step) && `${elapsed(step)} · `}
                {step.cost_usd > 0 && `$${step.cost_usd.toFixed(2)} · `}
                {step.status}
              </span>
              <span className="toggle">
                <button
                  className={step.mode === "auto" ? "on" : ""}
                  onClick={() => act(() => api.setMode(job.id, step.key, "auto"))}
                >
                  авто
                </button>
                <button
                  className={step.mode === "confirm" ? "on" : ""}
                  onClick={() => act(() => api.setMode(job.id, step.key, "confirm"))}
                >
                  підтвердити
                </button>
              </span>
              {(step.status === "failed" || step.status === "done") && (
                <button
                  className="ghost small"
                  onClick={() => act(() => api.retry(job.id, step.key))}
                >
                  перезапустити
                </button>
              )}
            </div>

            {step.error && <div className="err">{step.error}</div>}

            <StepGate
              job={job}
              step={step}
              onAction={(body) => act(() => api.approve(job.id, body))}
              onRetry={() => act(() => api.retry(job.id, step.key))}
            />
          </div>
        ))}
      </div>

      <div
        className="log"
        ref={logRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
      >
        {events.length === 0 && <div className="muted">журнал порожній</div>}
        {events.map((event) => (
          <div key={event.id} className={event.level}>
            <span className="debug">
              {new Date(event.ts).toLocaleTimeString("uk-UA")}{" "}
              {event.step_key ? `[${event.step_key}] ` : ""}
            </span>
            {event.message}
          </div>
        ))}
      </div>
    </div>
  );
}
