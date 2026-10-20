import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The engine on its own, which is what offline inference is: a stack of
 * prompts goes in on the left, answers come out on the right, and nothing
 * stands around the box — no cache, no router, no second pool.
 */
export const EngineIO: React.FC<{
  label: string;
  sub?: string;
  tag?: string;
  tagAt?: number;
  flowAt: number;
  every?: number;
  travel?: number;
  inLabel?: string;
  outLabel?: string;
  width?: number;
  accent?: string;
  delay?: number;
}> = ({
  label,
  sub,
  tag,
  tagAt = 0,
  flowAt,
  every = 12,
  travel = 34,
  inLabel = "prompts",
  outLabel = "answers",
  width = 1560,
  accent = C.neon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const tagP = interpolate(frame, [tagAt, tagAt + 14], [0, 1], { ...clamp, easing: EASE });
  const h = 420;
  const boxW = 520;
  const boxH = 300;
  const boxX = (width - boxW) / 2;
  const boxY = (h - boxH) / 2;
  const laneY = h / 2;
  const chipW = 120;
  const chipH = 54;

  const n = Math.max(0, Math.floor((frame - flowAt) / every) + 1);
  const chips: React.ReactNode[] = [];
  for (let k = Math.max(0, n - 8); k < n; k++) {
    const t0 = flowAt + k * every;
    const tin = (frame - t0) / travel;
    const tout = (frame - t0 - travel - 8) / travel;
    if (tin >= 0 && tin <= 1) {
      const x = interpolate(tin, [0, 1], [40, boxX - chipW + 10], { easing: EASE });
      chips.push(
        <Chip key={`i${k}`} x={x} y={laneY - chipH / 2} w={chipW} h={chipH} color={C.gray} op={Math.min(1, tin * 6) * (1 - tin * 0.6)} />,
      );
    }
    if (tout >= 0 && tout <= 1) {
      const x = interpolate(tout, [0, 1], [boxX + boxW - 10, width - chipW - 40], { easing: EASE });
      chips.push(
        <Chip key={`o${k}`} x={x} y={laneY - chipH / 2} w={chipW} h={chipH} color={accent} op={Math.min(1, tout * 4) * (1 - Math.max(0, tout - 0.7) * 3)} />,
      );
    }
  }

  return (
    <div style={{ position: "relative", width, height: h, opacity: enter }}>
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top: laneY - 1,
          height: 2,
          background: `linear-gradient(90deg, ${C.gray}44, ${accent}66, ${C.gray}44)`,
        }}
      />
      {chips}
      <Caption x={40} text={inLabel} />
      <Caption x={width - 40 - 240} text={outLabel} align="right" />
      <div
        style={{
          position: "absolute",
          left: boxX,
          top: boxY,
          width: boxW,
          height: boxH,
          borderRadius: 24,
          background: `linear-gradient(180deg, ${accent}30, rgba(26,30,35,0.96))`,
          border: `2px solid ${accent}`,
          boxShadow: glow(accent, 1.1),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
        }}
      >
        <Icon name="cpu" size={64} color={accent} />
        <div style={{ fontFamily: F.bold, fontSize: 54, color: C.white, lineHeight: 1 }}>{label}</div>
        {sub ? (
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 3, textTransform: "uppercase" }}>
            {sub}
          </div>
        ) : null}
        {tag ? (
          <div
            style={{
              position: "absolute",
              top: -26,
              padding: "8px 22px",
              borderRadius: 999,
              background: accent,
              color: C.bgDeep,
              fontFamily: F.bold,
              fontSize: 22,
              letterSpacing: 2,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              opacity: tagP,
              translate: `0px ${(1 - tagP) * 8}px`,
              boxShadow: glow(accent, 1),
            }}
          >
            {tag}
          </div>
        ) : null}
      </div>
    </div>
  );
};

const Chip: React.FC<{ x: number; y: number; w: number; h: number; color: string; op: number }> = ({
  x,
  y,
  w,
  h,
  color,
  op,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: 10,
      border: `2px solid ${color}`,
      background: "rgba(26,30,35,0.92)",
      opacity: op,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: 7,
      padding: "0 14px",
    }}
  >
    <div style={{ height: 5, width: "80%", borderRadius: 3, background: color, opacity: 0.8 }} />
    <div style={{ height: 5, width: "55%", borderRadius: 3, background: color, opacity: 0.5 }} />
  </div>
);

const Caption: React.FC<{ x: number; text: string; align?: "left" | "right" }> = ({ x, text, align = "left" }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: 60,
      width: 240,
      textAlign: align,
      fontFamily: F.mono,
      fontSize: 22,
      letterSpacing: 3,
      textTransform: "uppercase",
      color: C.gray,
    }}
  >
    {text}
  </div>
);
