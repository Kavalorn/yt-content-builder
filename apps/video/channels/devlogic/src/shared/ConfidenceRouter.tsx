import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type ConfidenceZone = {
  /** 0…1 bounds on the confidence axis. */
  from: number;
  to: number;
  label: string;
  icon?: IconName;
  accent?: string;
};

export type ConfidenceCase = {
  label: string;
  /** Model confidence, 0…1. */
  p: number;
  at: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A confidence score turned into an action: one axis from 0% to 100%, split by
 * the caller's thresholds into zones, each zone an action — act alone, hold,
 * hand to a person — and individual decisions dropping onto the axis at their
 * own confidence and lighting the zone they land in.
 *
 * `ReliabilityDiagram` answers whether a model's confidence can be believed;
 * this answers what an application *does* with a believable one. `BranchFork`
 * has two fixed outcomes and no scale, so it cannot say "same model, same kind
 * of question, different action, because the number was different". The
 * thresholds are drawn without figures on purpose: they belong to the product,
 * not to the model.
 */
export const ConfidenceRouter: React.FC<{
  zones: ConfidenceZone[];
  cases: ConfidenceCase[];
  axisLabel?: string;
  width?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  zones,
  cases,
  axisLabel = "model confidence",
  width = 1560,
  accent = C.neon,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const axisIn = interpolate(frame, [delay, delay + 18], [0, 1], { ...clamp, easing: EASE });
  const axisY = 300;
  const pinFall = 16;

  const zoneOf = (p: number) =>
    zones.findIndex((z, i) => p >= z.from && (p < z.to || (i === zones.length - 1 && p <= z.to)));

  const hits = zones.map(() => 0);
  cases.forEach((c) => {
    if (frame >= c.at + pinFall) {
      const z = zoneOf(c.p);
      if (z >= 0) hits[z] += 1;
    }
  });

  return (
    <div style={{ position: "relative", width, height: 520, ...style }}>
      {/* zone action cards */}
      {zones.map((z, i) => {
        const a = z.accent ?? accent;
        const zIn = interpolate(frame, [delay + 10 + i * stagger, delay + 24 + i * stagger], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        const lit = hits[i] > 0 ? 1 : 0;
        const left = z.from * width;
        const w = (z.to - z.from) * width;
        return (
          <React.Fragment key={z.label}>
            <div
              style={{
                position: "absolute",
                left: left + 8,
                top: 0,
                width: w - 16,
                height: 150,
                boxSizing: "border-box",
                borderRadius: 18,
                border: `1px solid ${lit ? a : `${C.gray}44`}`,
                background: lit ? `${a}14` : "rgba(26,30,35,0.85)",
                boxShadow: lit ? glow(a, 0.5) : "none",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                opacity: zIn,
                translate: `0px ${(1 - zIn) * 20}px`,
              }}
            >
              {z.icon ? <Icon name={z.icon} size={40} color={lit ? a : C.gray} /> : null}
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 32,
                  color: lit ? C.white : C.gray,
                  textAlign: "center",
                }}
              >
                {z.label}
              </div>
            </div>
            {/* zone band on the axis */}
            <div
              style={{
                position: "absolute",
                left,
                top: axisY - 10,
                width: w * axisIn,
                height: 20,
                background: `${a}${lit ? "55" : "26"}`,
                borderRadius: i === 0 ? "99px 0 0 99px" : i === zones.length - 1 ? "0 99px 99px 0" : 0,
              }}
            />
            {i > 0 ? (
              <div
                style={{
                  position: "absolute",
                  left: left - 1,
                  top: axisY - 34,
                  width: 2,
                  height: 68,
                  background: C.white,
                  opacity: 0.7 * axisIn,
                }}
              />
            ) : null}
          </React.Fragment>
        );
      })}

      {/* axis end labels */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: axisY + 26,
          fontFamily: F.mono,
          fontSize: 20,
          color: C.gray,
          opacity: axisIn,
        }}
      >
        0%
      </div>
      <div
        style={{
          position: "absolute",
          right: 0,
          top: axisY + 26,
          fontFamily: F.mono,
          fontSize: 20,
          color: C.gray,
          opacity: axisIn,
        }}
      >
        100%
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: axisY + 26,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          opacity: axisIn,
        }}
      >
        {axisLabel}
      </div>

      {/* decisions dropping onto the axis */}
      {cases.map((c, i) => {
        const z = zoneOf(c.p);
        const a = z >= 0 ? (zones[z].accent ?? accent) : accent;
        const drop = interpolate(frame, [c.at, c.at + pinFall], [0, 1], { ...clamp, easing: EASE });
        const x = c.p * width;
        const row = i % 2;
        return (
          <div
            key={`${c.label}-${i}`}
            style={{
              position: "absolute",
              left: x,
              top: axisY,
              opacity: drop,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: -9,
                top: -9 - (1 - drop) * 60,
                width: 18,
                height: 18,
                borderRadius: 99,
                background: a,
                boxShadow: glow(a, 0.9),
              }}
            />
            <div
              style={{
                position: "absolute",
                left: -1,
                top: 14,
                width: 2,
                height: 72 + row * 56,
                background: `${a}88`,
              }}
            />
            <div
              style={{
                position: "absolute",
                top: 88 + row * 56,
                left: 0,
                translate: "-50% 0px",
                whiteSpace: "nowrap",
                padding: "6px 16px",
                borderRadius: 999,
                background: C.bg,
                border: `1px solid ${a}`,
                fontFamily: F.mono,
                fontSize: 21,
                color: C.white,
              }}
            >
              {c.label} · <span style={{ color: a }}>{Math.round(c.p * 100)}%</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
