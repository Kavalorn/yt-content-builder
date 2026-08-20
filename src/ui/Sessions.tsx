import { useEffect, useState } from "react";
import { api, type ClaudeCall, type Job } from "./api";
import { SessionView } from "./SessionView";

/**
 * Куди пішли токени.
 *
 * Рядок на кожне звернення до Claude. Виклики самі по собі дорогі й довгі, тож
 * головне тут не гроші, а те, з чого вони склались: запис у кеш, читання й
 * скільки ходів модель зробила, щоб дійти до результату.
 */

const fmtTokens = (n: number) =>
  n >= 1_000_000 ? `${(n / 1e6).toFixed(2)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);

const shortModel = (model: string | null) =>
  model?.replace(/^claude-/, "").replace(/-\d{8}$/, "") ?? "—";

function Chip({ label, id }: { label: string; id: string | null }) {
  const [copied, setCopied] = useState(false);
  if (!id) return null;

  return (
    <span
      className="session-chip"
      title={`${id} — натисніть, щоб скопіювати`}
      onClick={() => {
        void navigator.clipboard.writeText(id).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        });
      }}
    >
      {label} <b>{copied ? "скопійовано" : id.slice(0, 8)}</b>
    </span>
  );
}

export function Sessions({ job }: { job: Job }) {
  const [calls, setCalls] = useState<ClaudeCall[] | null>(null);
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    void api.calls(job.id).then(setCalls).catch(() => setCalls([]));
  }, [open, job.id, job.cost_usd]);

  const sessions = [
    { label: "сценарій", id: job.script_session_id },
    { label: "сцени", id: job.scenes_session_id },
  ].filter((s) => s.id);

  if (sessions.length === 0 && !open) return null;

  const totals = (calls ?? []).reduce(
    (acc, c) => ({
      write: acc.write + c.cache_write,
      read: acc.read + c.cache_read,
      out: acc.out + c.out_tokens,
      cost: acc.cost + c.cost_usd,
    }),
    { write: 0, read: 0, out: 0, cost: 0 },
  );

  return (
    <div className="sessions">
      <div className="row" style={{ flexWrap: "wrap" }}>
        {sessions.map((s) => (
          <Chip key={s.label} label={s.label} id={s.id} />
        ))}
        <button className="ghost small" onClick={() => setOpen((v) => !v)}>
          {open ? "сховати витрати" : "куди пішли токени"}
        </button>
      </div>

      {open && (
        <>
          {!calls && <div className="muted small">рахую…</div>}

          {calls && calls.length === 0 && (
            <div className="muted small">жодного звернення до Claude ще не було</div>
          )}

          {calls && calls.length > 0 && (
            <table className="calls">
              <thead>
                <tr>
                  <th>виклик</th>
                  <th>модель</th>
                  <th className="num">ходів</th>
                  <th className="num">запис</th>
                  <th className="num">читання</th>
                  <th className="num">вихід</th>
                  <th className="num">$</th>
                </tr>
              </thead>
              <tbody>
                {calls.map((call) => (
                  <tr key={call.id}>
                    <td>
                      <span className="muted small">{call.step_key}</span> {call.label}
                    </td>
                    <td className="muted small">{shortModel(call.model)}</td>
                    <td className="num">{call.num_turns}</td>
                    <td className="num">{fmtTokens(call.cache_write)}</td>
                    <td className="num muted">{fmtTokens(call.cache_read)}</td>
                    <td className="num muted">{fmtTokens(call.out_tokens)}</td>
                    <td className="num">{call.cost_usd.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>разом за {calls.length} викликів</td>
                  <td className="num">{fmtTokens(totals.write)}</td>
                  <td className="num">{fmtTokens(totals.read)}</td>
                  <td className="num">{fmtTokens(totals.out)}</td>
                  <td className="num">{totals.cost.toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          )}

          <div className="row" style={{ flexWrap: "wrap" }}>
            {sessions.map((s) => (
              <button
                key={s.label}
                className="ghost small"
                onClick={() => setViewing(viewing === s.id ? null : s.id!)}
              >
                {viewing === s.id ? `сховати стрічку «${s.label}»` : `переглянути «${s.label}»`}
              </button>
            ))}
          </div>

          {viewing && <SessionView sessionId={viewing} onClose={() => setViewing(null)} />}
        </>
      )}
    </div>
  );
}
