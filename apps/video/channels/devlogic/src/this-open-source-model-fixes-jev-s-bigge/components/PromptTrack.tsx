import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

export type SegKind = "context" | "think" | "repeat" | "option" | "answer";

export type PromptSeg = {
  label: string;
  kind: SegKind;
  /** Relative width. */
  w: number;
  at?: number;
  /** Frames a `think` segment takes to fill. */
  fill?: number;
  /** Frame the segment is struck out (an ablation). */
  struckAt?: number;
  /** Frame the struck segment comes back. */
  restoreAt?: number;
  /** Frame the segment is lit as the focus of the moment. */
  litAt?: number;
  litEnd?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Left edge and width of every segment, so a scene can draw on top of them. */
export const trackLayout = (segs: PromptSeg[], width: number, gap = 12) => {
  const total = segs.reduce((s, x) => s + x.w, 0);
  const avail = width - gap * (segs.length - 1);
  let x = 0;
  return segs.map((s) => {
    const w = (avail * s.w) / total;
    const r = { x, w, cx: x + w / 2 };
    x += w + gap;
    return r;
  });
};

/**
 * What Jeeves actually reads and writes, as one strip of blocks in order:
 * situation, question, the reasoning it writes, the question and options
 * repeated, and the answer slot the pointer head reads from. Acts 2 comes back
 * to it three times — to build it, to point at it, and to break it in the
 * ablations — so the layout never moves between those scenes.
 *
 * `tags` pins the reserved marker tokens on the left edge of segments and can
 * swap them for plain words (`swapAt` … `swapEnd`).
 */
export const PromptTrack: React.FC<{
  segments: PromptSeg[];
  width?: number;
  height?: number;
  gap?: number;
  tags?: {
    at: number;
    texts: string[];
    swapAt?: number;
    swapTexts?: string[];
    swapEnd?: number;
  };
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ segments, width = 1680, height = 110, gap = 12, tags, accent = C.neon, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const lay = trackLayout(segments, width, gap);
  const tagIn = tags ? interpolate(frame, [tags.at, tags.at + 12], [0, 1], { ...clamp, easing: EASE }) : 0;
  const swapped =
    tags?.swapAt !== undefined && frame >= tags.swapAt && (tags.swapEnd === undefined || frame < tags.swapEnd);

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {segments.map((s, i) => {
        const at = s.at ?? delay + i * 6;
        const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const struck =
          s.struckAt !== undefined
            ? interpolate(frame, [s.struckAt, s.struckAt + 10], [0, 1], clamp) *
              (s.restoreAt !== undefined ? interpolate(frame, [s.restoreAt, s.restoreAt + 10], [1, 0], clamp) : 1)
            : 0;
        const lit =
          s.litAt !== undefined
            ? interpolate(frame, [s.litAt, s.litAt + 10], [0, 1], clamp) *
              (s.litEnd !== undefined ? interpolate(frame, [s.litEnd, s.litEnd + 10], [1, 0], clamp) : 1)
            : 0;
        const { x, w } = lay[i];
        const think = s.kind === "think";
        const fillP = think
          ? interpolate(frame, [at + 4, at + 4 + (s.fill ?? 60)], [0, 1], { ...clamp, easing: EASE })
          : 1;
        const tint =
          s.kind === "answer" || think ? accent : s.kind === "context" ? C.gray : C.teal;
        const border =
          s.kind === "repeat"
            ? `2px dashed ${C.teal}`
            : s.kind === "answer"
              ? `2px solid ${accent}`
              : s.kind === "option"
                ? `2px solid ${C.teal}aa`
                : think
                  ? `2px solid ${accent}66`
                  : `2px solid ${C.gray}44`;
        return (
          <div
            key={`${s.label}-${i}`}
            style={{
              position: "absolute",
              left: x,
              top: 0,
              width: w,
              height,
              borderRadius: 14,
              border,
              boxSizing: "border-box",
              background: s.kind === "context" ? `${C.panel}dd` : `${C.bgDeep}cc`,
              boxShadow: s.kind === "answer" || lit > 0 ? glow(accent, 0.6 + lit * 0.8) : "none",
              overflow: "hidden",
              opacity: e * (1 - struck * 0.6),
              translate: `0px ${(1 - e) * 16}px`,
            }}
          >
            {think ? (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `repeating-linear-gradient(90deg, ${accent}40 0 22px, ${accent}14 22px 30px)`,
                  transformOrigin: "left center",
                  scale: `${fillP} 1`,
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: s.kind === "option" ? F.bold : F.mono,
                fontSize: s.kind === "option" ? 26 : 24,
                letterSpacing: s.kind === "option" ? 0 : 2,
                textTransform: s.kind === "option" ? "none" : "uppercase",
                color: struck > 0.5 ? C.danger : s.kind === "option" ? C.white : tint,
                whiteSpace: "nowrap",
              }}
            >
              {s.label}
            </div>
            <div
              style={{
                position: "absolute",
                left: 8,
                right: 8,
                top: "50%",
                height: 4,
                background: C.danger,
                boxShadow: glow(C.danger, 0.8),
                transformOrigin: "left center",
                scale: `${struck} 1`,
              }}
            />
          </div>
        );
      })}

      {tags
        ? tags.texts.map((t, i) => {
            if (!t || !lay[i]) return null;
            const text = swapped ? tags.swapTexts?.[i] ?? t : t;
            const color = swapped ? C.danger : accent;
            return (
              <div
                key={`tag-${i}`}
                style={{
                  position: "absolute",
                  left: lay[i].x - 6,
                  top: -58,
                  padding: "6px 12px",
                  borderRadius: 8,
                  background: C.bgDeep,
                  border: `1px solid ${color}`,
                  boxShadow: glow(color, 0.5),
                  fontFamily: F.mono,
                  fontSize: 20,
                  color,
                  whiteSpace: "nowrap",
                  opacity: tagIn,
                  translate: `0px ${(1 - tagIn) * -10}px`,
                }}
              >
                {text}
              </div>
            );
          })
        : null}
    </div>
  );
};
