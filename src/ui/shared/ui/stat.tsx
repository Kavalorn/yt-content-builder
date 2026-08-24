import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib";

/** Пара «підпис — значення». З них складається вся телеметрія в картках. */
function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="text-muted-foreground inline-flex items-baseline gap-1 text-xs">
      {label} <b className="text-foreground font-medium">{children}</b>
    </span>
  );
}

function Stats({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-wrap items-baseline gap-x-4 gap-y-1", className)} {...props} />;
}

export { Stat, Stats };
