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
 *
 * `plate` puts a light tile under a dark mark (OpenAI, Anthropic): on the
 * channel's slate a black mark simply vanishes. The owner's rule for brand
 * marks is to change the ground under a mark, never its colour or shape, so
 * this is a tile rather than `invert()`. The tile is `size` square and the
 * mark sits inside it, so a plated logo takes the same room as a bare one.
 *
 * `ext` — for the rare mark the library holds only as a raster (a PNG someone
 * put in by hand); everything else is SVG.
 */
export const Logo: React.FC<{
  name: string;
  size?: number;
  delay?: number;
  label?: string;
  mute?: number;
  dir?: string;
  plate?: boolean;
  ext?: "svg" | "png";
  style?: React.CSSProperties;
}> = ({
  name,
  size = 84,
  delay = 0,
  label,
  mute = 0,
  dir = "yt-video-2",
  plate = false,
  ext = "svg",
  style,
}) => {
  const frame = useCurrentFrame();
  const src = staticFile(`resources/${dir}/logos/${name}.${ext}`);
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
      {plate ? (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: size * 0.22,
            background: "#F4F6F8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 6px 22px rgba(0,0,0,0.35)",
            opacity: 1 - mute * 0.45,
          }}
        >
          <Img
            src={src}
            style={{ width: size * 0.64, height: size * 0.64, filter: `grayscale(${mute})` }}
          />
        </div>
      ) : (
        <Img
          src={src}
          style={{
            width: size,
            height: size,
            filter: `grayscale(${mute}) brightness(${1 - mute * 0.45})`,
          }}
        />
      )}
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
