import type { ReactNode } from "react";
import { cx } from "../lib";

/** Приглушений рядок: пояснення, «порожньо», «завантажую…». */
export const Note = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cx("note", className)}>{children}</p>
);
