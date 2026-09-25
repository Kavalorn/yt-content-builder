import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { RankClimb } from "../../shared/RankClimb";
import { Reveal } from "../../shared/Reveal";
import { Scorecard } from "../../shared/Scorecard";
import { StageRail } from "../../shared/StageRail";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ModelCard } from "../components/ModelCard";
import { ASTRA, COLUMNS, HEAD_TO_HEAD, MIMO } from "../components/models";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The drop. The date types itself in, then the name lands like a release
 * notification — and the two incumbents it is about to pass are already in
 * frame, dim, so the next scene's overtake has somebody to overtake.
 */
export const Drop: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const date = "SEP 22 · 2026";
  const typed = Math.floor(interpolate(frame, [r(1.0), r(2.4)], [0, date.length], clamp));
  const cursor = frame % 30 < 16 ? 1 : 0;
  const land = interpolate(frame, [r(4.6), r(5.1)], [0, 1], { ...clamp, easing: EASE });
  const wipe = interpolate(frame, [r(5.4), r(6.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 150,
          fontFamily: F.mono,
          fontSize: 46,
          letterSpacing: 10,
          color: C.neon,
          textShadow: textGlow(C.neon, 0.7),
        }}
      >
        {date.slice(0, typed)}
        <span style={{ opacity: typed < date.length || frame < r(4.6) ? cursor : 0 }}>▍</span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 34,
          opacity: land,
          translate: `0 ${(1 - land) * -90}px`,
        }}
      >
        <div style={{ display: "flex", gap: 16 }}>
          <Chip delay={r(4.8)} accent={C.gray} size={26}>
            XIAOMI
          </Chip>
          <Chip delay={r(5.0)} solid size={26}>
            OPEN WEIGHTS
          </Chip>
        </div>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 190,
            lineHeight: 1,
            letterSpacing: -4,
            color: C.white,
            textShadow: textGlow(C.neon, 1.4),
            whiteSpace: "nowrap",
          }}
        >
          MiMo-V2.6-Pro
        </div>
        <div
          style={{
            width: 1100,
            height: 4,
            background: `linear-gradient(90deg, transparent, ${C.neon}, transparent)`,
            boxShadow: `0 0 22px ${C.neon}`,
            transformOrigin: "center",
            scale: `${wipe} 1`,
          }}
        />
      </div>

      <Reveal
        delay={r(7.6)}
        style={{
          position: "absolute",
          bottom: 170,
          display: "flex",
          alignItems: "center",
          gap: 20,
        }}
      >
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 4,
            color: C.gray,
            textTransform: "uppercase",
            marginRight: 10,
          }}
        >
          Open-weight leaders
        </span>
        <Chip delay={r(7.8)} accent={C.gray} size={28}>
          Kimi K3
        </Chip>
        <Chip delay={r(8.1)} accent={C.gray} size={28}>
          Qwen 3.8 Max
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The overtake: two incumbents hold the top of the open-weight board, the
 * newcomer enters under them with its score, and jumps past both. */
export const IndexCrown: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <RankClimb
        title="Open weights · Artificial Analysis Intelligence Index"
        entries={[
          { label: "Kimi K3", sub: "open weights" },
          { label: "Qwen 3.8 Max", sub: "open weights" },
          { label: MIMO.label, sub: "Xiaomi · new", value: "46.32", accent: MIMO.accent },
        ]}
        mover={2}
        to={0}
        delay={r(10.3)}
        stagger={14}
        valueAt={r(13.2)}
        moveAt={r(16.7)}
        badge="#1 open weights"
        width={1380}
        rowHeight={140}
      />
    </AbsoluteFill>
  );
};

/** Six charts, each with two bars. The industry's expectation fills them in
 * one colour; the scene ends on the question mark the video exists to answer. */
const ExpectedCharts: React.FC<{ at: number; askAt: number }> = ({ at, askAt }) => {
  const frame = useCurrentFrame();
  const ask = interpolate(frame, [askAt, askAt + 12], [0, 1], clamp);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 34 }}>
      <span
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 4,
          color: ASTRA.accent,
          marginRight: 16,
          opacity: interpolate(frame, [at, at + 12], [0, 1], clamp),
        }}
      >
        EXPECTED
      </span>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const g = interpolate(frame, [at + i * 3, at + i * 3 + 14], [0, 1], { ...clamp, easing: EASE });
        const hi = [0.92, 0.88, 0.95, 0.9, 0.86, 0.93][i];
        const lo = [0.6, 0.55, 0.64, 0.5, 0.58, 0.62][i];
        return (
          <div
            key={i}
            style={{
              position: "relative",
              width: 110,
              height: 110,
              borderRadius: 12,
              border: `1px solid ${C.panel}`,
              background: `${C.panel}66`,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              gap: 12,
              padding: "0 0 12px",
              opacity: g,
            }}
          >
            {[
              { h: lo, c: MIMO.accent },
              { h: hi, c: ASTRA.accent },
            ].map((b) => (
              <div
                key={b.c}
                style={{
                  width: 26,
                  height: 80 * b.h,
                  borderRadius: 4,
                  background: b.c,
                  opacity: b.c === MIMO.accent ? 0.45 : 1,
                  transformOrigin: "bottom",
                  scale: `1 ${g}`,
                }}
              />
            ))}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 64,
                color: C.white,
                background: `${C.bgDeep}cc`,
                borderRadius: 12,
                opacity: ask,
              }}
            >
              ?
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const FaceOff: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const vs = interpolate(frame, [r(29.0), r(29.5)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 80 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <ModelCard model={MIMO} delay={r(27.7)} width={700} kicker="#1 open weights" />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 84,
            color: C.white,
            opacity: vs,
            textShadow: textGlow(C.white, 0.6),
          }}
        >
          VS
        </div>
        <ModelCard model={ASTRA} delay={r(32.4)} width={700} kicker="closed frontier" />
      </div>
      <ExpectedCharts at={r(34.2)} askAt={r(36.2)} />
    </AbsoluteFill>
  );
};

