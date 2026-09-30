import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F } from "../../shared/theme";

/** This video's resource folder — the Claude mark lives here and nowhere else. */
export const RES = "yt-video-40";

/** Colour logic: the model under test is the channel neon for the whole film,
 * the older Opus 5 (the swap test, the control arm) is amber. */
export const OPUS55 = C.neon;
export const OPUS5 = C.qwen;

/**
 * The Claude mark beside a model name. `stack` puts the mark above the name —
 * the owner's layout for rows that compare models — otherwise it sits to the
 * left of the text, small, like a byline.
 */
export const ModelTag: React.FC<{
  name: string;
  sub?: string;
  size?: number;
  color?: string;
  delay?: number;
  stack?: boolean;
  style?: React.CSSProperties;
}> = ({ name, sub, size = 56, color = C.white, delay = 0, stack = false, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: stack ? "column" : "row",
        alignItems: "center",
        gap: stack ? size * 0.3 : size * 0.32,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [12, 0])}px`,
        ...style,
      }}
    >
      <Logo name="claude" dir={RES} size={size * (stack ? 1.25 : 0.95)} delay={delay} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: stack ? "center" : "flex-start" }}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: size,
            color,
            lineHeight: 1.05,
            whiteSpace: "nowrap",
            textShadow: color === C.white ? "none" : `0 0 24px ${color}44`,
          }}
        >
          {name}
        </div>
        {sub ? (
          <div
            style={{
              fontFamily: F.mono,
              fontSize: Math.max(18, size * 0.36),
              color: C.gray,
              marginTop: 6,
              whiteSpace: "nowrap",
            }}
          >
            {sub}
          </div>
        ) : null}
      </div>
    </div>
  );
};
