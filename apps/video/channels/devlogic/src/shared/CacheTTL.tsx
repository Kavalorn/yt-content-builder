import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Band = { from: number; to: number; warm: boolean };

/** Every request refreshes the cache for `ttl`; a turn is a hit when it lands
 * before the latest expiry. */
const simulate = (turns: number[], warms: number[], ttl: number, span: number) => {
  const events = [...turns.map((t) => ({ t, turn: true })), ...warms.map((t) => ({ t, turn: false }))].sort((a, b) => a.t - b.t);
  const bands: Band[] = [];
  const hits = new Map<number, boolean>();
  let expiry = -Infinity;
  events.forEach((e, i) => {
    if (e.turn) hits.set(e.t, e.t <= expiry);
    expiry = Math.max(expiry, e.t + ttl);
    const next = i < events.length - 1 ? events[i + 1].t : span;
    const end = Math.min(e.t + ttl, next);
    bands.push({ from: e.t, to: end, warm: true });
    if (end < next) bands.push({ from: end, to: next, warm: false });
  });
  return { bands, hits };
};

/**
 * A cache with an expiry, drawn over time: requests on top, the cache's state
 * underneath — warm for `ttl` after every request, cold once it lapses — and
 * which requests therefore hit it and which pay full price.
 *
 * `PrefixCache` shows *what* in a prompt can be reused; `ResendLadder` shows
 * what reuse saves across a session. Neither has a clock, and a prompt cache
 * is lost to the clock, not to edits: leave the session idle past the TTL and
 * the next turn is billed as if nothing had ever been cached. `warms` are
 * keep-alive requests that refresh the TTL without being turns; they switch on
 * at `warmAt`, and the turn that used to miss flips to a hit in place.
 *
 * Everything is revealed left to right by a playhead (`drawAt`,
 * `drawDuration`), so time on screen moves the way time in the story does.
 */
