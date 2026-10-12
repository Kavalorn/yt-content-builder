import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { IdeaWall } from "../../shared/IdeaWall";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StageRail } from "../../shared/StageRail";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FEATURES, FeatureLog, WALL_KEEP } from "../components/FeatureLog";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const VIOLET = C.minimax;

/* ── Hook ───────────────────────────────────────────────────────── */

const FIELD_COLS = 64;
const FIELD_ROWS = 26;
const FIELD_STEP = 24;
const FIELD_CELL = 15;

/** Every lit cell is one running session; the field fills from the centre out
 * and keeps flickering, so the crowd reads as live rather than as a chart. */
const SessionField: React.FC<{ litOver: number }> = ({ litOver }) => {
  const frame = useCurrentFrame();
  const w = FIELD_COLS * FIELD_STEP;
  const h = FIELD_ROWS * FIELD_STEP;
  const cells: React.ReactNode[] = [];
  for (let r = 0; r < FIELD_ROWS; r++) {
    for (let c = 0; c < FIELD_COLS; c++) {
      const i = r * FIELD_COLS + c;
      const dx = (c - FIELD_COLS / 2) / (FIELD_COLS / 2);
      const dy = (r - FIELD_ROWS / 2) / (FIELD_ROWS / 2);
      const d = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 1.25);
      const at = d * litOver * 0.75 + random(`sf-${i}`) * litOver * 0.35;
      const on = interpolate(frame, [at, at + 6], [0, 1], clamp);
      const flash = interpolate(frame, [at, at + 4, at + 18], [0, 1, 0], clamp);
      const flick = 0.55 + 0.45 * Math.sin(frame * 0.12 + random(`sfp-${i}`) * 6.28);
      const teal = random(`sft-${i}`) > 0.72;
      cells.push(
        <rect
          key={i}
          x={c * FIELD_STEP}
          y={r * FIELD_STEP}
          width={FIELD_CELL}
          height={FIELD_CELL}
          rx={3}
          fill={on > 0 ? (teal ? C.teal : C.neon) : C.panel}
          opacity={on > 0 ? 0.18 + on * (0.32 * flick + flash * 0.5) : 0.35}
        />,
      );
    }
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {cells}
    </svg>
  );
};

/** One line of the release notes, as a redacted bar: what the line says is
 * not on screen, only which kind of line it is. */
const NoteLine: React.FC<{ w: number; tag: string; at: number; i: number }> = ({ w, tag, at, i }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at + i * 3, at + i * 3 + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, height: 62, opacity: e * 0.75 }}>
      <span style={{ fontFamily: F.mono, fontSize: 26, color: C.teal }}>+</span>
      <div style={{ width: w, height: 14, borderRadius: 7, background: `${C.gray}44` }} />
      <span
        style={{
          marginLeft: "auto",
          fontFamily: F.mono,
          fontSize: 18,
          color: C.teal,
          border: `1px solid ${C.teal}88`,
          padding: "3px 10px",
          borderRadius: 6,
        }}
      >
        {tag}
      </span>
    </div>
  );
};

