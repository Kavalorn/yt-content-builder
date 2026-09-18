import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { TOOLS, type ToolKey } from "./tools";

/**
 * A tool's name, set as type.
 *
 * There is no `public/resources/yt-video-18/` and there never will be, so the
 * shared `Logo` component — which reads a file off disk — is out of reach for
 * this film. That constraint turns out to be the right answer anyway: sixteen
 * vendor marks at sixteen different weights would have made the hosting colour
 * unreadable, and the colour is the only thing the viewer has to learn. A
 * wordmark plate carries the name, the role, and the accent in one object with
 * identical geometry for every tool, so the tenth card is read at a glance
 * because it is shaped exactly like the first.
 */
export const ToolMark: React.FC<{
  tool: ToolKey;
  delay?: number;
  size?: number;
  /** Overrides the role chip under the name. Pass `null` to drop it. */
  role?: string | null;
  /** Dim the plate — the tool is on screen but is not the subject. */
  muted?: boolean;
  width?: number | string;
  style?: React.CSSProperties;
}> = ({ tool, delay = 0, size = 54, role, muted = false, width, style }) => {
  const frame = useCurrentFrame();
  const t = TOOLS[tool];
  const label = role === undefined ? t.role : role;

  const p = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        padding: `${size * 0.42}px ${size * 0.62}px`,
        borderRadius: 18,
        border: `1px solid ${t.accent}${muted ? "33" : "88"}`,
        background: muted ? `${C.panel}55` : `${t.accent}12`,
        boxShadow: muted ? "none" : `0 0 40px ${t.accent}1f`,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: size * 0.2,
        opacity: p * (muted ? 0.5 : 1),
        translate: `0px ${(1 - p) * 18}px`,
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: size,
          lineHeight: 1.05,
          color: muted ? C.gray : C.white,
          textShadow: muted ? "none" : textGlow(t.accent, 0.6),
          whiteSpace: "nowrap",
        }}
      >
        {t.name}
      </div>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: size * 0.36,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: muted ? C.gray : t.accent,
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
