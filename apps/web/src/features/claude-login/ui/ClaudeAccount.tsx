"use client";

import { cn } from "@/shared/lib";
import { useClaudeLogin } from "../api/login";
import { ClaudeLogin } from "./ClaudeLogin";

/**
 * Вхід Claude Code у панелі провайдерів. Коли виклики падали на вході, рядок
 * жовтий і з текстом самого CLI; коли ні — лишається тихою кнопкою, щоб
 * увійти заново наперед.
 */
export function ClaudeAccount() {
  const { data } = useClaudeLogin();
  const problem = data?.problem ?? null;

  return (
    <div
      className={cn(
        "grid gap-1.5",
        problem && "border-warning/40 bg-warning/5 rounded-md border px-2.5 py-1.5",
      )}
    >
      {problem && <span className="text-warning text-sm">{problem}</span>}
      <ClaudeLogin label={problem ? "увійти в Claude" : "увійти заново"} />
    </div>
  );
}
