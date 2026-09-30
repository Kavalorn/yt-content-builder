/**
 * Outro (353.95–360.95s): печатка каналу, напис каналу і натяк на наступне
 * відео. Тихо, як останній рядок.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { inkIn } from "../../shared/motion";
import { InkIn, Kicker } from "../../shared/paper";
import { ACCENT, BODY_FONT, DISPLAY_FONT, GOLD, PAPER } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const Seal: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx={50} cy={50} r={46} fill="rgba(239,228,203,0.04)" stroke={PAPER} strokeWidth={2.4} opacity={0.92} />
    <circle cx={50} cy={50} r={38.5} fill="none" stroke={GOLD} strokeWidth={1.2} opacity={0.8} />
    <text x={50} y={62} textAnchor="middle" fontFamily={DISPLAY_FONT} fontWeight={600} fontSize={44} fill={PAPER}>
      Φ
    </text>
  </svg>
);

export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
      <div style={{ ...inkIn(frame, off(0.2), 14) }}>
        <Seal size={150} />
      </div>
      <InkIn frame={frame} at={off(0.9)}>
        <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 78, letterSpacing: "0.08em", textTransform: "uppercase", color: PAPER, textAlign: "center" }}>
          What Would Stoic Do?
        </div>
      </InkIn>
      <InkIn frame={frame} at={off(1.6)}>
        <Kicker color={GOLD} size={20}>
          a quiet field guide
        </Kicker>
      </InkIn>
      <div style={{ height: 2, width: 120, background: ACCENT, ...inkIn(frame, off(2.4), 8) }} />
      <InkIn frame={frame} at={off(2.8)}>
        <div style={{ fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 26, color: PAPER, opacity: 0.65 }}>
          next — the inner voice that whispers “just be grateful”
        </div>
      </InkIn>
    </AbsoluteFill>
  );
};
