import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type CopySide = {
  label: string;
  sub?: string;
  /** On-disk location; `{v}` is replaced by the side's current version. */
  path: string;
  icon?: IconName;
};

const Card: React.FC<{
  side: CopySide;
  version: string;
  versionAt: number;
  tone: string;
  at: number;
  width: number;
  size?: string;
  sizeAt?: number;
}> = ({ side, version, versionAt, tone, at, width, size, sizeAt }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const ver = interpolate(frame, [versionAt, versionAt + 10], [0, 1], { ...clamp, easing: EASE });
  const sizeIn = sizeAt === undefined ? 1 : interpolate(frame, [sizeAt, sizeAt + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div
      style={{
        width,
        minHeight: 480,
        boxSizing: "border-box",
        padding: "38px 40px",
        borderRadius: 22,
        background: "rgba(14,17,21,0.92)",
        border: `2px solid ${tone}66`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.5), 0 0 50px ${tone}18`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 22}px`,
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {side.icon ? <Icon name={side.icon} size={38} color={tone} /> : null}
        <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, textTransform: "uppercase", color: tone }}>{side.label}</div>
      </div>
      {side.sub ? <div style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>{side.sub}</div> : null}
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 92,
          fontWeight: 700,
          color: C.white,
          textShadow: `0 0 26px ${tone}55`,
          opacity: ver,
          translate: `0px ${(1 - ver) * -18}px`,
        }}
      >
        {version}
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, wordBreak: "break-all", minHeight: 60 }}>
        {side.path.replace("{v}", version)}
      </div>
      {size ? (
        <div style={{ display: "flex", alignItems: "baseline", gap: 14, opacity: sizeIn, translate: `0px ${(1 - sizeIn) * 12}px` }}>
          <span style={{ fontFamily: F.bold, fontSize: 64, color: tone }}>{size}</span>
          <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>on disk</span>
        </div>
      ) : null}
    </div>
  );
};

/**
 * Two copies of one artifact — the one the user installed and a private copy
 * something else runs from — identical when the copy is made, then apart.
 *
 * For "it is not running what you think it is": a daemon's own package copy,
 * a vendored dependency, a pinned image against latest, a cached binary. A
 * version bump on one card alone would only say "there is a newer version";
 * the point is that both exist at once and only one of them moves, so the
 * copy steps through `bumps` while the source keeps its number, and the
 * glyph between them goes from `=` to `≠`. The copy's path carries `{v}`, so
 * the folder it lives in moves with it.
 */
export const CopyDrift: React.FC<{
  source: CopySide;
  copy: CopySide;
  version: string;
  bumps?: string[];
  bumpAt?: number;
  bumpEvery?: number;
  copyAt?: number;
  copyLabel?: string;
  sameAt?: number;
  sameLabel?: string;
  driftLabel?: string;
  size?: string;
  sizeAt?: number;
  width?: number;
  accent?: string;
  driftColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  source,
  copy,
  version,
  bumps = [],
  bumpAt,
  bumpEvery = 30,
  copyAt,
  copyLabel = "copy",
  sameAt,
  sameLabel = "identical",
  driftLabel = "drifted",
  size,
  sizeAt,
  width = 1640,
  accent = C.neon,
  driftColor = C.qwen,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const glyphW = 200;
  const cardW = (width - glyphW) / 2;
  const cAt = copyAt ?? delay + 20;
  const sAt = sameAt ?? cAt + 20;

  let step = -1;
  if (bumpAt !== undefined) {
    bumps.forEach((_, i) => {
      if (frame >= bumpAt + i * bumpEvery) step = i;
    });
  }
  const drifted = step >= 0;
  const copyVersion = drifted ? bumps[step] : version;
  const copyVersionAt = drifted && bumpAt !== undefined ? bumpAt + step * bumpEvery : cAt;

  const arrow = interpolate(frame, [cAt - 6, cAt + 10], [0, 1], { ...clamp, easing: EASE });
  const same = interpolate(frame, [sAt, sAt + 10], [0, 1], { ...clamp, easing: EASE });
  const apart = bumpAt === undefined ? 0 : interpolate(frame, [bumpAt, bumpAt + 10], [0, 1], { ...clamp, easing: EASE });
  const glyphTone = drifted ? driftColor : accent;

  return (
    <div style={{ display: "flex", alignItems: "center", width, ...style }}>
      <Card side={source} version={version} versionAt={delay} tone={accent} at={delay} width={cardW} />

      <div style={{ position: "relative", width: glyphW, height: 260, flexShrink: 0 }}>
        {/* the copy arrow, drawn left to right */}
        <div
          style={{
            position: "absolute",
            left: 18,
            right: 30,
            top: 60,
            borderTop: `3px dashed ${C.teal}`,
            scale: `${arrow} 1`,
            transformOrigin: "left center",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 18,
            top: 50,
            width: 0,
            height: 0,
            borderTop: "11px solid transparent",
            borderBottom: "11px solid transparent",
            borderLeft: `16px solid ${C.teal}`,
            opacity: arrow,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 14,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            opacity: arrow,
          }}
        >
          {copyLabel}
        </div>

        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 96,
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 120,
            lineHeight: 1,
            color: glyphTone,
            textShadow: `0 0 30px ${glyphTone}88`,
            opacity: same,
          }}
        >
          {drifted ? "≠" : "="}
        </div>
        <div
          style={{
            position: "absolute",
            left: -20,
            right: -20,
            top: 226,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: glyphTone,
            opacity: same,
          }}
        >
          {drifted ? driftLabel : sameLabel}
        </div>
      </div>

      <div
        style={{
          borderRadius: 22,
          boxShadow: apart > 0 ? glow(driftColor, apart * 0.8) : "none",
        }}
      >
        <Card
          side={copy}
          version={copyVersion}
          versionAt={copyVersionAt}
          tone={drifted ? driftColor : accent}
          at={cAt}
          width={cardW}
          size={size}
          sizeAt={sizeAt}
        />
      </div>
    </div>
  );
};
