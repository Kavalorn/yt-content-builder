import type { ComponentProps } from "react";
import { cn, fmt } from "@/shared/lib";

/**
 * Рядок журналу.
 *
 * Рівень — це колір і нічого більше. Репліки моделі приглушені й курсивом: їх
 * на порядок більше, ніж усього іншого, тож очі мають чіплятись за рядки
 * кроків, а сказане моделлю — читатись тоді, коли його шукають.
 */
const LEVEL: Record<string, string> = {
  debug: "text-muted-foreground/70",
  talk: "text-success/90 italic",
  warn: "text-warning",
  error: "text-destructive",
};

function LogLine({
  level,
  ts,
  prefix,
  children,
}: {
  level?: string;
  ts?: number;
  prefix?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("break-words whitespace-pre-wrap", level && LEVEL[level])}>
      {(ts !== undefined || prefix) && (
        <span className="text-muted-foreground/60">
          {ts !== undefined ? fmt.time(ts) : ""} {prefix ?? ""}
        </span>
      )}
      {children}
    </div>
  );
}

/** Вікно журналу: моноширинний текст із власною прокруткою. */
function LogBox({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "bg-sunken grid gap-0.5 overflow-y-auto rounded-md border p-2.5 font-mono text-xs leading-relaxed",
        className,
      )}
      {...props}
    />
  );
}

export { LogBox, LogLine };