export const Hook: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const vAt = r(5.2);
  const notesAt = r(6.6);
  const lineAt = r(7.6);
  const strikeAt = r(8.8);
  const admitAt = r(9.86);

  const ver = interpolate(frame, [vAt, vAt + 12], [0, 1], { ...clamp, easing: EASE });
  const underline = interpolate(frame, [vAt + 6, vAt + 24], [0, 1], { ...clamp, easing: EASE });
  const lineLit = interpolate(frame, [lineAt, lineAt + 10], [0, 1], clamp);
  const strike = interpolate(frame, [strikeAt, strikeAt + 10], [0, 1], { ...clamp, easing: EASE });
  const admit = interpolate(frame, [admitAt, admitAt + 10], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(4.64) + 10}>
        <SessionField litOver={100} />
        <div
          style={{
            position: "absolute",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
            padding: "40px 80px",
            borderRadius: 28,
            background: `radial-gradient(closest-side, ${C.bgDeep}f5, ${C.bgDeep}cc 70%, ${C.bgDeep}00)`,
          }}
        >
          <Reveal delay={8} y={18}>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 190,
                lineHeight: 1,
                color: C.white,
                textShadow: textGlow(C.neon, 1.1),
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <CountUp to={100000} delay={8} duration={80} suffix="+" group />
            </div>
          </Reveal>
          <Reveal delay={20} y={14}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.mono, fontSize: 34, color: C.neon, letterSpacing: 4 }}>
              <Icon name="users" size={38} color={C.neon} />
              PEOPLE · EVERY WEEK
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(4.64)} to={r(11.0) + 2} style={{ flexDirection: "row", gap: 90, padding: "0 140px" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", width: 640 }}>
          <div style={{ fontFamily: F.mono, fontSize: 40, color: C.gray, opacity: ver, letterSpacing: 3 }}>❯ pi --version</div>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 300,
              lineHeight: 0.95,
              color: C.neon,
              textShadow: textGlow(C.neon, 1.4),
              opacity: ver,
              translate: `0px ${(1 - ver) * 40}px`,
            }}
          >
            1.0
          </div>
          <div
            style={{
              width: 520,
              height: 6,
              borderRadius: 3,
              background: C.neon,
              boxShadow: glow(C.neon, 1),
              transform: `scaleX(${underline})`,
              transformOrigin: "left",
              marginTop: 18,
            }}
          />
        </div>

        <Reveal delay={notesAt} y={30}>
          <div
            style={{
              width: 900,
              padding: "26px 36px 30px",
              borderRadius: 22,
              border: `1px solid ${C.teal}55`,
              background: `linear-gradient(170deg, ${C.panel}ee, ${C.bg}f5)`,
              boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
            }}
          >
            <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginBottom: 14, letterSpacing: 2 }}>
              <span style={{ color: C.neon }}>## </span>RELEASE NOTES
            </div>
            <NoteLine w={430} tag="feature" at={notesAt} i={0} />
            <NoteLine w={360} tag="feature" at={notesAt} i={1} />
            {/* the line that is not a feature */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                height: 92,
                margin: "6px -18px",
                padding: "0 18px",
                borderRadius: 14,
                border: `1px solid ${lineLit > 0.5 ? C.neon : `${C.gray}33`}`,
                background: `${C.neon}${lineLit > 0.5 ? "12" : "00"}`,
                boxShadow: lineLit > 0.5 ? glow(C.neon, 0.6) : "none",
                opacity: interpolate(frame, [notesAt + 6, notesAt + 16], [0, 1], clamp),
              }}
            >
              <span style={{ fontFamily: F.mono, fontSize: 26, color: lineLit > 0.5 ? C.neon : C.teal }}>›</span>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ width: 470, height: 14, borderRadius: 7, background: lineLit > 0.5 ? `${C.white}cc` : `${C.gray}44` }} />
                <div style={{ width: 300, height: 14, borderRadius: 7, background: lineLit > 0.5 ? `${C.white}88` : `${C.gray}33` }} />
              </div>
              <div style={{ marginLeft: "auto", position: "relative", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                <span style={{ position: "relative", fontFamily: F.mono, fontSize: 20, color: C.gray, opacity: 1 - admit * 0.5 }}>
                  feature
                  <span
                    style={{
                      position: "absolute",
                      left: -4,
                      right: -4,
                      top: "52%",
                      height: 3,
                      background: C.danger,
                      transform: `scaleX(${strike})`,
                      transformOrigin: "left",
                    }}
                  />
                </span>
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 30,
                    color: C.bg,
                    background: C.neon,
                    padding: "4px 16px",
                    borderRadius: 8,
                    opacity: admit,
                    translate: `0px ${(1 - admit) * 10}px`,
                    boxShadow: glow(C.neon, 0.8),
                  }}
                >
                  admission
                </span>
              </div>
            </div>
            <NoteLine w={400} tag="feature" at={notesAt} i={3} />
            <NoteLine w={330} tag="feature" at={notesAt} i={4} />
          </div>
        </Reveal>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── The wall ───────────────────────────────────────────────────── */

export const TheWall: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 70, width: "100%", display: "flex", justifyContent: "center" }}>
        <Kicker delay={4}>months of experiments</Kicker>
      </div>
      <IdeaWall
        keep={WALL_KEEP}
        throwAt={r(11.3)}
        throwOver={r(13.4) - r(11.3)}
        keepAt={r(13.66)}
        fallAt={r(15.1)}
        fallOver={50}
        keepLabel="stuck"
        pileLabel="fell off the wall"
        width={1640}
        height={830}
        style={{ marginTop: 60 }}
      />
    </AbsoluteFill>
  );
};

/* ── Meet Pi ────────────────────────────────────────────────────── */

