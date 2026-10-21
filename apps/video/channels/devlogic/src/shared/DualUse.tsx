import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type DualSide = {
  label: string;
  sub?: string;
  icon: IconName;
  /** What this side does with each finding: "patched", "exploited". */
  verb: string;
  /** Glyph a finding turns into once this side has it. */
  result: IconName;
  accent: string;
};

/**
 * Dual use as one picture: a single capability finds the same holes, and the
 * same findings go to both sides — one side closes them, the other walks
 * through them.
 *
 * `BranchFork` is one trunk and two *exclusive* outcomes; `MirrorFork` copies
 * a stream to consumers that only watch. Neither shows that the output is
 * identical and that only the hands differ. Here a scan line walks a code
 * panel and marks `holes`; from `splitAt` every finding travels left *and*
 * right at the same moment, lands in the same slot on both cards, and only
 * then turns into each side's result glyph.
 */
export const DualUse: React.FC<{
  center: { label: string; sub?: string; mark?: React.ReactNode };
  left: DualSide;
  right: DualSide;
  /** Code lines that hold a finding (0-based). */
  holes?: number[];
  lines?: number;
  scanAt?: number;
  scanOver?: number;
  splitAt?: number;
  travel?: number;
  width?: number;
  accent?: string;
  findColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  center,
  left,
  right,
  holes = [1, 4, 7],
  lines = 9,
  scanAt = 20,
  scanOver = 50,
  splitAt = 80,
  travel = 22,
  width = 1640,
  accent = C.neon,
  findColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ramp = (at: number, dur = 14) =>
    interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

  const cardW = 430;
  const panelW = 560;
  const side = (width - panelW) / 2;
  const px0 = side;
  const px1 = side + panelW;
  const headH = 86;
  const rowH = 46;
  const panelH = headH + 24 + lines * rowH + 20;
  const height = panelH;
  const rowY = (i: number) => headH + 12 + i * rowH + rowH / 2;
  const slotH = 72;
  const cardH = 100 + holes.length * slotH + 20;
  const cardTop = (height - cardH) / 2;
  const slotY = (k: number) => cardTop + 100 + k * slotH + slotH / 2;

  const scan = interpolate(frame, [scanAt, scanAt + Math.max(1, scanOver)], [0, 1], clamp);
  const scanY = headH + 12 + scan * lines * rowH;
  const foundAt = (line: number) => scanAt + ((line + 0.5) / lines) * scanOver;
  const leaveAt = (k: number) => splitAt + k * 7;
  const arriveAt = (k: number) => leaveAt(k) + travel;

  const card = (s: DualSide, x: number, dir: -1 | 1) => (
    <div
      style={{
        position: "absolute",
        left: x,
        top: cardTop,
        width: cardW,
        height: cardH,
        borderRadius: 24,
        background: "rgba(26, 30, 35, 0.92)",
        border: `2px solid ${s.accent}88`,
        boxShadow: glow(s.accent, 0.4),
        opacity: ramp(splitAt - 20, 16),
        translate: `${(1 - ramp(splitAt - 20, 16)) * 30 * dir}px 0px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "24px 28px 0" }}>
        <Icon name={s.icon} size={46} color={s.accent} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{s.label}</span>
          {s.sub ? (
            <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
              {s.sub}
            </span>
          ) : null}
        </div>
      </div>
      {holes.map((line, k) => {
        const got = ramp(arriveAt(k), 8);
        const done = ramp(arriveAt(k) + 12, 12);
        return (
          <div
            key={line}
            style={{
              position: "absolute",
              left: 28,
              right: 28,
              top: slotY(k) - cardTop - 26,
              height: 52,
              borderRadius: 12,
              border: `1.5px ${got > 0 ? "solid" : "dashed"} ${got > 0 ? `${s.accent}88` : `${C.gray}44`}`,
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "0 16px",
              fontFamily: F.mono,
              fontSize: 22,
              color: C.gray,
            }}
          >
            <span style={{ opacity: got }}>L{line + 1}</span>
            <div style={{ position: "relative", width: 30, height: 30, opacity: got }}>
              <div
                style={{
                  position: "absolute",
                  inset: 3,
                  borderRadius: "50%",
                  border: `3px solid ${findColor}`,
                  opacity: 1 - done,
                }}
              />
              <div style={{ position: "absolute", inset: 0, opacity: done }}>
                <Icon name={s.result} size={30} color={s.accent} />
              </div>
            </div>
            <span
              style={{
                marginLeft: "auto",
                letterSpacing: 2,
                textTransform: "uppercase",
                color: s.accent,
                opacity: done,
              }}
            >
              {s.verb}
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <div style={{ position: "relative", width, height, opacity: ramp(delay, 16), ...style }}>
      {/* the capability and the code it reads */}
      <div
        style={{
          position: "absolute",
          left: px0,
          top: 0,
          width: panelW,
          height: panelH,
          borderRadius: 24,
          background: "rgba(42, 50, 58, 0.75)",
          border: `2px solid ${accent}66`,
          boxShadow: glow(accent, 0.5),
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: headH,
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "0 28px",
            borderBottom: `1px solid ${C.gray}22`,
          }}
        >
          {center.mark}
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{center.label}</span>
          {center.sub ? (
            <span style={{ marginLeft: "auto", fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
              {center.sub}
            </span>
          ) : null}
        </div>
        {Array.from({ length: lines }, (_, i) => {
          const hole = holes.includes(i);
          const found = hole ? ramp(foundAt(i), 8) : 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: rowY(i) - rowH / 2,
                height: rowH,
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "0 28px",
                background: `${findColor}${Math.round(found * 34).toString(16).padStart(2, "0")}`,
              }}
            >
              <span style={{ width: 34, fontFamily: F.mono, fontSize: 18, color: `${C.gray}88` }}>{i + 1}</span>
              <div
                style={{
                  height: 12,
                  borderRadius: 6,
                  marginLeft: (i % 3) * 26,
                  width: `${46 + ((i * 29) % 38)}%`,
                  background: hole && found > 0 ? `${findColor}aa` : `${C.gray}44`,
                }}
              />
              {hole ? (
                <div
                  style={{
                    marginLeft: "auto",
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    border: `3px solid ${findColor}`,
                    boxShadow: glow(findColor, found),
                    opacity: found,
                  }}
                />
              ) : null}
            </div>
          );
        })}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: scanY - 2,
            height: 4,
            background: accent,
            boxShadow: glow(accent, 1.2),
            opacity: scan > 0 && scan < 1 ? 1 : 0,
          }}
        />
      </div>

      {/* the same findings, going both ways */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {holes.map((line, k) => {
          const y0 = rowY(line);
          const y1 = slotY(k);
          const t = interpolate(frame, [leaveAt(k), arriveAt(k)], [0, 1], { ...clamp, easing: EASE });
          const on = frame >= leaveAt(k) ? 1 : 0;
          const lx1 = cardW;
          const rx1 = width - cardW;
          return (
            <g key={line} opacity={on}>
              <line x1={px0} y1={y0} x2={lx1} y2={y1} stroke={`${left.accent}55`} strokeWidth={2} />
              <line x1={px1} y1={y0} x2={rx1} y2={y1} stroke={`${right.accent}55`} strokeWidth={2} />
              {t < 1 ? (
                <>
                  <circle cx={px0 + (lx1 - px0) * t} cy={y0 + (y1 - y0) * t} r={8} fill={findColor} />
                  <circle cx={px1 + (rx1 - px1) * t} cy={y0 + (y1 - y0) * t} r={8} fill={findColor} />
                </>
              ) : null}
            </g>
          );
        })}
      </svg>

      {card(left, 0, -1)}
      {card(right, width - cardW, 1)}
    </div>
  );
};
