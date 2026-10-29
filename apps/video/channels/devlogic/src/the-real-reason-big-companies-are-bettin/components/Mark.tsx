import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F } from "../../shared/theme";

/** Marks the pipeline copied into public/resources/yt-video-69/logos. */
export type MarkName =
  | "rust"
  | "bun"
  | "claude"
  | "javascript"
  | "zig"
  | "github"
  | "githubcopilot"
  | "openjdk"
  | "android"
  | "google"
  | "cplusplus"
  | "nodedotjs"
  | "openai"
  | "typescript"
  | "nvidia"
  | "csharp";

/**
 * Black marks vanish on the slate — they get the light plate, never a recolour.
 * Rust, Bun and Java were swapped in the library for a white and two colour
 * marks, which read on the slate as they are (white would vanish on the plate).
 */
const DARK: ReadonlySet<MarkName> = new Set<MarkName>(["github", "githubcopilot", "cplusplus", "openai"]);

/** C# came into the library as a hand-picked PNG; every other mark is SVG. */
const RASTER: ReadonlySet<MarkName> = new Set<MarkName>(["csharp"]);

/** Logo's own rise is switched off: it would start before frame 0. */
const SETTLED = -100000;

/**
 * This film's brand mark: the right folder, and a plate under the dark ones.
 *
 * The rise lives here, not in Logo. Logo slides by fractional pixels, and
 * Chrome snaps the image to whole pixels while it paints the tile at sub-pixel
 * positions — so the mark jittered inside its plate, worst inside a Panel that
 * rises at the same time. Here the whole tile is one composited layer that
 * moves in whole pixels, so mark, plate and label move together.
 */
export const Mark: React.FC<{
  name: MarkName;
  size?: number;
  delay?: number;
  label?: string;
  mute?: number;
  style?: React.CSSProperties;
}> = ({ name, size = 72, delay = 0, label, mute, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        opacity: e,
        translate: `0px ${Math.round((1 - e) * 14)}px`,
        willChange: "transform",
        ...style,
      }}
    >
      <Logo
        name={name}
        dir="yt-video-69"
        plate={DARK.has(name)}
        ext={RASTER.has(name) ? "png" : "svg"}
        size={size}
        delay={SETTLED}
        label={label}
        mute={mute}
      />
    </div>
  );
};

/**
 * A language with no mark in the library (Go): its name set in a tile the
 * same size as a plated logo, so a row of languages keeps one rhythm.
 */
export const LangTile: React.FC<{
  text: string;
  size?: number;
  delay?: number;
  label?: string;
  style?: React.CSSProperties;
}> = ({ text, size = 72, delay = 0, label, style }) => {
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
        translate: `0px ${(1 - e) * 14}px`,
        ...style,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.22,
          border: `1.5px solid ${C.gray}88`,
          background: C.panel,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.bold,
          fontSize: size * 0.42,
          color: C.white,
        }}
      >
        {text}
      </div>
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
