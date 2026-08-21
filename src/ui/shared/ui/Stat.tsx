import type { ReactNode } from "react";

/** Пара «підпис — значення». З них складається вся телеметрія в картках. */
export function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="stat">
      {label} <b>{children}</b>
    </span>
  );
}

export const Stats = ({ children }: { children: ReactNode }) => (
  <div className="stats">{children}</div>
);
