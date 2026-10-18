import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { Cursor } from "./PointerPath";
import { C, EASE, EASE_IO, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Height of every action pill; the cursor aims at its middle. */
export const PILL_H = 88;
/** Fixed widths, so "Subscribe" → "Subscribed" never shoves its neighbours. */
export const SUBSCRIBE_W = 310;
/** Subscribe button plus the bell that appears beside it. */
export const SUBSCRIBE_GROUP_W = SUBSCRIBE_W + 18 + 76;
export const LIKE_W = 210;
export const COMMENT_W = 280;

/** 0 → 1 → 0 around a press: the button dips and springs back. */
const pressDip = (frame: number, at: number) => interpolate(frame, [at - 2, at + 2, at + 8], [0, 1, 0], clamp);

const pill = (width: number): React.CSSProperties => ({
  position: "relative",
  boxSizing: "border-box",
  width,
  height: PILL_H,
  borderRadius: 999,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 14,
  fontFamily: F.bold,
  fontSize: 34,
  letterSpacing: 1,
  whiteSpace: "nowrap",
});

const Ripple: React.FC<{ at: number; color: string }> = ({ at, color }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 20], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        inset: -4,
        borderRadius: 999,
        border: `3px solid ${color}`,
        opacity: t > 0 ? 1 - t : 0,
        scale: `${1 + t * 0.18}`,
      }}
    />
  );
};

/** Grey until pressed, then the accent tint — Like and Comment share it. */
const toggled = (done: boolean, accent: string): React.CSSProperties => ({
  background: done ? `${accent}1F` : C.panel,
  border: `2px solid ${done ? accent : "transparent"}`,
  color: done ? accent : C.white,
  boxShadow: done ? glow(accent, 0.5) : "none",
});

/** White "Subscribe" that turns into a grey "Subscribed", then the bell rings in beside it. */
export const SubscribeButton: React.FC<{ pressAt: number; accent?: string }> = ({ pressAt, accent = C.neon }) => {
  const frame = useCurrentFrame();
  const done = frame >= pressAt + 2;
  const bell = interpolate(frame, [pressAt + 10, pressAt + 22], [0, 1], { ...clamp, easing: EASE });
  const ring = interpolate(frame, [pressAt + 22, pressAt + 26, pressAt + 30, pressAt + 34, pressAt + 38], [0, -16, 12, -6, 0], clamp);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <div
        style={{
          ...pill(SUBSCRIBE_W),
          background: done ? C.panel : C.white,
          color: done ? C.gray : C.bgDeep,
          translate: `0px ${pressDip(frame, pressAt) * 3}px`,
          boxShadow: done ? "none" : `0 0 30px ${C.white}44`,
        }}
      >
        {done ? "Subscribed" : "Subscribe"}
        <Ripple at={pressAt} color={accent} />
      </div>
      <div
        style={{
          width: 76,
          height: 76,
          borderRadius: 38,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: C.panel,
          opacity: bell,
          translate: `0px ${(1 - bell) * 10}px`,
          boxShadow: glow(accent, bell),
        }}
      >
        <Icon name="bell" size={40} color={accent} strokeWidth={2} style={{ rotate: `${ring}deg` }} />
      </div>
    </div>
  );
};

/** Thumbs-up pill: on the press the thumb fills with the accent and kicks once. */
export const LikeButton: React.FC<{ pressAt: number; accent?: string }> = ({ pressAt, accent = C.neon }) => {
  const frame = useCurrentFrame();
  const done = frame >= pressAt + 2;
  const kick = [pressAt + 2, pressAt + 7, pressAt + 14];

  return (
    <div style={{ ...pill(LIKE_W), ...toggled(done, accent), translate: `0px ${pressDip(frame, pressAt) * 3}px` }}>
      <Icon
        name="thumb"
        size={40}
        color={done ? accent : C.white}
        strokeWidth={2}
        style={{
          fill: done ? accent : "none",
          scale: `${interpolate(frame, kick, [1, 1.35, 1], clamp)}`,
          rotate: `${interpolate(frame, kick, [0, -14, 0], clamp)}deg`,
        }}
      />
      Like
      <Ripple at={pressAt} color={accent} />
    </div>
  );
};

