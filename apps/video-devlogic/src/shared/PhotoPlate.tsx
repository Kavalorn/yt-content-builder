import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * Full-bleed photograph with a gradient scrim and a permanent credit line.
 *
 * Exists because `SourceFrame` is a *boxed chart with a caption underneath* —
 * the wrong shape here. Rule 13 wants the imagery filling the frame, while the
 * asset manifests want the credit legible for the whole time the photo is up.
 * Those two only coexist if the credit lives inside the photo layer, which is
 * what this component is.
 *
 * The entrance is opacity only. A full-frame photo is exactly the element rule
 * 5 is about: any slow scale on it reads as cheap through the web renderer.
 *
 * `src` is relative to public/, e.g. "resources/yt-video-5/photos/moon.jpg".
 */
export const PhotoPlate: React.FC<{
  src: string;
  /** Attribution, kept on screen for the life of the shot. */
  credit: string;
  /** CSS object-position — which part of the frame survives the crop. */
  focus?: string;
  /** 0 → bare photo, 1 → heavy darkening. Raise it when text sits on top. */
  scrim?: number;
  /** Colour wash over the photo, so a stock image joins the channel grade. */
  tint?: string;
  delay?: number;
  /** Content laid over the photo. Positioned by the caller. */
  children?: React.ReactNode;
}> = ({
  src,
  credit,
  focus = "50% 50%",
  scrim = 0.45,
  tint = C.bgDeep,
  delay = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill name="PhotoPlate">
      <Img
        src={staticFile(src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: focus,
          opacity: enter,
        }}
      />

      {/* Grade + legibility. The vertical gradient is heavier at the edges,
          where the titles and the credit sit, and lightest across the middle
          so the subject of the photo stays visible. */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, ${tint}${scrimHex(scrim)} 0%, ${tint}${scrimHex(scrim * 0.35)} 42%, ${tint}${scrimHex(scrim * 1.15)} 100%)`,
          opacity: enter,
        }}
      />

      {children}

      <div
        style={{
          position: "absolute",
          right: 56,
          bottom: 34,
          fontFamily: F.mono,
          fontSize: 17,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: C.gray,
          opacity: enter * 0.75,
          textShadow: "0 2px 12px rgba(0,0,0,0.9)",
        }}
      >
        {credit}
      </div>
    </AbsoluteFill>
  );
};

/** 0…1 opacity → the two hex digits an `#rrggbbaa` colour wants. */
const scrimHex = (v: number) =>
  Math.round(Math.max(0, Math.min(1, v)) * 255)
    .toString(16)
    .padStart(2, "0");
