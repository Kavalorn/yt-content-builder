import React from "react";
import { useEnter } from "./theme";

/**
 * Timed entrance wrapper: fade plus a short slide.
 *
 * Exists because the natural way to stagger a list — calling `useEnter()`
 * inside `.map()` — breaks the rules of hooks. Wrapping each item in a
 * component moves the hook back to a component top level, so staggered rows
 * stay one line of JSX instead of a hand-written index component per act.
 */
export const Reveal: React.FC<{
  /** Frame at which the entrance starts. */
  delay?: number;
  /** Length of the entrance, in frames. */
  duration?: number;
  /** Vertical offset it slides in from, in pixels. */
  y?: number;
  /** Horizontal offset it slides in from, in pixels. */
  x?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ delay = 0, duration = 12, y = 20, x = 0, children, style }) => {
  const enter = useEnter(delay, duration);

  return (
    <div
      style={{
        opacity: enter,
        transform: `translate(${(1 - enter) * x}px, ${(1 - enter) * y}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
