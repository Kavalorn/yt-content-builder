import type { ReactNode } from "react";
import { cx } from "../lib";

export function Card({
  title,
  aside,
  className,
  children,
}: {
  title?: ReactNode;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("card", className)}>
      {(title || aside) && (
        <header className="card-head">
          {typeof title === "string" ? <h2>{title}</h2> : title}
          {aside && <div className="card-aside">{aside}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
