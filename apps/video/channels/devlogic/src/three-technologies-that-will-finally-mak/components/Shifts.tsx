import React from "react";
import { StageRail } from "../../shared/StageRail";
import { C } from "../../shared/theme";

/**
 * The three shifts promised in act 1 and paid off one per act afterwards.
 *
 * They live in one place because the film points at them four times, and the
 * whole retention promise depends on the viewer recognising the same three
 * names in the same three positions every time — a rail whose labels drift
 * between acts is a rail nobody can hold in their head.
 */
export const SHIFTS = [
  { label: "Expert offloading", sub: "software" },
  { label: "Unified memory", sub: "silicon" },
  { label: "1-bit weights", sub: "mathematics" },
];

export const ShiftRail: React.FC<{
  active?: number | null;
  activeAt?: number;
  done?: number[];
  delay?: number;
  delays?: number[];
  stagger?: number;
  width?: number;
  size?: number;
}> = ({ active = null, activeAt, done, delay, delays, stagger, width = 1500, size = 26 }) => (
  <StageRail
    stages={SHIFTS}
    accent={C.neon}
    active={active}
    activeAt={activeAt}
    done={done}
    delay={delay}
    delays={delays}
    stagger={stagger}
    width={width}
    size={size}
  />
);
