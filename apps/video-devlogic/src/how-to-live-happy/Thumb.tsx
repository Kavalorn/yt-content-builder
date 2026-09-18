import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, F, textGlow } from "../shared/theme";
import { fitText } from "../thumbnail/fit";
import type { ThumbProps } from "../thumbnail/props";

const BOLD = `${F.display}, "Segoe UI Black", system-ui, sans-serif`;
const REGULAR = `${F.display}, "Segoe UI", system-ui, sans-serif`;

const HEADLINE_BOX = { width: 880, height: 320 };

/**
 * Headline component with dynamic font sizing.
 */
const Headline: React.FC<{ title: string; accent: string }> = ({
  title,
  accent,
}) => {
  const { fontSize, lines } = fitText({
    text: title,
    fontFamily: BOLD,
    maxWidth: HEADLINE_BOX.width,
    maxHeight: HEADLINE_BOX.height,
  });

  return (
    <div
      style={{
        width: HEADLINE_BOX.width,
        fontFamily: BOLD,
        fontWeight: 800,
        fontSize,
        lineHeight: 1.02,
        color: C.white,
        textShadow: textGlow(accent, 0.6),
      }}
    >
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );
};

/**
 * Variant 0: Vertical progress bars showing 5 principles.
 * Left side: headline. Right side: ascending bars representing building habits.
 * Clean, actionable, shows progression.
 */
const Variant0: React.FC<ThumbProps> = ({ title, accent, badge, logo }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep }}>
    {/* Right side: accent gradient */}
    <div
      style={{
        position: "absolute",
        right: 0,
        top: 0,
        width: "45%",
        height: "100%",
        background: `linear-gradient(90deg, transparent 0%, ${accent}15 100%)`,
      }}
    />

    {/* Dark scrim for text */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(90deg, ${C.bgDeep} 0%, rgba(14,17,21,0.85) 60%, ${C.bgDeep} 100%)`,
      }}
    />

    <AbsoluteFill
      style={{
        padding: "60px 72px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        gap: 24,
      }}
    >
      {badge && (
        <div
          style={{
            alignSelf: "flex-start",
            padding: "6px 16px",
            borderRadius: 999,
            border: `2px solid ${accent}`,
            color: accent,
            fontFamily: BOLD,
            fontSize: 22,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          {badge}
        </div>
      )}

      <Headline title={title} accent={accent} />

      {/* Five ascending bars on the right representing principles */}
      <div
        style={{
          position: "absolute",
          right: 72,
          bottom: 120,
          display: "flex",
          gap: 8,
          alignItems: "flex-end",
          height: 120,
        }}
      >
        {[
          { height: 30, label: "1" },
          { height: 55, label: "2" },
          { height: 80, label: "3" },
          { height: 95, label: "4" },
          { height: 120, label: "5" },
        ].map(({ height, label }, idx) => (
          <div
            key={label}
            style={{
              width: 18,
              height,
              backgroundColor: accent,
              borderRadius: 3,
              opacity: 0.4 + idx * 0.12,
              boxShadow: `0 0 16px ${accent}88`,
            }}
          />
        ))}
      </div>
    </AbsoluteFill>

    {logo && (
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ position: "absolute", top: 44, right: 52, width: 96, opacity: 0.9 }}
      />
    )}
  </AbsoluteFill>
);

/**
 * Variant 1: Centered headline with orbiting circles.
 * Represents "happiness is a skill you practice" — concentric circles showing
 * growth and repetition. Bold, memorable, simple.
 */
const Variant1: React.FC<ThumbProps> = ({ title, accent, badge, logo }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep }}>
    {/* Center accent orb with ripples */}
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: "20%",
        transform: "translateX(-50%)",
        width: 160,
        height: 160,
        borderRadius: "50%",
        backgroundColor: accent,
        opacity: 0.08,
        boxShadow: `0 0 60px ${accent}44`,
      }}
    />

    {/* Outer ripple ring */}
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: "20%",
        transform: "translateX(-50%)",
        width: 240,
        height: 240,
        borderRadius: "50%",
        border: `2px solid ${accent}`,
        opacity: 0.2,
      }}
    />

    {/* Dark scrim */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, ${C.bgDeep} 0%, rgba(14,17,21,0.8) 50%, ${C.bgDeep} 100%)`,
      }}
    />

    <AbsoluteFill
      style={{
        padding: "60px 72px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        gap: 20,
      }}
    >
      {badge && (
        <div
          style={{
            alignSelf: "flex-start",
            padding: "8px 18px",
            borderRadius: 999,
            border: `2px solid ${accent}`,
            color: accent,
            fontFamily: BOLD,
            fontSize: 20,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          {badge}
        </div>
      )}

      <div
        style={{
          maxWidth: HEADLINE_BOX.width,
        }}
      >
        <Headline title={title} accent={accent} />
      </div>

      {/* "Skill" marker at bottom */}
      <div
        style={{
          fontSize: 16,
          fontFamily: REGULAR,
          color: C.gray,
          letterSpacing: 1,
          textTransform: "uppercase",
        }}
      >
        A skill you practice
      </div>
    </AbsoluteFill>

    {logo && (
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ position: "absolute", top: 44, right: 52, width: 96, opacity: 0.9 }}
      />
    )}
  </AbsoluteFill>
);

/**
 * Variant 2: Full-bleed background image with overlay.
 * Uses video still (act-01.png) as background with headline at bottom.
 * Cinematic, immersive, draws from actual video content.
 */
const Variant2: React.FC<ThumbProps> = ({ title, accent, badge, logo }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep }}>
    <Img
      src={staticFile("thumb/how-to-live-happy/act-01.png")}
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />

    {/* Strong vignette and gradient scrim for text readability */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(
          to top,
          ${C.bgDeep} 0%,
          rgba(14,17,21,0.92) 40%,
          rgba(14,17,21,0.4) 100%
        )`,
      }}
    />

    {/* Additional bottom corner scrim for duration badge safety */}
    <div
      style={{
        position: "absolute",
        bottom: 0,
        right: 0,
        width: "60%",
        height: "40%",
        background: `linear-gradient(135deg, transparent 0%, ${C.bgDeep}dd 100%)`,
      }}
    />

    <AbsoluteFill
      style={{
        padding: "60px 72px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        gap: 20,
      }}
    >
      {badge && (
        <div
          style={{
            alignSelf: "flex-start",
            padding: "8px 18px",
            borderRadius: 999,
            border: `2px solid ${accent}`,
            color: accent,
            fontFamily: BOLD,
            fontSize: 22,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          {badge}
        </div>
      )}

      <Headline title={title} accent={accent} />
    </AbsoluteFill>

    {logo && (
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ position: "absolute", top: 44, right: 52, width: 96, opacity: 0.9 }}
      />
    )}
  </AbsoluteFill>
);

/**
 * Main thumbnail component that switches between variants.
 */
export const Thumb: React.FC<ThumbProps> = (props) => {
  const { variant } = props;

  if (variant === 1) {
    return <Variant1 {...props} />;
  }
  if (variant === 2) {
    return <Variant2 {...props} />;
  }
  return <Variant0 {...props} />;
};
