import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, textGlow } from "./theme";

/**
 * Leverage drawn as an actual lever: a beam on a fulcrum, the arm you push
 * on, and the load the other end lifts.
 *
 * `BalanceScale` weighs two things against each other and settles to a side;
 * nothing on it *amplifies* anything. A strategy that "runs on" an asset — a
 * lead that lets you set the bar others must match — is a claim about
 * mechanical advantage: the longer the arm, the higher the load goes. So the
 * beam's tilt is computed from the arm's length, and when the arm is cut
 * (`shortenTo` at `shortenAt`) the load visibly comes down. The old beam
 * stays as a dashed ghost and the dashed line at the old load height stays
 * put, so what was spent is read off the picture rather than announced.
 *
 * No numbers anywhere: arm length and lift are shapes, not measurements.
 */
export const Lever: React.FC<{
  arm: { label: string; sub?: string };
  load: { label: string; sub?: string };
  /** Arm length, 0…1 of the maximum. */
  armLength?: number;
  shortenTo?: number;
  shortenAt?: number;
  spentLabel?: string;
  /** Beam tilt in degrees at full arm length. */
  tilt?: number;
  liftAt?: number;
  barLabel?: string;
  barAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  spentColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  arm,
  load,
  armLength = 1,
  shortenTo,
  shortenAt,
  spentLabel,
  tilt = 15,
  liftAt = 30,
  barLabel,
  barAt,
  width = 1400,
  height = 640,
  accent = C.neon,
  spentColor = C.qwen,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 18], [0, 1], { ...clamp, easing: EASE });
  const lift = interpolate(frame, [liftAt, liftAt + 34], [0, 1], { ...clamp, easing: EASE_IO });
  const cut =
    shortenAt === undefined || shortenTo === undefined
      ? 0
      : interpolate(frame, [shortenAt, shortenAt + 34], [0, 1], { ...clamp, easing: EASE_IO });
  const len = armLength + ((shortenTo ?? armLength) - armLength) * cut;

  const cx = width * 0.6;
  const cy = height * 0.5;
  const maxArm = width * 0.5;
  const b = width * 0.27;
  // tall enough that the full arm at full tilt still clears the floor
  const fulcrumH = Math.max(height * 0.36, maxArm * Math.sin((tilt * Math.PI) / 180) + 24);
  const rad = (d: number) => (d * Math.PI) / 180;

  const beam = (l: number) => {
    const th = rad(tilt * l * lift);
    const a = maxArm * l;
    return {
      lx: cx - a * Math.cos(th),
      ly: cy + a * Math.sin(th),
      rx: cx + b * Math.cos(th),
      ry: cy - b * Math.sin(th),
    };
  };
  const now = beam(len);
  const old = beam(armLength);
  const loadW = 300;
  const loadH = 96;
  const barIn = barAt === undefined ? 0 : interpolate(frame, [barAt, barAt + 16], [0, 1], { ...clamp, easing: EASE });
  const ghostIn = cut;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <line x1={0} x2={width} y1={cy + fulcrumH} y2={cy + fulcrumH} stroke={`${C.gray}44`} strokeWidth={2} />
        <polygon
          points={`${cx},${cy} ${cx - 80},${cy + fulcrumH} ${cx + 80},${cy + fulcrumH}`}
          fill={C.panel}
          stroke={`${C.gray}88`}
          strokeWidth={2}
        />
        {/* the bar the load sets, and where it used to be */}
        <line
          x1={old.rx - loadW / 2 - 40}
          x2={width}
          y1={old.ry - loadH}
          y2={old.ry - loadH}
          stroke={C.white}
          strokeDasharray="10 10"
          strokeOpacity={0.35 * barIn}
          strokeWidth={2}
        />
        {/* ghost of the arm before it was cut */}
        <line
          x1={cx}
          y1={cy}
          x2={old.lx}
          y2={old.ly}
          stroke={spentColor}
          strokeWidth={6}
          strokeDasharray="14 12"
          strokeOpacity={0.8 * ghostIn}
        />
        <line x1={cx} y1={cy} x2={now.rx} y2={now.ry} stroke={C.gray} strokeWidth={12} strokeLinecap="round" />
        <line
          x1={cx}
          y1={cy}
          x2={now.lx}
          y2={now.ly}
          stroke={accent}
          strokeWidth={16}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 12px ${accent}88)` }}
        />
        <circle cx={cx} cy={cy} r={12} fill={C.white} />
        <circle cx={now.lx} cy={now.ly} r={18} fill={accent} />
      </svg>

      {/* arm label, riding above the middle of the arm */}
      <div
        style={{
          position: "absolute",
          left: (cx + now.lx) / 2,
          top: (cy + now.ly) / 2 - 96,
          translate: "-50% 0px",
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 40, color: accent, textShadow: textGlow(accent, 0.7) }}>
          {arm.label}
        </div>
        {arm.sub ? (
          <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
            {arm.sub}
          </div>
        ) : null}
      </div>

      {spentLabel ? (
        <div
          style={{
            position: "absolute",
            left: old.lx,
            top: old.ly + 30,
            translate: "-20% 0px",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: spentColor,
            opacity: ghostIn,
            whiteSpace: "nowrap",
          }}
        >
          {spentLabel}
        </div>
      ) : null}

      {/* the load */}
      <div
        style={{
          position: "absolute",
          left: now.rx - loadW / 2,
          top: now.ry - loadH,
          width: loadW,
          height: loadH,
          borderRadius: 16,
          background: "rgba(42, 50, 58, 0.95)",
          border: `2px solid ${C.white}88`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{load.label}</div>
        {load.sub ? (
          <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
            {load.sub}
          </div>
        ) : null}
      </div>
      {barLabel ? (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: old.ry - loadH - 42,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            opacity: barIn,
          }}
        >
          {barLabel}
        </div>
      ) : null}
    </div>
  );
};