/** Speech-bubble pill: once pressed, typing dots start inside the bubble. */
export const CommentButton: React.FC<{ pressAt: number; accent?: string }> = ({ pressAt, accent = C.neon }) => {
  const frame = useCurrentFrame();
  const done = frame >= pressAt + 2;

  return (
    <div style={{ ...pill(COMMENT_W), ...toggled(done, accent), translate: `0px ${pressDip(frame, pressAt) * 3}px` }}>
      <div style={{ position: "relative", width: 40, height: 40 }}>
        <Icon name="chat" size={40} color={done ? accent : C.white} strokeWidth={2} />
        {done
          ? [0, 1, 2].map((i) => {
              const phase = (frame - pressAt - i * 4 + 36) % 18;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: 11 + i * 7,
                    top: 15.5,
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    background: accent,
                    translate: `0px ${interpolate(phase, [0, 5, 10, 18], [0, -3, 0, 0], clamp)}px`,
                  }}
                />
              );
            })
          : null}
      </div>
      Comment
      <Ripple at={pressAt} color={accent} />
    </div>
  );
};

export type Click = { x: number; y: number; at: number };

/**
 * The pointer walking onto each target in turn and pressing it. `x`/`y` are in
 * the parent's own pixels (the parent must be `position: relative`), `at` is
 * the press frame — the same one the button under it is given. `from` is where
 * it enters, relative to the first target.
 */
export const ClickCursor: React.FC<{ clicks: Click[]; from?: [number, number] }> = ({ clicks, from = [260, 180] }) => {
  const frame = useCurrentFrame();
  const path = [...clicks].sort((a, b) => a.at - b.at);
  const first = path[0];
  const last = path[path.length - 1];
  if (!first || !last) return null;

  const keys: [number, number, number][] = [
    [first.at - 22, first.x + from[0], first.y + from[1]],
    [first.at - 2, first.x, first.y],
  ];
  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const next = path[i];
    keys.push([Math.max(prev.at + 8, next.at - 18), prev.x, prev.y], [next.at - 2, next.x, next.y]);
  }
  // interpolate() wants a strictly rising range; presses packed tighter just walk faster.
  for (let i = 1; i < keys.length; i++) keys[i][0] = Math.max(keys[i][0], keys[i - 1][0] + 1);

  const times = keys.map((k) => k[0]);
  const x = interpolate(frame, times, keys.map((k) => k[1]), { ...clamp, easing: EASE_IO });
  const y = interpolate(frame, times, keys.map((k) => k[2]), { ...clamp, easing: EASE_IO });
  const dip = path.reduce((sum, c) => sum + pressDip(frame, c.at), 0);

  return (
    <Cursor
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        zIndex: 2,
        translate: `${x - 2}px ${y - 2 + dip * 3}px`,
        opacity: interpolate(frame, [first.at - 24, first.at - 16, last.at + 30, last.at + 40], [0, 1, 1, 0], clamp),
      }}
    />
  );
};

/**
 * The channel's mid-film "like and subscribe" beat: avatar, channel name, the
 * subscribe button and the like button, each pressed by a cursor, the button
 * settling into "subscribed + bell" and the thumb filling in.
 *
 * Every film has exactly one of these (constitution rule 14), so it lives
 * here instead of being redrawn per video. It shows the gesture and nothing
 * else — the reason to subscribe is spoken, and printing it too would compete
 * with the voice. The film's last frame is a different thing: EndCard.
 */
export const SubscribeCard: React.FC<{
  channel?: string;
  /** Mono line under the channel name. */
  handle?: string;
  /** Frame the cursor presses Subscribe. */
  pressAt?: number;
  /**
   * Frame the cursor presses Like. Defaults to a second after Subscribe; put
   * it on the spoken "like" when the narration says it first.
   */
  likeAt?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  channel = "DevLogic",
  handle = "AI · software development",
  pressAt = 40,
  likeAt,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const like = likeAt ?? pressAt + 30;
  const mid = PILL_H / 2 + 4;

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 44,
        padding: "44px 56px",
        borderRadius: 32,
        background: "rgba(26, 30, 35, 0.9)",
        border: `2px solid ${accent}55`,
        boxShadow: `${glow(accent, 0.6)}, 0 30px 80px rgba(0,0,0,0.5)`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        ...style,
      }}
    >
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ width: 150, height: 150, borderRadius: 75, border: `3px solid ${accent}` }}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontFamily: F.bold, fontSize: 60, color: C.white, lineHeight: 1 }}>{channel}</div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>{handle}</div>
      </div>

      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 28, marginLeft: 30 }}>
        <SubscribeButton pressAt={pressAt} accent={accent} />
        <LikeButton pressAt={like} accent={accent} />
        <ClickCursor
          clicks={[
            { x: SUBSCRIBE_W * 0.45, y: mid, at: pressAt },
            { x: SUBSCRIBE_GROUP_W + 28 + LIKE_W * 0.45, y: mid, at: like },
          ]}
        />
      </div>
    </div>
  );
};
