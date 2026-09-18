import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";
import { Kicker, Sub, Title } from "./Type";

/** Full-screen chapter opener: ghost number, title and a wiping rule. */
export const ChapterCard: React.FC<{
  index: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  accent?: string;
  kicker?: string;
  showKicker?: boolean;
}> = ({
  index,
  title,
  subtitle,
  accent = C.neon,
  kicker = "Chapter",
  showKicker = true,
}) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="ChapterCard"
      style={{ justifyContent: "center", alignItems: "center" }}
    >
      {/* ghost chapter number */}
      <div
        style={{
          position: "absolute",
          fontFamily: F.bold,
          fontSize: 620,
          lineHeight: 1,
          color: "transparent",
          WebkitTextStroke: `2px ${accent}22`,
          opacity: interpolate(frame, [0, 24], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
          translate: `0px ${interpolate(frame, [0, 40], [30, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          })}px`,
        }}
      >
        {index}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 26,
          zIndex: 1,
        }}
      >
        {showKicker ? (
          <Kicker delay={4} accent={accent}>
            {kicker} {index}
          </Kicker>
        ) : null}
        <Title delay={10} size={104} name="ChapterTitle">
          {title}
        </Title>
        <div
          style={{
            height: 2,
            width: interpolate(frame, [16, 42], [0, 520], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
            background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
            boxShadow: `0 0 18px ${accent}`,
          }}
        />
        {subtitle ? (
          <Sub delay={22} size={30}>
            {subtitle}
          </Sub>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
