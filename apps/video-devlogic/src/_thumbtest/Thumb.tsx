import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, F, textGlow } from "../shared/theme";
import { fitText } from "../thumbnail/fit";
import type { ThumbProps } from "../thumbnail/props";

const BOLD = `${F.display}, "Segoe UI Black", system-ui, sans-serif`;
const REGULAR = `${F.display}, "Segoe UI", system-ui, sans-serif`;

const HEADLINE_BOX = { width: 880, height: 280 };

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
 * Variant 0: Three vertical stripes with platform names.
 * High contrast stacked blocks showing the three competitors side-by-side.
 */
const Variant0: React.FC<ThumbProps> = ({ title, accent, badge, logo }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep }}>
    {/* Three vertical stripes background */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          flex: 1,
          backgroundColor: C.suno,
          opacity: 0.12,
        }}
      />
      <div
        style={{
          flex: 1,
          backgroundColor: C.udio,
          opacity: 0.12,
        }}
      />
      <div
        style={{
          flex: 1,
          backgroundColor: C.minimax,
          opacity: 0.12,
        }}
      />
    </div>

    {/* Dark scrim for text readability */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(100deg, ${C.bgDeep} 0%, rgba(14,17,21,0.9) 40%, rgba(14,17,21,0.85) 100%)`,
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

      {/* Platform names at bottom */}
      <div
        style={{
          display: "flex",
          gap: 16,
          fontSize: 16,
          fontFamily: REGULAR,
          letterSpacing: 0.5,
          textTransform: "uppercase",
        }}
      >
        <div style={{ flex: 1, color: C.suno, fontWeight: 600 }}>SUNO</div>
        <div style={{ flex: 1, color: C.udio, fontWeight: 600 }}>UDIO</div>
        <div style={{ flex: 1, color: C.minimax, fontWeight: 600 }}>
          MINIMAX
        </div>
      </div>
    </AbsoluteFill>

    {logo && (
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ position: "absolute", top: 40, right: 48, width: 88, opacity: 0.85 }}
      />
    )}
  </AbsoluteFill>
);

/**
 * Variant 1: Left-aligned with two large accent blocks.
 * "VS" competition theme with dramatic left-right split.
 */
const Variant1: React.FC<ThumbProps> = ({ title, accent, badge, logo }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep }}>
    {/* Left accent block */}
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: "48%",
        height: "100%",
        background: `linear-gradient(90deg, ${C.suno}22 0%, transparent 100%)`,
      }}
    />

    {/* Right accent block */}
    <div
      style={{
        position: "absolute",
        right: 0,
        top: 0,
        width: "48%",
        height: "100%",
        background: `linear-gradient(90deg, transparent 0%, ${C.minimax}22 100%)`,
      }}
    />

    {/* Center divider glow */}
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: 0,
        width: 2,
        height: "100%",
        backgroundColor: C.udio,
        opacity: 0.6,
        transform: "translateX(-50%)",
        boxShadow: `0 0 40px ${C.udio}88`,
      }}
    />

    {/* Dark scrim */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(90deg, ${C.bgDeep} 0%, rgba(14,17,21,0.8) 50%, ${C.bgDeep} 100%)`,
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

      {/* "VS" indicator in center */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: 80,
          transform: "translateX(-50%)",
          fontSize: 32,
          fontFamily: BOLD,
          color: C.udio,
          textShadow: textGlow(C.udio, 0.8),
          letterSpacing: 2,
          opacity: 0.7,
        }}
      >
        VS
      </div>
    </AbsoluteFill>

    {logo && (
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ position: "absolute", top: 40, right: 48, width: 88, opacity: 0.85 }}
      />
    )}
  </AbsoluteFill>
);

/**
 * Variant 2: Three circles with platform colors.
 * Bold geometric approach with the three platforms as prominent circles.
 */
const Variant2: React.FC<ThumbProps> = ({ title, accent, badge, logo }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgDeep }}>
    {/* Three floating circles in background */}
    <div
      style={{
        position: "absolute",
        width: 220,
        height: 220,
        backgroundColor: C.suno,
        borderRadius: "50%",
        opacity: 0.08,
        top: "20%",
        left: "10%",
        filter: "blur(40px)",
      }}
    />
    <div
      style={{
        position: "absolute",
        width: 240,
        height: 240,
        backgroundColor: C.udio,
        borderRadius: "50%",
        opacity: 0.1,
        top: "30%",
        left: "55%",
        filter: "blur(40px)",
      }}
    />
    <div
      style={{
        position: "absolute",
        width: 200,
        height: 200,
        backgroundColor: C.minimax,
        borderRadius: "50%",
        opacity: 0.08,
        bottom: "15%",
        right: "12%",
        filter: "blur(40px)",
      }}
    />

    {/* Dark scrim */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, ${C.bgDeep} 0%, rgba(14,17,21,0.85) 50%, ${C.bgDeep} 100%)`,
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

      <Headline title={title} accent={accent} />

      {/* Three platform markers inline */}
      <div
        style={{
          display: "flex",
          gap: 20,
          alignItems: "center",
        }}
      >
        {[
          { name: "SUNO", color: C.suno },
          { name: "UDIO", color: C.udio },
          { name: "MINIMAX", color: C.minimax },
        ].map(({ name, color }) => (
          <div
            key={name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                backgroundColor: color,
                boxShadow: `0 0 12px ${color}77`,
              }}
            />
            <span
              style={{
                fontSize: 14,
                fontFamily: REGULAR,
                color: C.gray,
                letterSpacing: 0.5,
              }}
            >
              {name}
            </span>
          </div>
        ))}
      </div>
    </AbsoluteFill>

    {logo && (
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ position: "absolute", top: 40, right: 48, width: 88, opacity: 0.85 }}
      />
    )}
  </AbsoluteFill>
);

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
