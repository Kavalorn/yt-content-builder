import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/** 0 → 1 over `dur` frames from `from`, clamped. The non-hook twin of
 * `useEnter`, for values computed inside `.map()`. */
export const ramp = (frame: number, from: number, dur = 14, easing = EASE) =>
  interpolate(frame, [from, from + Math.max(1, dur)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** Fade + short rise for an element that appears at `at`. */
export const rise = (frame: number, at: number, dist = 18): React.CSSProperties => {
  const e = ramp(frame, at, 14);
  return { opacity: e, translate: `0px ${(1 - e) * dist}px` };
};

/**
 * The marks this film uses, as the pipeline copied them into
 * public/resources/yt-video-70/logos. `plate` — a black mark that vanishes on
 * the slate gets a light tile under it (the owner's rule: change the ground,
 * never the mark). `tile` — the file is already an opaque square app icon, so
 * it only gets rounded corners. `crop` — Harvard's PNG is a 16:9 canvas with
 * the shield in the middle; the box is cut to the shield.
 */
const MARKS = {
  harvard: { file: "harvarduniversity.png", plate: false, tile: false, crop: true },
  github: { file: "github.svg", plate: true, tile: false, crop: false },
  haas: { file: "haasschoolofbusiness.webp", plate: false, tile: true, crop: false },
  multitudes: { file: "multitudes.png", plate: false, tile: true, crop: false },
  jellyfish: { file: "jellyfish.png", plate: false, tile: true, crop: false },
  claude: { file: "claude.svg", plate: false, tile: false, crop: false },
  cursor: { file: "cursor.svg", plate: true, tile: false, crop: false },
  copilot: { file: "githubcopilot.svg", plate: true, tile: false, crop: false },
  bcg: { file: "bostonconsultinggroup.svg", plate: false, tile: false, crop: false },
  metr: { file: "metr.png", plate: false, tile: false, crop: false },
} as const;

export type MarkName = keyof typeof MARKS;

export const BrandMark: React.FC<{
  name: MarkName;
  size?: number;
  delay?: number;
  label?: string;
  labelSize?: number;
  style?: React.CSSProperties;
}> = ({ name, size = 72, delay = 0, label, labelSize = 20, style }) => {
  const frame = useCurrentFrame();
  const m = MARKS[name];
  const src = staticFile(`resources/yt-video-70/logos/${m.file}`);
  const e = ramp(frame, delay, 12);

  let mark: React.ReactNode;
  if (m.plate) {
    mark = (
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
        }}
      >
        <Img src={src} style={{ width: size * 0.64, height: size * 0.64 }} />
      </div>
    );
  } else if (m.crop) {
    mark = (
      <div
        style={{
          width: size * 0.86,
          height: size,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Img src={src} style={{ height: size * 1.06, flexShrink: 0 }} />
      </div>
    );
  } else {
    mark = (
      <Img
        src={src}
        style={{
          width: size,
          height: size,
          borderRadius: m.tile ? size * 0.2 : 0,
          objectFit: "contain",
        }}
      />
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        opacity: e,
        translate: `0px ${(1 - e) * 12}px`,
        ...style,
      }}
    >
      {mark}
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: labelSize,
            letterSpacing: 1.5,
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

/** Small uppercase mono label — axis captions, card kickers, chips. */
export const Tag: React.FC<{
  children: React.ReactNode;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, color = C.gray, size = 20, style }) => (
  <div
    style={{
      fontFamily: F.mono,
      fontSize: size,
      letterSpacing: 2.5,
      textTransform: "uppercase",
      color,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Pill with an outline in its own colour. */
export const Pill: React.FC<{
  children: React.ReactNode;
  color?: string;
  solid?: boolean;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, color = C.neon, solid = false, size = 24, style }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      padding: `${size * 0.4}px ${size * 0.9}px`,
      borderRadius: 999,
      border: `1.5px solid ${color}`,
      background: solid ? color : `${color}14`,
      color: solid ? C.bg : color,
      fontFamily: F.bold,
      fontSize: size,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Full-frame absolute stage, so scenes can place things in 1920×1080 pixels. */
export const Stage: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children,
  style,
}) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, ...style }}>
    {children}
  </div>
);
