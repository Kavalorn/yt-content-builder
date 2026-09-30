import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * One automation tell, as the probe a detector runs and what it gets back.
 * Act 2 shows them `found`; act 4 brings the same rows back and flips them to
 * clean at `cleanAt`, so the viewer recognises the list rather than reads it.
 */
export const ProbeRow: React.FC<{
  name: string;
  probe: string;
  found: string;
  clean?: string;
  at: number;
  cleanAt?: number;
  width?: number;
  style?: React.CSSProperties;
}> = ({ name, probe, found, clean = "absent", at, cleanAt, width = 1500, style }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  const c = cleanAt === undefined ? 0 : interpolate(frame, [cleanAt, cleanAt + 10], [0, 1], { ...clamp, easing: EASE });
  const isClean = c > 0.5;
  const tone = isClean ? C.neon : C.danger;

  return (
    <div
      style={{
        width,
        height: 150,
        display: "flex",
        alignItems: "center",
        gap: 36,
        padding: "0 40px",
        borderRadius: 22,
        background: `linear-gradient(90deg, ${C.panel}EE, ${C.bgDeep}EE)`,
        border: `2px solid ${tone}66`,
        boxShadow: glow(tone, 0.35),
        opacity: e,
        translate: `${(1 - e) * -50}px 0px`,
        ...style,
      }}
    >
      <div style={{ width: 380, fontFamily: F.bold, fontSize: 44, color: C.white }}>{name}</div>
      <div style={{ flex: 1, fontFamily: F.mono, fontSize: 34, color: C.gray }}>{probe}</div>
      <div
        style={{
          minWidth: 260,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          padding: "16px 26px",
          borderRadius: 14,
          fontFamily: F.mono,
          fontSize: 34,
          color: tone,
          background: `${tone}18`,
          border: `2px solid ${tone}`,
          scale: String(1 + Math.sin(c * Math.PI) * 0.08),
        }}
      >
        <Icon name={isClean ? "check" : "alert"} size={34} color={tone} strokeWidth={2.2} />
        {isClean ? clean : found}
      </div>
    </div>
  );
};
