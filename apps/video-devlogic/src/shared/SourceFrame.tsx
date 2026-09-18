import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * Frames a chart pulled from a primary source, with a permanent attribution
 * caption. Every third-party chart in the film goes through this — the caption
 * is both editorial good practice and the licensing requirement noted in
 * public/resources/yt-video-2/MANIFEST.md.
 *
 * `src` is relative to public/, e.g. "resources/yt-video-2/charts/foo.png".
 */
export const SourceFrame: React.FC<{
  src: string;
  source: string;
  delay?: number;
  accent?: string;
  width?: number | string;
  height?: number | string;
  /** white charts read badly on the dark grade — this lifts them onto a plate */
  plate?: boolean;
}> = ({
  src,
  source,
  delay = 0,
  accent = C.neon,
  width = 1180,
  height,
  plate = true,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], {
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
        gap: 18,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [22, 0])}px`,
      }}
    >
      <div
        style={{
          width,
          height,
          borderRadius: 14,
          overflow: "hidden",
          background: plate ? "#F4F6F8" : "transparent",
          border: `1px solid ${accent}33`,
          boxShadow: `0 30px 90px rgba(0,0,0,0.55), 0 0 40px ${accent}12`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: plate ? 18 : 0,
        }}
      >
        <Img
          src={staticFile(src)}
          style={{
            maxWidth: "100%",
            maxHeight: "100%",
            objectFit: "contain",
            display: "block",
          }}
        />
      </div>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 18,
          letterSpacing: 2.5,
          textTransform: "uppercase",
          color: C.gray,
        }}
      >
        {source}
      </div>
    </div>
  );
};
