import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A single unit as the film describes it: "basically a number that goes up".
 * The ring is the activation, filled clockwise; the core brightens with it.
 * `level` is computed by the caller from its own narration timestamps, so one
 * neuron can fire, drop and fire again inside a scene.
 */
export const Neuron: React.FC<{
  level?: number;
  size?: number;
  accent?: string;
  label?: string;
  sub?: string;
  value?: string;
  delay?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({
  level = 0,
  size = 160,
  accent = C.neon,
  label,
  sub,
  value,
  delay = 0,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const r = 42;
  const circ = 2 * Math.PI * r;
  const lv = Math.max(0, Math.min(1, level));

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        opacity: enter,
        translate: `0px ${(1 - enter) * 20}px`,
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: size,
          height: size,
          borderRadius: "50%",
          boxShadow: lv > 0.02 ? glow(accent, 0.4 + lv * 1.4) : "none",
        }}
      >
        <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", inset: 0 }}>
          <circle cx={50} cy={50} r={47} fill="#161A1F" stroke={`${accent}33`} strokeWidth={1.5} />
          <circle cx={50} cy={50} r={r} fill="none" stroke="#2A323A" strokeWidth={6} />
          <circle
            cx={50}
            cy={50}
            r={r}
            fill="none"
            stroke={accent}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={`${circ * lv} ${circ}`}
            transform="rotate(-90 50 50)"
          />
          <circle cx={50} cy={50} r={30} fill={accent} opacity={0.06 + lv * 0.3} />
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {children ??
            (value !== undefined ? (
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: size * 0.2,
                  color: lv > 0.5 ? C.white : C.gray,
                  fontWeight: 700,
                }}
              >
                {value}
              </span>
            ) : null)}
        </div>
      </div>
      {label ? (
        <div style={{ fontFamily: F.mono, fontSize: Math.max(20, size * 0.16), color: C.white }}>
          {label}
        </div>
      ) : null}
      {sub ? (
        <div style={{ fontFamily: F.regular, fontSize: 22, color: C.gray, marginTop: -6 }}>{sub}</div>
      ) : null}
    </div>
  );
};

/** Activation that spikes on each given frame and settles back. */
export const spikes = (frame: number, at: number[], peak = 1, rest = 0.12) => {
  let v = rest;
  for (const a of at) {
    v = Math.max(
      v,
      interpolate(frame, [a, a + 5, a + 50], [rest, peak, rest], clamp),
    );
  }
  return v;
};
