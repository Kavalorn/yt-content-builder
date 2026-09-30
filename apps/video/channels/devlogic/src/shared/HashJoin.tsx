import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type HashLane = {
  /** Who holds this copy — a name, or a brand mark standing in for it. */
  owner: React.ReactNode;
  ownerSub?: string;
  at?: number;
};

const HEX = "0123456789abcdef";

/**
 * Why a hashed identifier is not an anonymous one: the same input, hashed by
 * two parties who never talk, lands on the same digest — and equal digests
 * are a join key.
 *
 * Two lanes, each `owner → input → hash → digest`. The digest resolves out of
 * scrambled hex, so the viewer sees it being *computed*, and the two digests
 * end up stacked in one column; at `matchAt` a bracket closes between them.
 * A `FlowChain` could draw one lane, but the claim is the coincidence of two
 * lanes, and that needs them aligned on the same x.
 */
export const HashJoin: React.FC<{
  input: string;
  digest: string;
  fn?: string;
  top: HashLane;
  bottom: HashLane;
  matchAt?: number;
  matchLabel?: string;
  width?: number;
  accent?: string;
  matchColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  input,
  digest,
  fn = "hash()",
  top,
  bottom,
  matchAt,
  matchLabel = "Match",
  width = 1600,
  accent = C.neon,
  matchColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const matched = matchAt !== undefined && frame >= matchAt;
  const m = matchAt === undefined ? 0 : interpolate(frame, [matchAt, matchAt + 14], [0, 1], { ...clamp, easing: EASE });

  const cols = [0, 0.2, 0.47, 0.62].map((f) => f * width);
  const digestW = width - cols[3] - 70;

  const lane = (l: HashLane, i: number) => {
    const at = l.at ?? delay;
    const e = (k: number) => interpolate(frame, [at + k, at + k + 12], [0, 1], { ...clamp, easing: EASE });
    const resolved = Math.floor(interpolate(frame, [at + 26, at + 50], [0, digest.length], clamp));
    const shown = digest
      .split("")
      .map((ch, k) => (k < resolved ? ch : HEX[Math.floor(Math.abs(Math.sin((frame + k * 13) * 12.9898)) * 16) % 16]))
      .join("");
    const arrow = (x: number, w: number, k: number) => (
      <div
        style={{
          position: "absolute",
          left: x,
          top: 58,
          width: w * interpolate(frame, [at + k, at + k + 10], [0, 1], { ...clamp, easing: EASE_IO }),
          height: 3,
          background: `${accent}88`,
        }}
      />
    );
    const box: React.CSSProperties = {
      position: "absolute",
      top: 18,
      height: 84,
      borderRadius: 16,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      boxSizing: "border-box",
    };
    return (
      <div key={i} style={{ position: "relative", height: 120, opacity: e(0) }}>
        <div style={{ ...box, left: cols[0], width: cols[1] - 40, flexDirection: "column", gap: 4 }}>
          {l.owner}
          {l.ownerSub ? (
            <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>
              {l.ownerSub}
            </div>
          ) : null}
        </div>
        {arrow(cols[1] - 36, 30, 4)}
        <div
          style={{
            ...box,
            left: cols[1],
            width: cols[2] - cols[1] - 40,
            gap: 14,
            background: C.bg,
            border: `2px solid ${C.panel}`,
            opacity: e(6),
            fontFamily: F.mono,
            fontSize: 28,
            color: C.white,
          }}
        >
          <Icon name="mail" size={32} color={C.gray} />
          {input}
        </div>
        {arrow(cols[2] - 36, 30, 12)}
        <div
          style={{
            ...box,
            left: cols[2],
            width: cols[3] - cols[2] - 40,
            background: `${accent}14`,
            border: `2px solid ${accent}`,
            opacity: e(14),
            fontFamily: F.mono,
            fontSize: 28,
            color: accent,
          }}
        >
          {fn}
        </div>
        {arrow(cols[3] - 36, 30, 20)}
        <div
          style={{
            ...box,
            left: cols[3],
            width: digestW,
            background: matched ? `${matchColor}1f` : C.bgDeep,
            border: `2px solid ${matched ? matchColor : C.panel}`,
            boxShadow: matched ? glow(matchColor, m) : "none",
            opacity: e(22),
            fontFamily: F.mono,
            fontSize: 30,
            letterSpacing: 2,
            color: resolved >= digest.length ? C.white : C.gray,
          }}
        >
          {shown}
        </div>
      </div>
    );
  };

  return (
    <div style={{ position: "relative", width, display: "flex", flexDirection: "column", gap: 90, ...style }}>
      {lane(top, 0)}
      {lane(bottom, 1)}
      {matchAt !== undefined ? (
        <div
          style={{
            position: "absolute",
            left: cols[3] + digestW / 2,
            top: 102,
            height: 126,
            translate: "-50% 0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: m,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: 4,
              background: matchColor,
              boxShadow: glow(matchColor, 1),
              scale: `1 ${m}`,
            }}
          />
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 26px",
              borderRadius: 999,
              background: matchColor,
              fontFamily: F.bold,
              fontSize: 30,
              color: C.bgDeep,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            <Icon name="user" size={30} color={C.bgDeep} strokeWidth={2.4} />
            {matchLabel}
          </div>
        </div>
      ) : null}
    </div>
  );
};
