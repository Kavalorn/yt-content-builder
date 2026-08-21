import type { ReactNode } from "react";
import { cx } from "../lib";

export function Alert({
  tone = "error",
  title,
  children,
}: {
  tone?: "error" | "warn";
  title?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={cx("alert", `alert-${tone}`)}>
      {title && <b className="alert-title">{title}</b>}
      {children}
    </div>
  );
}

/** Помилка мутації або запиту — приймає те, що прилетіло в catch. */
export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <Alert>{error instanceof Error ? error.message : String(error)}</Alert>;
}
