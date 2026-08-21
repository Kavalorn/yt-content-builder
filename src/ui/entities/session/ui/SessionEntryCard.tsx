import { useState } from "react";
import type { SessionEntry } from "@/shared/api";
import { fmt } from "@/shared/lib";
import { Button } from "@/shared/ui";

/**
 * Один запис стрічки.
 *
 * Відповіді інструментів згорнуті за замовчуванням — саме вони складають
 * майже весь обсяг, і розгорнута стрічка на сорок ходів нечитабельна. Стан
 * розгортання локальний: він стосується цього рядка й нікого більше.
 */

const ROLE: Record<SessionEntry["role"], string> = {
  user: "запит",
  assistant: "модель",
  system: "система",
};

const isToolResult = (entry: SessionEntry) => entry.text.startsWith("〔");

export function SessionEntryCard({ entry }: { entry: SessionEntry }) {
  const [open, setOpen] = useState(entry.role === "assistant" && !isToolResult(entry));
  const collapsible = entry.text.length > 400 || isToolResult(entry);
  const shown = open || !collapsible ? entry.text : `${entry.text.slice(0, 300)}…`;
  const usage = entry.usage;

  return (
    <article className={`entry entry-${entry.role}`}>
      <header className="entry-head">
        <span className="entry-role">{ROLE[entry.role]}</span>
        {entry.ts && <span className="note">{fmt.time(entry.ts)}</span>}
        {usage && (usage.cacheWrite > 0 || usage.cacheRead > 0) && (
          <span className="note">
            {fmt.tokens(usage.cacheWrite)} запис · {fmt.tokens(usage.cacheRead)} читання
            {usage.output > 0 && ` · ${fmt.tokens(usage.output)} вихід`}
          </span>
        )}
        {collapsible && (
          <Button variant="quiet" size="sm" onClick={() => setOpen((v) => !v)}>
            {open ? "згорнути" : "розгорнути"}
          </Button>
        )}
      </header>

      {entry.tools.length > 0 && (
        <div className="entry-tools">
          {entry.tools.map((tool, i) => (
            <div className="entry-tool" key={i}>
              <b>{tool.name}</b> <span className="note">{tool.brief}</span>
            </div>
          ))}
        </div>
      )}

      {shown && <pre className="entry-text">{shown}</pre>}
    </article>
  );
}
