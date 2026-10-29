import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, F, glow } from "../../shared/theme";
import { ramp, Tag } from "./kit";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};

const CARD_W = 80;
const CARD_H = 54;
const PITCH_X = 92;
const PITCH_Y = 66;

/**
 * METR's design, drawn: every task drops onto a coin and is sent to the
 * "AI allowed" or the "AI disallowed" pile. Positions are a pure function of
 * the frame, so `t0` far in the past renders the piles already sorted. From
 * `hollowAt` the disallowed pile empties one task at a time — the follow-up
 * study losing the very tasks it needed.
 */
export const CoinSplit: React.FC<{
  t0: number;
  every?: number;
  count?: number;
  pileXs?: [number, number];
  coinX?: number;
  showCoin?: boolean;
  floor?: number;
  cols?: number;
  hollowAt?: number;
  hollowEvery?: number;
  delay?: number;
}> = ({
  t0,
  every = 12,
  count = 16,
  pileXs = [380, 1170],
  coinX = 960,
  showCoin = true,
  floor = 900,
  cols = 4,
  hollowAt,
  hollowEvery = 10,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const sides = Array.from({ length: count }, (_, k) => (rnd(k) < 0.5 ? 0 : 1));
  const slots = sides.map((s, k) => sides.slice(0, k).filter((x) => x === s).length);
  const rightTotal = sides.filter((s) => s === 1).length;
  const pileW = cols * PITCH_X - 12;
  const coinY = 380;
  const enter = ramp(frame, delay, 14);

  // Coin flip: scaleX folds while any task is sitting on it.
  let flip = 1;
  for (let k = 0; k < count; k++) {
    const s = t0 + k * every + 10;
    if (frame >= s && frame < s + 8) flip = Math.abs(Math.cos(((frame - s) / 8) * Math.PI * 2));
  }

  return (
    <>
      {[
        { label: "AI allowed", color: C.neon },
        { label: "AI disallowed", color: C.gray },
      ].map((p, i) => (
        <div key={p.label} style={{ position: "absolute", left: pileXs[i], top: floor - PITCH_Y * 4 - 70, width: pileW, opacity: enter }}>
          <Tag size={22} color={p.color} style={{ textAlign: "center" }}>
            {p.label}
          </Tag>
          <div style={{ marginTop: 14, height: 3, borderRadius: 2, background: p.color, opacity: 0.6 }} />
        </div>
      ))}
      {showCoin ? (
        <div
          style={{
            position: "absolute",
            left: coinX - 70,
            top: coinY - 70,
            width: 140,
            height: 140,
            borderRadius: 70,
            background: `radial-gradient(circle at 35% 30%, ${C.white}, ${C.gray})`,
            boxShadow: glow(C.white, 0.6),
            scale: `${Math.max(0.08, flip)} 1`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.display,
            fontSize: 40,
            color: C.bg,
            opacity: enter,
          }}
        >
          50/50
        </div>
      ) : null}
      {sides.map((side, k) => {
        const s = t0 + k * every;
        if (frame < s) return null;
        const j = slots[k];
        const tx = pileXs[side] + (j % cols) * PITCH_X;
        const ty = floor - CARD_H - Math.floor(j / cols) * PITCH_Y;
        const drop = interpolate(frame, [s, s + 10], [0, 1], clamp);
        const go = ramp(frame, s + 18, 14);
        const x0 = coinX - CARD_W / 2;
        const y0 = interpolate(drop, [0, 1], [150, coinY - 110]);
        let x = interpolate(go, [0, 1], [x0, tx]);
        let y = interpolate(go, [0, 1], [y0, ty]);
        let o = Math.min(1, drop * 2);
        if (side === 1 && hollowAt !== undefined) {
          const order = rightTotal - 1 - j;
          const leave = ramp(frame, hollowAt + order * hollowEvery, 16);
          x += leave * 260;
          y += leave * 30;
          o *= 1 - leave;
        }
        if (o <= 0) return null;
        const c = side === 0 ? C.neon : C.gray;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: CARD_W,
              height: CARD_H,
              borderRadius: 10,
              background: C.panel,
              border: `1.5px solid ${go > 0.9 ? c : C.white}`,
              boxShadow: go > 0.9 && side === 0 ? glow(C.neon, 0.4) : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.mono,
              fontSize: 18,
              color: go > 0.9 ? c : C.white,
              opacity: o,
            }}
          >
            #{k + 1}
          </div>
        );
      })}
    </>
  );
};