export const MeetPi: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const name = interpolate(frame, [r(19.3), r(19.3) + 14], [0, 1], { ...clamp, easing: EASE });
  const caret = Math.floor(frame / 15) % 2 === 0 ? 1 : 0.15;
  const line = interpolate(frame, [r(23.4), r(23.4) + 22], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 40, opacity: name, translate: `0px ${(1 - name) * 30}px` }}>
        <span style={{ fontFamily: F.mono, fontSize: 150, color: C.neon, textShadow: textGlow(C.neon, 1) }}>❯</span>
        <span style={{ fontFamily: F.display, fontSize: 330, lineHeight: 1, color: C.white, textShadow: textGlow(C.neon, 0.6) }}>
          Pi
        </span>
        <span
          style={{
            width: 34,
            height: 200,
            background: C.neon,
            opacity: caret,
            boxShadow: glow(C.neon, 1),
            alignSelf: "center",
          }}
        />
      </div>

      <Reveal delay={r(20.9)} y={18}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 10 }}>
          <span style={{ fontFamily: F.mono, fontSize: 34, color: C.gray, letterSpacing: 3 }}>BUILT BY</span>
          <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>Earendil</span>
        </div>
      </Reveal>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, marginTop: 70 }}>
        <div
          style={{
            width: 900,
            height: 3,
            background: `linear-gradient(90deg, transparent, ${C.neon}, transparent)`,
            transform: `scaleX(${line})`,
            boxShadow: glow(C.neon, 0.6),
          }}
        />
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 48,
            letterSpacing: 26,
            color: C.neon,
            opacity: line,
            textShadow: textGlow(C.neon, 0.6),
            paddingLeft: 26,
          }}
        >
          MINIMAL
        </span>
      </div>
    </AbsoluteFill>
  );
};

/* ── It waits ───────────────────────────────────────────────────── */

const BOLT_ONS = ["+ plugin", "+ new mode", "+ sidebar", "+ integration", "+ agent swarm", "+ dashboard", "+ memory", "+ marketplace", "+ voice", "+ workflow"];

