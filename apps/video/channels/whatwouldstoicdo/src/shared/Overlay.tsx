/**
 * Каналовий оверлей (кл. 15 Конституції): печатка-логотип у лівому верхньому
 * куті (у public/brand/ файлів-логотипів немає, тому печатка намальована в коді
 * і постійна для всіх відео) і тонкий прогрес-бар усього стрічки знизу.
 */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { BODY_FONT, DISPLAY_FONT, GOLD, PAPER } from "./theme";

/** Кругла геральдична печатка каналу: Φ в подвійному кільці. */
const Seal: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx={50} cy={50} r={46} fill="none" stroke={PAPER} strokeWidth={2.4} opacity={0.9} />
    <circle cx={50} cy={50} r={38.5} fill="none" stroke={PAPER} strokeWidth={1} opacity={0.55} />
    <text
      x={50}
      y={61}
      textAnchor="middle"
      fontFamily={DISPLAY_FONT}
      fontWeight={600}
      fontSize={42}
      fill={PAPER}
      opacity={0.92}
    >
      Φ
    </text>
    {/* дві крапки — «око» та «схід» лабіринту */}
    <circle cx={50} cy={15.5} r={1.8} fill={PAPER} opacity={0.7} />
    <circle cx={50} cy={84.5} r={1.8} fill={PAPER} opacity={0.7} />
  </svg>
);

export const ChannelOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* логотип ліворуч угорі */}
      <div style={{ position: "absolute", top: 34, left: 40, display: "flex", alignItems: "center", gap: 14 }}>
        <Seal size={64} />
        <div>
          <div
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.12em",
              color: PAPER,
              opacity: 0.92,
              textTransform: "uppercase",
            }}
          >
            What Would Stoic Do?
          </div>
          <div
            style={{
              fontFamily: BODY_FONT,
              fontSize: 13,
              letterSpacing: "0.42em",
              color: GOLD,
              opacity: 0.85,
              textTransform: "uppercase",
              marginTop: 2,
            }}
          >
            a quiet field guide
          </div>
        </div>
      </div>
      {/* прогрес-бар усього стрічки */}
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 5, background: "rgba(239,228,203,0.14)" }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "left center", transform: `scaleX(${progress})`, background: GOLD, opacity: 0.9 }} />
      </div>
    </AbsoluteFill>
  );
};
