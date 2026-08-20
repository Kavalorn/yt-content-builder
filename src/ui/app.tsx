import {StrictMode, useCallback, useEffect, useState} from "react";
import { createRoot } from "react-dom/client";
import { NewJobForm } from "./NewJobForm";
import { JobView } from "./JobView";
import type { JobSummary } from "./api";
import { api } from "./api";

function App() {
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    setJobs(await api.jobs());
  }, []);

  useEffect(() => {
    void refresh();
    void api.health().then((h) => setProblems(h.problems));
    // Список оновлюється рідко й дешево: детальний стан задачі і так приходить
    // потоком, а тут потрібно лише не проґавити появу нової задачі.
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [refresh]);

  return (
    <div className="wrap">
      <header className="top">
        <h1>
          yt<span>·</span>content<span>·</span>builder
        </h1>
        <span className="muted small">сценарій → озвучка → музика → сцени → рендер</span>
      </header>

      {problems.length > 0 && (
        <div className="banner">
          <b>Оточення не готове:</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid">
        <div>
          <NewJobForm
            onCreated={(id) => {
              setSelected(id);
              void refresh();
            }}
          />

          <div className="card" style={{ marginTop: 16 }}>
            <h2>Задачі</h2>
            <div className="jobs">
              {jobs.length === 0 && <div className="muted small">поки порожньо</div>}
              {jobs.map((job) => (
                <button
                  key={job.id}
                  className={`job-item${selected === job.id ? " active" : ""}`}
                  onClick={() => setSelected(job.id)}
                >
                  <div className="t">{job.title}</div>
                  <div className="muted small">
                    {statusLabel(job.status)} · {Math.round(job.target_sec / 60)} хв
                    {job.cost_usd > 0 && ` · $${job.cost_usd.toFixed(2)}`}
                  </div>
                  <div className="pills">
                    {job.steps.map((s) => (
                      <span key={s.key} className={`pill ${s.status}`} title={s.key} />
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          {selected ? (
            <JobView
              jobId={selected}
              onDeleted={() => {
                setSelected(null);
                void refresh();
              }}
            />
          ) : (
            <div className="card">
              <h2>Нічого не вибрано</h2>
              <p className="muted small" style={{ margin: 0 }}>
                Створіть задачу ліворуч або оберіть наявну. Повний прогін
                двадцятихвилинного відео триває кілька годин — вкладку можна закрити,
                робота йде на сервері.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: "у черзі",
    running: "працює",
    waiting: "чекає на вас",
    done: "готово",
    failed: "помилка",
    cancelled: "скасовано",
  };
  return map[status] ?? status;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
