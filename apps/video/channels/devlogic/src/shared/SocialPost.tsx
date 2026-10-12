import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type PostBody = {
  author: string;
  handle?: string;
  date?: string;
  /** Avatar letters. Defaults to the author's initials. */
  initials?: string;
  /** Verbatim text. Only when the exact words are known. */
  text?: React.ReactNode;
  /** Placeholder text bars, for a post whose wording is not on screen. */
  lines?: number;
  /** Frame the post appears. */
  at?: number;
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

const Body: React.FC<{ post: PostBody; accent: string; small?: boolean }> = ({ post, accent, small }) => {
  const s = small ? 0.8 : 1;
  const lines = post.lines ?? 0;
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 18 * s }}>
        <div
          style={{
            width: 64 * s,
            height: 64 * s,
            borderRadius: "50%",
            background: `linear-gradient(135deg, ${C.teal}, ${C.panel})`,
            border: `2px solid ${accent}66`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: 24 * s,
            color: C.white,
            flexShrink: 0,
          }}
        >
          {post.initials ?? initialsOf(post.author)}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontFamily: F.bold, fontSize: 30 * s, color: C.white }}>{post.author}</span>
          <span style={{ fontFamily: F.mono, fontSize: 19 * s, color: C.gray }}>
            {[post.handle, post.date].filter(Boolean).join(" · ")}
          </span>
        </div>
      </div>
      {post.text ? (
        <div
          style={{
            marginTop: 24 * s,
            fontFamily: F.regular,
            fontSize: 32 * s,
            lineHeight: 1.4,
            color: C.white,
          }}
        >
          {post.text}
        </div>
      ) : null}
      {lines > 0 ? (
        <div style={{ marginTop: 26 * s, display: "flex", flexDirection: "column", gap: 16 * s }}>
          {Array.from({ length: lines }, (_, i) => (
            <div
              key={i}
              style={{
                height: 14 * s,
                borderRadius: 7,
                width: i === lines - 1 ? "58%" : `${92 - ((i * 17) % 14)}%`,
                background: `${C.gray}40`,
              }}
            />
          ))}
        </div>
      ) : null}
    </>
  );
};

/**
 * A social-media post as a card: avatar, author, handle and date, then either
 * the verbatim text or placeholder bars — and, for a quote-post, the earlier
 * post embedded inside it.
 *
 * `QuoteBlock` is a pull quote that must carry exact words; `ClaimCard` is
 * about the evidence behind a claim. Neither shows *the act of posting*: who
 * said it, when, and that a later post points back at an earlier one. `lines`
 * exists for the common case where the date and author are the point and the
 * wording is not ours to paraphrase. No platform logo is drawn, so the card
 * never depends on a brand file being on disk.
 */
export const SocialPost: React.FC<
  PostBody & {
    quoted?: PostBody;
    /** A chip pinned to the bottom of the card. */
    tag?: React.ReactNode;
    tagAt?: number;
    width?: number;
    accent?: string;
    delay?: number;
    style?: React.CSSProperties;
  }
> = ({ quoted, tag, tagAt = 0, width = 900, accent = C.neon, delay = 0, style, ...post }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const at = post.at ?? delay;
  const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const qAt = quoted?.at ?? at + 10;
  const q = interpolate(frame, [qAt, qAt + 16], [0, 1], { ...clamp, easing: EASE });
  const t = interpolate(frame, [tagAt, tagAt + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <div
      style={{
        width,
        padding: "40px 46px",
        borderRadius: 28,
        background: "rgba(26, 30, 35, 0.92)",
        border: `1.5px solid ${accent}44`,
        boxShadow: `${glow(accent, 0.35)}, 0 30px 80px rgba(0,0,0,0.5)`,
        opacity: e,
        translate: `0px ${(1 - e) * 26}px`,
        ...style,
      }}
    >
      <Body post={post} accent={accent} />
      {quoted ? (
        <div
          style={{
            marginTop: 28,
            padding: "28px 32px",
            borderRadius: 20,
            border: `1.5px solid ${C.gray}44`,
            background: `${C.panel}88`,
            opacity: q,
            translate: `0px ${(1 - q) * 18}px`,
          }}
        >
          <Body post={quoted} accent={accent} small />
        </div>
      ) : null}
      {tag ? (
        <div style={{ marginTop: 28, opacity: t, translate: `0px ${(1 - t) * 12}px` }}>{tag}</div>
      ) : null}
    </div>
  );
};
