import { Button, ErrorNote, Note } from "@/shared/ui";
import { entriesOf, sessionRawUrl, SessionEntryCard, useSessionTail } from "@/entities/session";
import { useInspectedSession } from "../model/store";

/**
 * Стрічка розмови, як її бачить `claude --resume`.
 *
 * Сторінки приходять від хвоста до початку, тож «показати ще» довантажує
 * старіше, а не новіше — і саме тому це кнопка, а не нескінченний скрол:
 * випадково доїхати до початку 71-мегабайтної стрічки не має шансів ніхто.
 */
export function SessionReader() {
  const sessionId = useInspectedSession((s) => s.sessionId);
  const close = useInspectedSession((s) => s.close);
  const tail = useSessionTail(sessionId ?? "");

  if (!sessionId) return null;
  if (tail.isError) return <ErrorNote error={tail.error} />;
  if (!tail.data) return <Note>читаю стрічку…</Note>;

  const entries = entriesOf(tail.data.pages);
  const newest = tail.data.pages[0];

  return (
    <div className="session-reader">
      <div className="row spread">
        <span className="note">
          {entries.length} з {newest?.total ?? 0} записів ·{" "}
          {Math.round((newest?.bytes ?? 0) / 1024)} КБ
        </span>
        <div className="row">
          <a className="link" href={sessionRawUrl(sessionId)} target="_blank" rel="noreferrer">
            сирий .jsonl
          </a>
          <Button variant="quiet" size="sm" onClick={close}>
            закрити
          </Button>
        </div>
      </div>

      {tail.hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          disabled={tail.isFetchingNextPage}
          onClick={() => void tail.fetchNextPage()}
        >
          {tail.isFetchingNextPage ? "читаю…" : "показати старіші записи"}
        </Button>
      )}

      <div className="entries">
        {entries.map((entry) => (
          <SessionEntryCard key={entry.i} entry={entry} />
        ))}
      </div>
    </div>
  );
}
