import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type PiFeature = { label: string; short: string; sub: string; icon: IconName };

/** The seven lines that made it into Pi 1.0, in the order the film covers them. */
export const FEATURES: PiFeature[] = [
  { label: "Codemode", short: "Codemode", sub: "native MCP", icon: "link" },
  { label: "Virtual models", short: "Virtual models", sub: "for extensions", icon: "layers" },
  { label: "Deferred tool loading", short: "Deferred tools", sub: "tools on demand", icon: "download" },
  { label: "Cache warming", short: "Cache warming", sub: "Anthropic models", icon: "bolt" },
  { label: "Mid-conversation system messages", short: "System messages", sub: "transcript-aware", icon: "chat" },
  { label: "New TUI theme", short: "New theme", sub: "terminal interface", icon: "sparkle" },
  { label: "Full-screen mode", short: "Full-screen", sub: "on by default", icon: "eye" },
];

/** Where the seven sit on the 8 × 4 idea wall — spread out, so the ones that
 * stuck read as scattered survivors rather than a block. */
const WALL_CELLS = [1, 6, 10, 13, 19, 23, 28];
export const WALL_KEEP = FEATURES.map((f, i) => ({ index: WALL_CELLS[i], label: f.short }));

/** Row index of the cache-warming line, the one that carries the brand marks. */
const CACHE_ROW = 3;

/**
 * The Pi 1.0 changelog as the film's running scoreboard: all seven rows exist
 * from `shownAt`, dim, and each one lights when the narration reaches it.
 * `checkAt` stamps every row in turn against the release's one question,
 * `dimAt` pushes the whole list back when the story moves past it.
 */
export const FeatureLog: React.FC<{
  shownAt?: number;
  stagger?: number;
  /** Per-row frame the row lights; missing rows stay dim. */
  litAt?: (number | undefined)[];
  checkAt?: number;
  checkEvery?: number;
  dimAt?: number;
  focus?: number;
  focusAt?: number;
  /** Small chip on the first row ("MCP"). */
  mcpAt?: number;
  title?: string;
  width?: number;
  rowHeight?: number;
  size?: number;
  logos?: boolean;
  style?: React.CSSProperties;
}> = ({
  shownAt = 0,
  stagger = 3,
  litAt = [],
  checkAt,
  checkEvery = 6,
  dimAt,
  focus,
  focusAt = 0,
  mcpAt,
  title = "pi 1.0 · changelog",
  width = 1100,
  rowHeight = 84,
  size = 34,
  logos = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [shownAt, shownAt + 14], [0, 1], { ...clamp, easing: EASE });
  const dim = dimAt === undefined ? 1 : interpolate(frame, [dimAt, dimAt + 14], [1, 0.32], clamp);

  return (
    <div
      style={{
        width,
        borderRadius: 20,
        border: `1px solid ${C.teal}66`,
        background: `linear-gradient(170deg, ${C.panel}e6, ${C.bg}f2)`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.5), 0 0 40px ${C.neon}12`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 26}px`,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "16px 28px",
          borderBottom: `1px solid ${C.teal}33`,
          fontFamily: F.mono,
          fontSize: 22,
          color: C.gray,
          letterSpacing: 1,
        }}
      >
        <span style={{ color: C.neon }}>##</span>
        {title}
      </div>
      <div style={{ padding: "10px 0", opacity: dim }}>
        {FEATURES.map((f, i) => {
          const appear = interpolate(frame, [shownAt + 6 + i * stagger, shownAt + 18 + i * stagger], [0, 1], {
            ...clamp,
            easing: EASE,
          });
          const at = litAt[i];
          const lit = at === undefined ? 0 : interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
          const cAt = checkAt === undefined ? undefined : checkAt + i * checkEvery;
          const check = cAt === undefined ? 0 : interpolate(frame, [cAt, cAt + 8], [0, 1], { ...clamp, easing: EASE });
          const isFocus = focus === i && frame >= focusAt;
          const on = Math.max(lit, check);
          const fade = focus !== undefined && frame >= focusAt && !isFocus ? 0.35 : 1;
          const tone = on > 0.5 ? C.white : C.gray;
          return (
            <div
              key={f.label}
              style={{
                height: rowHeight,
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "0 28px",
                opacity: appear * fade,
                translate: `0px ${(1 - appear) * 14}px`,
                background: isFocus ? `${C.neon}14` : on > 0.5 ? `${C.neon}08` : "transparent",
                borderLeft: `4px solid ${on > 0.05 || isFocus ? C.neon : "transparent"}`,
                boxShadow: isFocus ? `inset 0 0 0 1px ${C.neon}66` : "none",
              }}
            >
              <span style={{ fontFamily: F.mono, fontSize: size * 0.62, color: on > 0.5 ? C.neon : `${C.gray}88`, width: 40 }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <Icon name={f.icon} size={size * 1.05} color={on > 0.5 ? C.neon : `${C.gray}99`} />
              <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: size,
                    color: tone,
                    textShadow: on > 0.5 ? textGlow(C.neon, 0.25 * on) : "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  {f.label}
                </span>
                <span style={{ fontFamily: F.regular, fontSize: size * 0.56, color: C.gray, opacity: 0.6 + on * 0.4 }}>
                  {f.sub}
                </span>
              </div>
              {i === 0 && mcpAt !== undefined && frame >= mcpAt ? (
                <span
                  style={{
                    fontFamily: F.mono,
                    fontSize: size * 0.62,
                    color: C.bg,
                    background: C.neon,
                    padding: "4px 14px",
                    borderRadius: 8,
                    opacity: interpolate(frame, [mcpAt, mcpAt + 8], [0, 1], clamp),
                    boxShadow: glow(C.neon, 0.5),
                  }}
                >
                  MCP
                </span>
              ) : null}
              {i === CACHE_ROW && logos && at !== undefined ? (
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <Logo name="anthropic" dir="yt-video-44" plate size={rowHeight * 0.58} delay={at} />
                  <Logo name="claude" dir="yt-video-44" size={rowHeight * 0.58} delay={at + 4} />
                </div>
              ) : null}
              {cAt !== undefined ? (
                <div
                  style={{
                    width: size * 1.2,
                    height: size * 1.2,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: `${C.neon}22`,
                    border: `1px solid ${C.neon}`,
                    opacity: check,
                    boxShadow: glow(C.neon, check * 0.6),
                  }}
                >
                  <Icon name="check" size={size * 0.75} color={C.neon} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
