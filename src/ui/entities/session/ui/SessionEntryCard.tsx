import { useState } from "react";
import type { SessionEntry } from "@/shared/api";
import { cn, fmt } from "@/shared/lib";
import { Badge, Button } from "@/shared/ui";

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

const TONE: Record<SessionEntry["role"], string> = {
  user: "border-l-muted-foreground/40",
  assistant: "border-l-primary/60",
  system: "border-l-warning/60",
};

const isToolResult = (entry: SessionEntry) => entry.text.startsWith("〔");

export function SessionEntryCard({ entry }: { entry: SessionEntry }) {
  const [open, setOpen] = useState(entry.role === "assistant" && !isToolResult(entry));
  const collapsible = entry.text.length > 400 || isToolResult(entry);
  const shown = open || !collapsible ? entry.text : `${entry.text.slice(0, 300)}…`;
  const usage = entry.usage;

  return (
    <article className={cn("bg-sunken grid gap-2 rounded-md border-l-2 p-2.5", TONE[entry.role])}>
      <header className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="outline">{ROLE[entry.role]}</Badge>
        {entry.ts && <span>{fmt.time(entry.ts)}</span>}
        {usage && (usage.cacheWrite > 0 || usage.cacheRead > 0) && (
          <span className="font-mono tabular-nums">
            {fmt.tokens(usage.cacheWrite)} запис · {fmt.tokens(usage.cacheRead)} читання
            {usage.output > 0 && ` · ${fmt.tokens(usage.output)} вихід`}
          </span>
        )}
        {collapsible && (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setOpen((v) => !v)}>
            {open ? "згорнути" : "розгорнути"}
          </Button>
        )}
      </header>

      {entry.tools.length > 0 && (
        <div className="grid gap-1">
          {entry.tools.map((tool, i) => (
            <div className="text-xs" key={i}>
              <b className="text-primary font-mono">{tool.name}</b>{" "}
              <span className="text-muted-foreground">{tool.brief}</span>
            </div>
          ))}
        </div>
      )}

      {shown && (
        <pre className="text-foreground/90 max-h-[60vh] overflow-auto font-mono text-xs whitespace-pre-wrap">
          {shown}
        </pre>
      )}
    </article>
  );
}
