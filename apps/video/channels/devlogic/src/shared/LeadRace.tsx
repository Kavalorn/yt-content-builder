import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow, textGlow } from "./theme";

export type RaceRival = {
  label?: string;
  /** Position on the track (0…1) when the run starts, and when it ends. */
  from: number;
  to: number;
  /** Frame the lane draws in. */
  at?: number;
};

export type RaceLeader = {
  label: React.ReactNode;
  sub?: string;
  /** Brand mark drawn inside the leader's pill, before the label. */
  mark?: React.ReactNode;
  /** Position on the track (0…1). The leader does not move during the run. */
  at: number;
};

/**
 * A lead measured as distance, not as a number: one leader far out on a track,
 * a pack behind it, and the band between the leader and the front of the pack.
 *
 * `LineChart` would need a value per month, and the point of a lead story is
 * usually that nobody published one ("a several-month lead", "a significant
 * chunk of it"). `DeltaScale` places contenders by gaps a source *did*
 * publish. This draws the shape alone: the pack advances over `runOver`
 * frames while the leader holds still, so the band visibly shrinks, and the
 * part already eaten is left on the track hatched (`spentLabel`) instead of
 * disappearing — what was lost stays countable.
 *
 * `held` cages the leader behind a gate (a model finished but not released),
 * `openAt` lifts the gate. `periods` names the clock the run is measured on
 * (Feb → Jun) and lights the current one as the pack moves.
 */
