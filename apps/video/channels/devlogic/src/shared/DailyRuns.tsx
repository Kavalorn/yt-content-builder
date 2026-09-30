import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type RunPhase = {
  /** First day of the phase, 1-based, inclusive. */
  from: number;
  /** Last day of the phase, 1-based, inclusive. */
  to: number;
  label: string;
  sub?: string;
  color?: string;
  at?: number;
};

export type RunPin = {
  /** Day the pin stands on, 1-based. Values past `days` are allowed — the
   * strip reserves the room — so a verdict can sit after the last run. */
  day: number;
  label: string;
  sub?: string;
  color?: string;
  at?: number;
};

/**
 * A fixed schedule of daily runs, drawn as one cell per day: which days have
 * run, which were missed, which are still ahead — and the protocol's phases
 * bracketed underneath (baseline, then the windows that get compared to it).
 *
 * Not `DayStrip`: that is a month of calendar dates with one span, for "this
 * shipped on the 12th". Not `CalendarStrip`: months, for forecasts. Not
 * `TimeRuler`: continuous time with no notion of a run. The claim here is a
 * count against a commitment — "6 of 30 in, none missed" — so the unit is the
 * run itself, a missed run keeps its slot (striking it out would hide it), and
 * the phases are part of the picture because the verdict depends on them.
 *
 * `filled` days light up between `fillFrom` and `fillTo`; `missed` lists day
 * numbers that ran and failed to produce data. `pins` stand above the row.
 */
export const DailyRuns: React.FC<{
  days: number;
  filled?: number;
  fillFrom?: number;
  fillTo?: number;
  missed?: number[];
  phases?: RunPhase[];
  pins?: RunPin[];
  startLabel?: string;
  endLabel?: string;
  numbers?: boolean;
  width?: number;
  cellHeight?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  days,
  filled = 0,
  fillFrom = 0,
  fillTo,
  missed = [],
  phases = [],
  pins = [],
  startLabel,
  endLabel,
  numbers = true,
  width = 1560,
  cellHeight = 74,
  accent = C.neon,
  delay = 0,
  stagger = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  const extra = Math.max(0, Math.ceil(Math.max(0, ...pins.map((p) => p.day)) - days));
  const slots = days + extra;
  const gap = Math.max(4, Math.round(width / slots / 7));
  const pitch = (width + gap) / slots;
  const cell = pitch - gap;
  const cx = (day: number) => (day - 1) * pitch + cell / 2;

  const end = fillTo ?? fillFrom + 1;
  const count =
    filled > 0 ? interpolate(frame, [fillFrom, Math.max(fillFrom + 1, end)], [0, filled], clamp) : 0;

  const pinRoom = pins.length ? 96 : 0;
  const phaseRoom = phases.length ? 104 : 0;
  const labelRoom = startLabel || endLabel ? 40 : 0;

  return (
    <div
      style={{
        position: "relative",
        width,
        height: pinRoom + cellHeight + labelRoom + phaseRoom,
        ...style,
      }}
    >
      {Array.from({ length: days }, (_, i) => {
        const day = i + 1;
        const e = interpolate(frame, [delay + i * stagger, delay + i * stagger + 10], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        const on = Math.max(0, Math.min(1, count - i));
        const miss = missed.includes(day) && on > 0;
        const fill = miss ? "transparent" : on > 0 ? accent : C.panelSoft;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: i * pitch,
              top: pinRoom,
              width: cell,
              height: cellHeight,
              borderRadius: Math.min(12, cell * 0.22),
              background: fill,
              opacity: e * (on > 0 ? 0.35 + 0.65 * on : 1),
              translate: `0px ${interpolate(e, [0, 1], [12, 0])}px`,
              border: `2px solid ${miss ? C.danger : on > 0 ? accent : `${C.gray}33`}`,
              boxShadow: on > 0 && !miss ? glow(accent, 0.7 * on) : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.mono,
              fontSize: Math.min(24, cell * 0.42),
              fontWeight: 700,
              color: miss ? C.danger : on > 0 ? C.bgDeep : `${C.gray}88`,
            }}
          >
            {miss ? "×" : numbers ? day : null}
          </div>
        );
      })}

      {startLabel ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: pinRoom + cellHeight + 10,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            opacity: interpolate(frame, [delay + 6, delay + 20], [0, 1], clamp),
          }}
        >
          {startLabel}
        </div>
      ) : null}
      {endLabel ? (
        <div
          style={{
            position: "absolute",
            left: (days - 1) * pitch + cell,
            top: pinRoom + cellHeight + 10,
            translate: "-100% 0px",
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            whiteSpace: "nowrap",
            opacity: interpolate(frame, [delay + 6, delay + 20], [0, 1], clamp),
          }}
        >
          {endLabel}
        </div>
      ) : null}

      {phases.map((p, i) => {
        const at = p.at ?? delay + 10 + i * 8;
        const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
        const color = p.color ?? C.teal;
        const left = (p.from - 1) * pitch;
        const w = (p.to - p.from) * pitch + cell;
        const top = pinRoom + cellHeight + labelRoom + 14;
        return (
          <div key={i} style={{ position: "absolute", left, top, width: w, opacity: e }}>
            <div
              style={{
                height: 14,
                borderLeft: `3px solid ${color}`,
                borderRight: `3px solid ${color}`,
                borderBottom: `3px solid ${color}`,
                borderRadius: "0 0 6px 6px",
                scale: `${e} 1`,
                transformOrigin: "left center",
              }}
            />
            <div
              style={{
                marginTop: 12,
                textAlign: "center",
                fontFamily: F.bold,
                fontSize: 28,
                color: color === C.teal ? C.white : color,
                whiteSpace: "nowrap",
              }}
            >
              {p.label}
            </div>
            {p.sub ? (
              <div
                style={{
                  textAlign: "center",
                  fontFamily: F.mono,
                  fontSize: 20,
                  color: C.gray,
                  marginTop: 4,
                  whiteSpace: "nowrap",
                }}
              >
                {p.sub}
              </div>
            ) : null}
          </div>
        );
      })}

      {pins.map((p, i) => {
        const at = p.at ?? delay + 20;
        const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const color = p.color ?? accent;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx(p.day),
              top: 0,
              height: pinRoom + cellHeight,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              translate: `-50% ${interpolate(e, [0, 1], [-12, 0])}px`,
              opacity: e,
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 26,
                color,
                whiteSpace: "nowrap",
                textShadow: `0 0 18px ${color}55`,
              }}
            >
              {p.label}
            </div>
            {p.sub ? (
              <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, whiteSpace: "nowrap" }}>
                {p.sub}
              </div>
            ) : null}
            <div style={{ flex: 1, width: 3, background: color, marginTop: 6, borderRadius: 2 }} />
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 8,
                background: color,
                boxShadow: glow(color, 1),
                marginBottom: cellHeight / 2 - 8,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
