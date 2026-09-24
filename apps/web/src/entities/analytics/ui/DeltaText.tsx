import { ArrowDownRightIcon, ArrowUpRightIcon } from "lucide-react";
import { cn } from "@/shared/lib";
import type { Delta } from "../model/metrics";

/**
 * Зміна до попереднього проміжку.
 *
 * Напрям несуть і колір, і стрілка: колір сам по собі губиться і для тих, хто
 * не розрізняє червоне й зелене, і на сірому екрані телефона.
 */
export function DeltaText({ delta, suffix, className }: { delta: Delta; suffix?: string; className?: string }) {
  const Icon = delta.tone === "down" ? ArrowDownRightIcon : ArrowUpRightIcon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs",
        delta.tone === "up" && "text-success",
        delta.tone === "down" && "text-destructive",
        delta.tone === "flat" && "text-muted-foreground",
        className,
      )}
    >
      {delta.tone !== "flat" && <Icon className="size-3.5 shrink-0" aria-hidden />}
      <span className="tabular-nums">{delta.text}</span>
      {suffix && <span className="text-muted-foreground ml-1">{suffix}</span>}
    </span>
  );
}