export const LeadRace: React.FC<{
  leader: RaceLeader;
  rivals: RaceRival[];
  periods?: string[];
  runAt?: number;
  runOver?: number;
  held?: boolean;
  heldAt?: number;
  heldLabel?: string;
  openAt?: number;
  openLabel?: string;
  gapLabel?: string;
  gapAt?: number;
  spentLabel?: string;
  spentAt?: number;
  width?: number;
  laneHeight?: number;
  accent?: string;
  spentColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  leader,
  rivals,
  periods,
  runAt = 60,
  runOver = 90,
  held = false,
  heldAt = 0,
  heldLabel = "held",
  openAt,
  openLabel,
  gapLabel = "lead",
  gapAt = 30,
  spentLabel,
  spentAt,
  width = 1560,
  laneHeight = 66,
  accent = C.neon,
  spentColor = C.qwen,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ramp = (at: number, dur: number) =>
    interpolate(frame, [at, at + Math.max(1, dur)], [0, 1], { ...clamp, easing: EASE });

  const p = interpolate(frame, [runAt, runAt + Math.max(1, runOver)], [0, 1], {
    ...clamp,
    easing: EASE_IO,
  });

  const periodsH = periods ? 78 : 0;
  const gapH = 96;
  const leaderH = 128;
  const top = periodsH + gapH;
  const height = top + leaderH + rivals.length * laneHeight;

  const enter = ramp(delay, 16);
  const leaderDraw = ramp(delay, 26);
  const lx = leader.at * width * leaderDraw;
  const leaderY = top + leaderH / 2;

  const rivalXs = rivals.map((r, i) => {
    const draw = ramp(r.at ?? delay + 6 + i * 4, 24);
    return (r.from + (r.to - r.from) * p) * width * draw;
  });
  const front = Math.max(0, ...rivalXs);
  const frontStart = Math.max(0, ...rivals.map((r) => r.from)) * width;

  const gapIn = ramp(gapAt, 16);
  const spentIn = spentAt === undefined ? 0 : ramp(spentAt, 16);
  const gateIn = held ? ramp(heldAt, 14) : 0;
  const gateOut = openAt === undefined ? 0 : ramp(openAt, 20);
  const gate = gateIn * (1 - gateOut);
  const lit = periods ? Math.round(p * (periods.length - 1)) : 0;

  const bandY = periodsH + gapH / 2 + 6;
  const bandH = 34;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      {periods ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          {periods.map((label, i) => {
            const on = i === lit;
            const past = i < lit;
            return (
              <div
                key={label}
                style={{
                  fontFamily: F.mono,
                  fontSize: 24,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                  padding: "10px 22px",
                  borderRadius: 12,
                  color: on ? C.bg : past ? C.gray : `${C.gray}77`,
                  background: on ? accent : "transparent",
                  border: `1.5px solid ${on ? accent : `${C.gray}33`}`,
                  boxShadow: on ? glow(accent, 0.6) : "none",
                }}
              >
                {label}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* the band between the front of the pack and the leader */}
      <div
        style={{
          position: "absolute",
          left: front,
          top: bandY - bandH / 2,
          width: Math.max(0, lx - front),
          height: bandH,
          borderRadius: 8,
          background: `linear-gradient(90deg, ${accent}22, ${accent}66)`,
          border: `1.5px solid ${accent}`,
          boxShadow: glow(accent, 0.5),
          opacity: gapIn,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: front,
          width: Math.max(0, lx - front),
          top: bandY - bandH / 2 - 40,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: accent,
          textShadow: textGlow(accent, 0.6),
          opacity: gapIn,
          whiteSpace: "nowrap",
        }}
      >
        {gapLabel}
      </div>

      {/* the part of the band the pack has already eaten */}
      {spentLabel !== undefined ? (
        <>
          <div
            style={{
              position: "absolute",
              left: frontStart,
              top: bandY - bandH / 2,
              width: Math.max(0, front - frontStart),
              height: bandH,
              borderRadius: 8,
              border: `1.5px dashed ${spentColor}`,
              background: `repeating-linear-gradient(135deg, ${spentColor}55 0 6px, transparent 6px 14px)`,
              opacity: spentIn,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: frontStart,
              width: Math.max(0, front - frontStart),
              top: bandY + bandH / 2 + 10,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: spentColor,
              opacity: spentIn,
              whiteSpace: "nowrap",
            }}
          >
            {spentLabel}
          </div>
        </>
      ) : null}

      {/* leader lane */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: leaderY - 1,
          width,
          height: 2,
          background: `${C.gray}22`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: leaderY - 3,
          width: lx,
          height: 6,
          borderRadius: 3,
          background: `linear-gradient(90deg, ${accent}11, ${accent})`,
          boxShadow: glow(accent, 0.6),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: lx - 18,
          top: leaderY - 18,
          width: 36,
          height: 36,
          borderRadius: "50%",
          background: accent,
          boxShadow: glow(accent, 1.4 + gateOut),
        }}
      />
      <div
        style={{
          position: "absolute",
          right: width - lx + 46,
          top: leaderY - 40,
          height: 80,
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "0 26px",
          borderRadius: 18,
          background: "rgba(26, 30, 35, 0.9)",
          border: `1.5px solid ${accent}66`,
          opacity: leaderDraw,
          whiteSpace: "nowrap",
        }}
      >
        {leader.mark}
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{leader.label}</span>
          {leader.sub ? (
            <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
              {leader.sub}
            </span>
          ) : null}
        </div>
      </div>

      {/* the gate: bars around the leader's head */}
      {held ? (
        <div
          style={{
            position: "absolute",
            left: lx - 50,
            top: leaderY - 52,
            width: 100,
            height: 104,
            opacity: gate,
            translate: `0px ${(1 - gateIn) * -30 + gateOut * -70}px`,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 10,
              border: `3px solid ${C.white}`,
              display: "flex",
              justifyContent: "space-evenly",
            }}
          >
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ width: 3, height: "100%", background: C.white }} />
            ))}
          </div>
          <div
            style={{
              position: "absolute",
              left: "100%",
              marginLeft: 18,
              top: "50%",
              translate: "0px -50%",
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 14px",
              borderRadius: 10,
              background: C.white,
              color: C.bg,
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 2,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="lock" size={22} color={C.bg} />
            {heldLabel}
          </div>
        </div>
      ) : null}
      {openLabel && openAt !== undefined ? (
        <div
          style={{
            position: "absolute",
            left: lx + 40,
            top: leaderY - 24,
            padding: "8px 18px",
            borderRadius: 12,
            border: `1.5px solid ${accent}`,
            color: accent,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            opacity: gateOut,
            translate: `${(1 - gateOut) * -16}px 0px`,
            whiteSpace: "nowrap",
          }}
        >
          {openLabel}
        </div>
      ) : null}

      {/* the pack */}
      {rivals.map((r, i) => {
        const y = top + leaderH + i * laneHeight + laneHeight / 2;
        const x = rivalXs[i];
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: 0, top: y - 1, width, height: 2, background: `${C.gray}18` }} />
            <div
              style={{
                position: "absolute",
                left: 0,
                top: y - 2,
                width: x,
                height: 4,
                borderRadius: 2,
                background: `linear-gradient(90deg, ${C.gray}11, ${C.gray}99)`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: x - 11,
                top: y - 11,
                width: 22,
                height: 22,
                borderRadius: "50%",
                background: C.gray,
                opacity: x > 1 ? 1 : 0,
              }}
            />
            {r.label ? (
              <div
                style={{
                  position: "absolute",
                  right: width - x + 26,
                  top: y - 15,
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 2,
                  color: C.gray,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                  opacity: x > 1 ? 1 : 0,
                }}
              >
                {r.label}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