/** The scorecard read line by line: a cursor walks the rows, then the wins
 * light on "crushes" and the losses on "left behind". */
export const LineByLine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const scanFrom = r(40.4);
  const step = 17;
  const scanning = frame >= scanFrom && frame < scanFrom + step * HEAD_TO_HEAD.length;
  const focus = scanning ? Math.floor((frame - scanFrom) / step) : null;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 110, left: 210 }}>
        <Kicker delay={r(37.9)}>The published scorecard</Kicker>
      </div>
      <Scorecard
        columns={COLUMNS}
        rows={HEAD_TO_HEAD.map((row, i) => ({
          ...row,
          at: r(38.3) + i * 4,
          verdictAt:
            row.verdict === "win" ? r(46.7) + i * 2 : r(49.5) + i * 2,
        }))}
        focus={focus}
        width={1500}
        rowHeight={60}
        size={28}
        style={{ marginTop: 60 }}
      />
    </AbsoluteFill>
  );
};

const RAIL_AT = [64.2, 64.9, 66.1, 66.8, 69.1];

/** The five rounds on one rail, each lit as the voice names it. */
export const Roadmap: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const lit = RAIL_AT.filter((t) => frame >= r(t)).length - 1;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 90 }}>
      <Reveal delay={r(52.5)} style={{ display: "flex", alignItems: "baseline", gap: 34 }}>
        <span style={{ fontFamily: F.bold, fontSize: 72, color: MIMO.accent, textShadow: textGlow(MIMO.accent, 0.8) }}>
          {MIMO.label}
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>vs</span>
        <span style={{ fontFamily: F.bold, fontSize: 72, color: ASTRA.accent, textShadow: textGlow(ASTRA.accent, 0.8) }}>
          {ASTRA.label}
        </span>
      </Reveal>

      <StageRail
        stages={[
          { label: "Coding", sub: "3 tests" },
          { label: "General agents", sub: "4 tests" },
          { label: "Terminal", sub: "4 tests" },
          { label: "Visual & cyber", sub: "3 tests" },
          { label: "Pricing", sub: "per 1M tokens" },
        ]}
        delay={r(54.0)}
        stagger={6}
        active={lit >= 0 ? lit : null}
        done={Array.from({ length: Math.max(0, lit) }, (_, i) => i)}
        width={1600}
        size={30}
      />

      <div style={{ display: "flex", gap: 22, minHeight: 60 }}>
        <Chip delay={r(59.4)} solid size={28}>
          WIN
        </Chip>
        <Chip delay={r(61.0)} accent={C.danger} size={28}>
          LOSS
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** Two documents. The recap is struck out; the scorecard replaces it, its
 * results still hidden. */
export const RealScorecard: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(71.0), r(71.5)], [0, 1], { ...clamp, easing: EASE });
  const swap = interpolate(frame, [r(72.3), r(72.8)], [0, 1], { ...clamp, easing: EASE });

  const doc: React.CSSProperties = {
    width: 620,
    height: 560,
    borderRadius: 22,
    padding: "48px 50px",
    display: "flex",
    flexDirection: "column",
    gap: 24,
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <Reveal delay={r(70.4)} y={30}>
          <div
            style={{
              ...doc,
              position: "relative",
              background: `${C.panel}aa`,
              border: `1px solid ${C.gray}44`,
              opacity: 1 - strike * 0.55,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 5, color: C.gray }}>PRESS RELEASE</span>
            <div style={{ height: 22, width: "88%", borderRadius: 6, background: `${C.white}55` }} />
            <div style={{ height: 22, width: "70%", borderRadius: 6, background: `${C.white}55` }} />
            {[0.95, 0.9, 0.97, 0.8, 0.92, 0.6].map((w, i) => (
              <div key={i} style={{ height: 12, width: `${w * 100}%`, borderRadius: 4, background: `${C.gray}33` }} />
            ))}
            <div
              style={{
                position: "absolute",
                left: -30,
                right: -30,
                top: "50%",
                height: 8,
                borderRadius: 4,
                background: C.danger,
                boxShadow: glow(C.danger, 0.8),
                rotate: "-14deg",
                transformOrigin: "left center",
                scale: `${strike} 1`,
              }}
            />
          </div>
        </Reveal>

        <div
          style={{
            ...doc,
            background: `linear-gradient(160deg, ${C.neon}1c, ${C.bgDeep}f2 60%)`,
            border: `2px solid ${C.neon}`,
            boxShadow: glow(C.neon, 1),
            opacity: swap,
            translate: `0 ${(1 - swap) * 40}px`,
          }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 5, color: C.neon }}>SCORECARD</span>
          {["Coding", "Agents", "Terminal", "Visual & cyber", "Pricing"].map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "14px 20px",
                borderRadius: 10,
                background: `${C.panel}88`,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{label}</span>
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.neon,
                  width: 54,
                  textAlign: "center",
                  borderRadius: 999,
                  border: `1px dashed ${C.neon}`,
                }}
              >
                ?
              </span>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
