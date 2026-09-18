import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * Brand mark from `public/resources/<dir>/logos` (Simple Icons, CC0).
 * `mute` drains the brand colour to grey — used when a logo represents work
 * that has been automated away rather than a live tool.
 *
 * `dir` picks the video's own resource folder. Each video downloads the marks
 * it needs into its own folder with its own MANIFEST entry, so logos are never
 * copied between folders — the attribution has to travel with the file.
 */
export const Logo: React.FC<{
  name: string;
  size?: number;
  delay?: number;
  label?: string;
  mute?: number;
  dir?: string;
  style?: React.CSSProperties;
}> = ({
  name,
  size = 84,
  delay = 0,
  label,
  mute = 0,
  dir = "yt-video-2",
  style,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [14, 0])}px`,
        ...style,
      }}
    >
      <Img
        src={staticFile(`resources/${dir}/logos/${name}.svg`)}
        style={{
          width: size,
          height: size,
          filter: `grayscale(${mute}) brightness(${1 - mute * 0.45})`,
        }}
      />
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