/** Most tools: one more piece bolted on every week, until the stack leans. */
const BoltStack: React.FC<{ at: number; every: number }> = ({ at, every }) => {
  const frame = useCurrentFrame();
  const shown = Math.max(0, Math.min(BOLT_ONS.length, Math.floor((frame - at) / every) + 1));
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 640 }}>
      <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, letterSpacing: 3, marginBottom: 22 }}>
        WEEK {String(Math.max(1, shown)).padStart(2, "0")}
      </div>
      <div style={{ height: 560, display: "flex", flexDirection: "column-reverse", alignItems: "center", gap: 6 }}>
        <div
          style={{
            width: 380,
            height: 74,
            borderRadius: 12,
            background: C.panel,
            border: `1px solid ${C.gray}55`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: 30,
            color: C.gray,
          }}
        >
          core
        </div>
        {BOLT_ONS.map((b, i) => {
          const t = at + i * every;
          const e = interpolate(frame, [t, t + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
          const w = 220 + random(`bolt-${i}`) * 260;
          const off = (random(`boltx-${i}`) - 0.5) * 110;
          return (
            <div
              key={b}
              style={{
                width: w,
                height: 40,
                marginLeft: off,
                borderRadius: 8,
                background: `${C.qwen}${i % 2 ? "26" : "3a"}`,
                border: `1px solid ${C.qwen}88`,
                fontFamily: F.mono,
                fontSize: 20,
                color: C.qwen,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: e,
                translate: `0px ${(1 - e) * -60}px`,
              }}
            >
              {b}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Pi: the core stays the size it is; ideas wait outside it. */
const WaitingRoom: React.FC<{ at: number; waitAt: number }> = ({ at, waitAt }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 640 }}>
      <div style={{ fontFamily: F.mono, fontSize: 28, color: C.neon, letterSpacing: 3, marginBottom: 22, opacity: interpolate(frame, [at, at + 10], [0, 1], clamp) }}>
        PI
      </div>
      <div style={{ height: 560, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 40 }}>
        <div style={{ display: "flex", gap: 18 }}>
          {[0, 1, 2].map((i) => {
            const t = waitAt + i * 5;
            const e = interpolate(frame, [t, t + 10], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={i}
                style={{
                  width: 170,
                  height: 110,
                  borderRadius: 12,
                  border: `2px dashed ${C.gray}77`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                  opacity: e,
                  translate: `0px ${(1 - e) * 20}px`,
                }}
              >
                <Icon name="clock" size={40} color={C.gray} />
                <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>idea</span>
              </div>
            );
          })}
        </div>
        <div
          style={{
            width: 380,
            height: 74,
            borderRadius: 12,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.6),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: 30,
            color: C.white,
            opacity: interpolate(frame, [at, at + 12], [0, 1], clamp),
          }}
        >
          core
        </div>
      </div>
    </div>
  );
};

export const ItWaits: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(29.76) + 6} style={{ flexDirection: "row", gap: 120 }}>
        <BoltStack at={r(25.0)} every={9} />
        <div style={{ width: 2, height: 620, background: `linear-gradient(${C.teal}00, ${C.teal}, ${C.teal}00)` }} />
        <WaitingRoom at={r(27.76)} waitAt={r(28.92)} />
      </Phase>

      <Phase from={r(29.76)} to={r(37.68) + 2} style={{ flexDirection: "column", gap: 70 }}>
        <Kicker delay={r(29.76) + 4}>the way in</Kicker>
        <FlowChain
          nodes={[
            { label: "New idea", sub: "seen elsewhere" },
            { label: "In the wild", sub: "proves itself" },
            { label: "Worth the complexity?", sub: "the scale", accent: C.qwen },
            { label: "Pi core", sub: "only then" },
          ]}
          delays={[r(29.9), r(31.2), r(34.4), r(35.6)]}
          nodeWidth={340}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/* ── The filter ─────────────────────────────────────────────────── */

const ScrollingLog: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const y = -Math.max(0, frame - at) * 2.6;
  return (
    <div style={{ height: 600, overflow: "hidden", position: "relative" }}>
      <div style={{ translate: `0px ${y}px` }}>
        {Array.from({ length: 70 }).map((_, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, height: 44 }}>
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.qwen }}>+</span>
            <div style={{ width: 160 + random(`log-${i}`) * 380, height: 11, borderRadius: 6, background: `${C.gray}44` }} />
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${C.bg} 0%, transparent 18%, transparent 82%, ${C.bg} 100%)` }} />
    </div>
  );
};

const GATE_Y = 150;

const FilteredLog: React.FC<{ gateAt: number; passAt: number }> = ({ gateAt, passAt }) => {
  const frame = useCurrentFrame();
  const gate = interpolate(frame, [gateAt, gateAt + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ height: 600, position: "relative" }}>
      {/* blocked ideas, resting on the gate */}
      {Array.from({ length: 14 }).map((_, i) => {
        const t = gateAt + 6 + random(`blk-${i}`) * 70;
        const fall = interpolate(frame, [t, t + 14], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
        const hit = interpolate(frame, [t + 14, t + 18, t + 34], [0, 1, 0], clamp);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 10 + (i % 7) * 96 + random(`blkx-${i}`) * 20,
              top: GATE_Y - 34 - Math.floor(i / 7) * 32,
              width: 80,
              height: 26,
              borderRadius: 6,
              background: `${C.gray}33`,
              border: `1px solid ${hit > 0.3 ? C.qwen : `${C.gray}55`}`,
              opacity: fall * 0.9,
              translate: `0px ${(1 - fall) * -120}px`,
            }}
          />
        );
      })}
      {/* the gate */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: GATE_Y,
          height: 4,
          borderRadius: 2,
          background: `repeating-linear-gradient(90deg, ${C.neon} 0 26px, transparent 26px 40px)`,
          boxShadow: glow(C.neon, 0.8),
          transform: `scaleX(${gate})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 0,
          top: GATE_Y + 14,
          fontFamily: F.mono,
          fontSize: 20,
          color: C.neon,
          opacity: gate,
          letterSpacing: 1,
        }}
      >
        worth its complexity?
      </div>
      {/* the seven that passed */}
      {FEATURES.map((f, i) => {
        const t = passAt + i * 7;
        const e = interpolate(frame, [t, t + 12], [0, 1], { ...clamp, easing: EASE });
        return (
          <div
            key={f.label}
            style={{
              position: "absolute",
              left: 0,
              top: GATE_Y + 60 + i * 54,
              display: "flex",
              alignItems: "center",
              gap: 14,
              opacity: e,
              translate: `0px ${(1 - e) * -50}px`,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon }}>+</span>
            <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>{f.label}</span>
          </div>
        );
      })}
    </div>
  );
};