export const CacheTTL: React.FC<{
  span: number;
  ttl: number;
  turns: number[];
  warms?: number[];
  warmAt?: number;
  drawAt?: number;
  drawDuration?: number;
  ticks?: string[];
  ttlLabel?: string;
  firstLabel?: string;
  hitLabel?: string;
  missLabel?: string;
  warmLabel?: string;
  coldLabel?: string;
  width?: number;
  accent?: string;
  missColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  span,
  ttl,
  turns,
  warms = [],
  warmAt,
  drawAt = 10,
  drawDuration = 120,
  ticks = [],
  ttlLabel = "TTL",
  firstLabel = "writes cache",
  hitLabel = "cached",
  missLabel = "full price",
  warmLabel = "warm",
  coldLabel = "cold",
  width = 1600,
  accent = C.neon,
  missColor = C.qwen,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const p = interpolate(frame, [drawAt, drawAt + drawDuration], [0, 1], clamp);
  const warmT = warmAt === undefined ? 0 : interpolate(frame, [warmAt, warmAt + 14], [0, 1], { ...clamp, easing: EASE });
  const x = (t: number) => (t / span) * width;

  const cold = simulate(turns, [], ttl, span);
  const hot = simulate(turns, warms, ttl, span);
  const first = Math.min(...turns);

  const TOP = 0;
  const LANE_Y = 150;
  const LANE_H = 76;

  const renderBands = (bands: Band[], opacity: number) =>
    bands.map((b, i) => (
      <div
        key={i}
        style={{
          position: "absolute",
          left: x(b.from),
          width: Math.max(0, x(b.to) - x(b.from)),
          top: LANE_Y,
          height: LANE_H,
          opacity,
          background: b.warm ? `linear-gradient(90deg, ${accent}88, ${C.teal}33)` : "transparent",
          border: b.warm ? "none" : `1px dashed ${C.gray}66`,
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.mono,
          fontSize: 22,
          color: `${C.gray}cc`,
        }}
      >
        {b.warm ? null : coldLabel}
      </div>
    ));

  const ttlBand = cold.bands.find((b) => b.warm && b.to - b.from >= ttl - 1e-6);

  return (
    <div style={{ position: "relative", width, height: 360, opacity: enter, ...style }}>
      <div style={{ position: "absolute", inset: 0, clipPath: `inset(-60px ${(1 - p) * 100}% -20px -20px)` }}>
        {/* lane frame */}
        <div style={{ position: "absolute", left: 0, right: 0, top: LANE_Y, height: LANE_H, borderRadius: 8, background: `${C.bgDeep}aa`, border: `1px solid ${C.panel}` }} />
        {renderBands(cold.bands, 1 - warmT)}
        {renderBands(hot.bands, warmT)}

        {/* TTL bracket on the first full warm band */}
        {ttlBand ? (
          <div style={{ position: "absolute", left: x(ttlBand.from), width: x(ttlBand.to) - x(ttlBand.from), top: LANE_Y + LANE_H + 8, opacity: 1 - warmT * 0.6 }}>
            <div style={{ height: 10, borderLeft: `2px solid ${accent}`, borderRight: `2px solid ${accent}`, borderBottom: `2px solid ${accent}` }} />
            <div style={{ textAlign: "center", fontFamily: F.mono, fontSize: 20, color: accent, marginTop: 6 }}>{ttlLabel}</div>
          </div>
        ) : null}

        {/* keep-alive pings */}
        {warms.map((w) => (
          <div
            key={`w${w}`}
            style={{
              position: "absolute",
              left: x(w) - 50,
              width: 100,
              top: LANE_Y - 50,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
              opacity: warmT,
              translate: `0px ${(1 - warmT) * -12}px`,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 18, color: C.teal }}>{warmLabel}</span>
            <div style={{ width: 3, height: 26, background: C.teal, boxShadow: glow(C.teal, 0.6) }} />
          </div>
        ))}

        {/* requests */}
        {turns.map((t) => {
          const isFirst = t === first;
          const hitCold = cold.hits.get(t) ?? false;
          const hitHot = hot.hits.get(t) ?? false;
          const hitness = isFirst ? 0 : (hitCold ? 1 : 0) * (1 - warmT) + (hitHot ? 1 : 0) * warmT;
          const tint = isFirst ? C.gray : hitness > 0.5 ? accent : missColor;
          const label = isFirst ? firstLabel : hitness > 0.5 ? hitLabel : missLabel;
          return (
            <div
              key={t}
              style={{
                position: "absolute",
                left: x(t) - 90,
                width: 180,
                top: TOP,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span style={{ fontFamily: F.mono, fontSize: 19, color: tint, whiteSpace: "nowrap" }}>{label}</span>
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: "50%",
                  background: `${tint}26`,
                  border: `2px solid ${tint}`,
                  boxShadow: !isFirst && hitness <= 0.5 ? glow(missColor, 0.8) : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name={isFirst ? "chat" : hitness > 0.5 ? "bolt" : "dollar"} size={28} color={tint} />
              </div>
              <div style={{ width: 2, height: LANE_Y - 96, background: `${tint}66` }} />
            </div>
          );
        })}
      </div>

      {/* axis */}
      <div style={{ position: "absolute", left: 0, right: 0, top: LANE_Y + LANE_H + 70, height: 2, background: `${C.gray}44` }} />
      {ticks.map((tk, i) => (
        <div
          key={tk}
          style={{
            position: "absolute",
            left: (i / Math.max(1, ticks.length - 1)) * width - 60,
            width: 120,
            top: LANE_Y + LANE_H + 82,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 20,
            color: C.gray,
          }}
        >
          {tk}
        </div>
      ))}

      {/* playhead */}
      <div
        style={{
          position: "absolute",
          left: p * width - 1,
          top: -10,
          width: 2,
          height: LANE_Y + LANE_H + 80,
          background: C.white,
          opacity: p > 0 && p < 1 ? 0.8 : 0,
          boxShadow: glow(C.white, 0.4),
        }}
      />
    </div>
  );
};
