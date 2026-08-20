import { useEffect, useState } from "react";
import { api, type SessionEntry, type SessionPage } from "./api";

/**
 * Перегляд стрічки розмови.
 *
 * Читається з `~/.claude/projects/<...>/<uuid>.jsonl` — того самого файлу, який
 * Claude Code відкриває через `claude --resume`. Найбільша стрічка на цій машині
 * важить 71 МБ, тож сервер віддає хвіст, а не файл: сюди приходить остання
 * сторінка, старіше добирається кнопкою.
 *
 * Відповіді інструментів згорнуті за замовчуванням. Саме вони й складають майже
 * весь обсяг — розгорнута стрічка на сорок кроків нечитабельна.
 */

const ROLE_LABEL: Record<SessionEntry["role"], string> = {
  user: "запит",
  assistant: "модель",
  system: "система",
};

const fmtTokens = (n: number) =>
  n >= 1_000_000 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);

function Entry({ entry }: { entry: SessionEntry }) {
  const [open, setOpen] = useState(entry.role === "assistant" && !entry.text.startsWith("〔"));
  const collapsible = entry.text.length > 400 || entry.text.startsWith("〔");
  const shown = open || !collapsible ? entry.text : `${entry.text.slice(0, 300)}…`;

  return (
    <div className={`entry ${entry.role}`}>
      <div className="entry-head">
        <span className="entry-role">{ROLE_LABEL[entry.role]}</span>
        {entry.ts && (
          <span className="muted small">
            {new Date(entry.ts).toLocaleTimeString("uk-UA")}
          </span>
        )}
        {entry.usage && (entry.usage.cacheWrite > 0 || entry.usage.cacheRead > 0) && (
          <span className="muted small">
            {fmtTokens(entry.usage.cacheWrite)} запис · {fmtTokens(entry.usage.cacheRead)} читання
            {entry.usage.output > 0 && ` · ${fmtTokens(entry.usage.output)} вихід`}
          </span>
        )}
        {collapsible && (
          <button className="ghost small" onClick={() => setOpen((v) => !v)}>
            {open ? "згорнути" : "розгорнути"}
          </button>
        )}
      </div>

      {entry.tools.length > 0 && (
        <div className="entry-tools">
          {entry.tools.map((tool, i) => (
            <div className="tool" key={i}>
              <b>{tool.name}</b> <span className="muted">{tool.brief}</span>
            </div>
          ))}
        </div>
      )}

      {shown && <pre className="entry-text">{shown}</pre>}
    </div>
  );
}

export function SessionView({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const [page, setPage] = useState<SessionPage | null>(null);
  const [older, setOlder] = useState<SessionEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPage(null);
    setOlder([]);
    setError(null);
    api
      .session(sessionId, { limit: 200 })
      .then(setPage)
      .catch((err) => setError((err as Error).message));
  }, [sessionId]);

  const from = older[0]?.i ?? page?.from ?? 0;

  async function loadOlder() {
    setBusy(true);
    try {
      const previous = await api.session(sessionId, { before: from, limit: 200 });
      setOlder((prev) => [...previous.entries, ...prev]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <div className="err">{error}</div>;
  if (!page) return <div className="muted small">читаю стрічку…</div>;

  const entries = [...older, ...page.entries];

  return (
    <div className="session-view">
      <div className="row spread">
        <span className="muted small">
          {entries.length} з {page.total} записів · {Math.round(page.bytes / 1024)} КБ
        </span>
        <div className="row">
          <a className="small" href={api.sessionRawUrl(sessionId)} target="_blank" rel="noreferrer">
            сирий .jsonl
          </a>
          <button className="ghost small" onClick={onClose}>
            закрити
          </button>
        </div>
      </div>

      {from > 0 && (
        <button className="ghost small" disabled={busy} onClick={loadOlder}>
          {busy ? "читаю…" : `показати ще ${Math.min(200, from)} записів вище`}
        </button>
      )}

      <div className="entries">
        {entries.map((entry) => (
          <Entry key={entry.i} entry={entry} />
        ))}
      </div>
    </div>
  );
}