export const TheFilter: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const countAt = r(46.0);
  return (
    <AbsoluteFill style={{ flexDirection: "row", gap: 110, justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={4} y={24}>
        <div style={{ width: 680 }}>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 3, marginBottom: 26 }}>A TYPICAL CHANGELOG</div>
          <ScrollingLog at={10} />
        </div>
      </Reveal>
      <div style={{ width: 2, height: 680, background: `linear-gradient(${C.teal}00, ${C.teal}, ${C.teal}00)` }} />
      <Reveal delay={14} y={24}>
        <div style={{ width: 700, position: "relative" }}>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.neon, letterSpacing: 3, marginBottom: 26 }}>PI 1.0</div>
          <FilteredLog gateAt={r(42.36)} passAt={r(43.6)} />
          <div
            style={{
              position: "absolute",
              right: 0,
              bottom: 40,
              display: "flex",
              alignItems: "baseline",
              gap: 14,
              opacity: interpolate(frame, [countAt, countAt + 10], [0, 1], clamp),
            }}
          >
            <span style={{ fontFamily: F.display, fontSize: 150, color: C.neon, textShadow: textGlow(C.neon, 1) }}>
              <CountUp to={7} delay={countAt} duration={20} />
            </span>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>made it</span>
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/* ── The list ───────────────────────────────────────────────────── */

/** What people wanted that Pi's shape does not hold, and where it went. */
const Misfit: React.FC<{ at: number; refuseAt: number; homeAt: number }> = ({ at, refuseAt, homeAt }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const refuse = interpolate(frame, [refuseAt, refuseAt + 10], [0, 1], clamp);
  const drop = interpolate(frame, [homeAt, homeAt + 18], [0, 1], { ...clamp, easing: EASE });
  const box = interpolate(frame, [homeAt - 8, homeAt + 6], [0, 1], { ...clamp, easing: EASE });
  const tone = drop > 0.5 ? VIOLET : C.qwen;
  return (
    <div style={{ position: "relative", width: 560, height: 760 }}>
      {/* its own home */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 330,
          borderRadius: 22,
          border: `2px solid ${VIOLET}`,
          background: `${VIOLET}12`,
          boxShadow: glow(VIOLET, 0.7),
          opacity: box,
          translate: `0px ${(1 - box) * 30}px`,
        }}
      >
        <div style={{ position: "absolute", left: 26, bottom: 20, fontFamily: F.mono, fontSize: 24, color: VIOLET, letterSpacing: 2 }}>
          SEPARATE PRODUCT
        </div>
      </div>
      {/* the card that did not fit */}
      <div
        style={{
          position: "absolute",
          left: 30,
          top: 40,
          width: 500,
          height: 210,
          borderRadius: 18,
          border: `2px dashed ${tone}`,
          background: `${tone}14`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 32px",
          gap: 18,
          opacity: e,
          translate: `0px ${(1 - e) * -30 + drop * 400}px`,
        }}
      >
        <div style={{ display: "flex", gap: 18 }}>
          {(["globe", "clock", "users"] as const).map((n) => (
            <Icon key={n} name={n} size={46} color={tone} />
          ))}
        </div>
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>What people wanted</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 30,
          top: 270,
          display: "flex",
          alignItems: "center",
          gap: 12,
          fontFamily: F.mono,
          fontSize: 24,
          color: C.qwen,
          opacity: e * (1 - drop),
        }}
      >
        <Icon name="cross" size={28} color={C.qwen} />
        {refuse > 0.5 ? "not forced in" : "doesn't fit"}
      </div>
    </div>
  );
};

export const TheList: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(65.46) + 10} style={{ flexDirection: "row", gap: 70 }}>
        <FeatureLog
          shownAt={2}
          litAt={[r(48.6), undefined, r(52.5), r(54.6), r(56.9)]}
          mcpAt={r(48.7)}
          dimAt={r(59.54)}
          width={1080}
          rowHeight={88}
        />
        <Misfit at={r(59.6)} refuseAt={r(62.34)} homeAt={r(63.78)} />
      </Phase>

      <Phase from={r(65.46)} to={r(69.23) + 2} style={{ flexDirection: "column", gap: 80 }}>
        <Kicker delay={r(65.46) + 4}>what's new · and why it made the cut</Kicker>
        <StageRail
          stages={[
            { label: "What Pi was" },
            { label: "Codemode & tools" },
            { label: "Cache & live prompts" },
            { label: "The one left out", accent: VIOLET },
          ]}
          delay={r(65.46) + 8}
          stagger={6}
          active={0}
          activeAt={r(67.6)}
          width={1600}
          size={30}
        />
      </Phase>
    </AbsoluteFill>
  );
};
