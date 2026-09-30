import React from "react";
import { Img, staticFile } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, F, textGlow, useEnter } from "../../shared/theme";

/** Colour logic for the whole film: the hosted model sits outside your line
 * in amber, the open-weight model sits inside it in the channel neon. */
export const JEV = C.qwen;
export const LAYA = C.neon;

const LAYA_SRC = "resources/yt-video-35/logos/logo-lockup-dark-2.png";
export const APACHE_SRC = "resources/yt-video-35/logos/apache.svg";
/** The Laya lockup is 1040×298 — mark plus wordmark, light on transparent. */
const LAYA_ASPECT = 1040 / 298;

/** The Laya lockup, untouched: it already carries the name. */
export const LayaMark: React.FC<{ height?: number; delay?: number; style?: React.CSSProperties }> = ({
  height = 72,
  delay = 0,
  style,
}) => {
  const e = useEnter(delay, 14);
  return (
    <Img
      src={staticFile(LAYA_SRC)}
      style={{
        height,
        width: height * LAYA_ASPECT,
        opacity: e,
        translate: `0px ${(1 - e) * 12}px`,
        ...style,
      }}
    />
  );
};

/** Jev has no mark on disk, so it is set as a wordmark with the hosted cloud
 * beside it — type in its accent, never a drawn imitation of a logo. */
export const JevMark: React.FC<{
  size?: number;
  delay?: number;
  byline?: boolean;
  style?: React.CSSProperties;
}> = ({ size = 72, delay = 0, byline = false, style }) => {
  const e = useEnter(delay, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.22,
        opacity: e,
        translate: `0px ${(1 - e) * 12}px`,
        ...style,
      }}
    >
      <Icon name="cloud" size={size * 0.9} color={JEV} strokeWidth={1.6} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: size,
            lineHeight: 1,
            color: JEV,
            textShadow: textGlow(JEV, 0.8),
          }}
        >
          Jev
        </div>
        {byline ? (
          <div
            style={{
              fontFamily: F.mono,
              fontSize: Math.max(16, size * 0.26),
              letterSpacing: 2,
              color: C.gray,
              textTransform: "uppercase",
            }}
          >
            by TypeSafe
          </div>
        ) : null}
      </div>
    </div>
  );
};
