import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { C, F, glow, textGlow } from "../../shared/theme";
import { BrandMark, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { SourceRow } from "../components/SourceRow";
import { Stopwatch } from "../components/Stopwatch";
import { WorkStack } from "../components/WorkStack";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + Math.sin((a * Math.PI) / 180) * r, cy - Math.cos((a * Math.PI) / 180) * r];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1} Z`;
};

const DRAIN_CARDS = [
  "fix flaky test",
  "review PR #412",
  "new endpoint",
  "agent: refactor",
  "side idea",
  "review PR #415",
  "bug you'd skip",
  "docs pass",
  "agent: migrate",
];

/**
 * The thesis as one motion: the clock's saved wedge drains — and every drop
 * of it arcs over the empty "free time" slot and lands on the work pile.
 * The slot was the promise; it stays dashed and at zero the whole time.
 */
export const TimeDrain: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const clockIn = ramp(frame, 0, 12);
  const wedgeIn = ramp(frame, r(1.4), 34);
  const slotIn = ramp(frame, r(2.8), 16);
  const flowAt = r(5.0);
  const every = 14;
  const drained = interpolate(frame, [flowAt - 10, flowAt + every * DRAIN_CARDS.length], [0, 1], clamp);
  const sweep = Math.max(2, 140 * wedgeIn * (1 - drained * 0.9));
  const cx = 470;
  const cy = 600;
  const R = 230;
  const stackLeft = 1330;
  const stackW = 400;
  const base = 880;

  return (
    <AbsoluteFill>
      <Stage>
        <Tag
          color={C.neon}
          size={22}
          style={{ position: "absolute", left: cx - 200, width: 400, textAlign: "center", top: 290, opacity: wedgeIn }}
        >
          time saved by AI
        </Tag>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: clockIn }}>
          <circle cx={cx} cy={cy} r={R} fill={C.bgDeep} stroke={C.gray} strokeOpacity={0.5} strokeWidth={3} />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <line
                key={i}
                x1={cx + Math.sin(a) * (R - 26)}
                y1={cy - Math.cos(a) * (R - 26)}
                x2={cx + Math.sin(a) * (R - 8)}
                y2={cy - Math.cos(a) * (R - 8)}
                stroke={C.white}
                strokeOpacity={0.55}
                strokeWidth={4}
                strokeLinecap="round"
              />
            );
          })}
          <path
            d={arc(cx, cy, R - 34, 0, sweep)}
            fill={C.neon}
            fillOpacity={0.32 * wedgeIn}
            stroke={C.neon}
            strokeWidth={3}
            strokeOpacity={wedgeIn}
            style={{ filter: `drop-shadow(0 0 14px ${C.neon}88)` }}
          />
          <line
            x1={cx}
            y1={cy}
            x2={cx + Math.sin((sweep * Math.PI) / 180) * (R - 60)}
            y2={cy - Math.cos((sweep * Math.PI) / 180) * (R - 60)}
            stroke={C.white}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <line x1={cx} y1={cy} x2={cx} y2={cy - 120} stroke={C.white} strokeWidth={8} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={12} fill={C.white} />

          {/* The promise: a dashed arrow into the free-time slot. */}
          <g opacity={slotIn}>
            <line
              x1={cx + R + 20}
              y1={cy}
              x2={815}
              y2={cy}
              stroke={C.gray}
              strokeWidth={3}
              strokeDasharray="10 10"
            />
            <path d={`M 800 ${cy - 12} L 818 ${cy} L 800 ${cy + 12}`} fill="none" stroke={C.gray} strokeWidth={3} />
          </g>

          {DRAIN_CARDS.map((_, i) => {
            const land = flowAt + i * every;
            const t = interpolate(frame, [land - 14, land], [0, 1], clamp);
            if (t <= 0 || t >= 1) return null;
            const p0 = [cx + 90, cy - 150];
            const p1 = [990, 90];
            const p2 = [stackLeft + stackW / 2, base - i * 66 - 28];
            const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0];
            const y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1];
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={11}
                fill={C.neon}
                style={{ filter: `drop-shadow(0 0 10px ${C.neon})` }}
              />
            );
          })}
        </svg>

        <div
          style={{
            position: "absolute",
            left: 830,
            top: 330,
            width: 300,
            height: 540,
            borderRadius: 20,
            border: `2px dashed ${C.gray}88`,
            opacity: slotIn,
            translate: `0px ${(1 - slotIn) * 20}px`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <div style={{ fontFamily: F.display, fontSize: 110, color: `${C.gray}AA`, lineHeight: 1 }}>0</div>
          <Tag size={22}>minutes</Tag>
        </div>
        <Tag
          size={22}
          style={{ position: "absolute", left: 830, width: 300, textAlign: "center", top: 290, opacity: slotIn }}
        >
          free time
        </Tag>

        <Tag
          color={C.neon}
          size={22}
          style={{
            position: "absolute",
            left: stackLeft,
            width: stackW,
            textAlign: "center",
            top: 240,
            opacity: ramp(frame, flowAt, 14),
          }}
        >
          more work
        </Tag>
        <WorkStack
          cards={DRAIN_CARDS}
          at={flowAt}
          every={every}
          width={stackW}
          style={{ position: "absolute", left: stackLeft, top: base - DRAIN_CARDS.length * 66 }}
        />
      </Stage>
    </AbsoluteFill>
  );
};

const PANES = [
  { title: "agent-1 · tests", lines: ["run test suite", "3 failing → patched"], ask: "approve fix?" },
  { title: "agent-2 · refactor", lines: ["split billing module", "14 files changed"], ask: "review diff?" },
  { title: "agent-3 · migration", lines: ["write schema change", "dry run passed"], ask: "apply to prod?" },
  { title: "agent-4 · bugfix", lines: ["reproduce issue #908", "patch ready"], ask: "merge PR?" },
];

/**
 * Four agents working and every one of them, sooner or later, waiting on the
 * same person. The meter on the right is the feeling; at the turn of the
 * sentence it stops being "felt" and becomes "measured".
 */
export const NotInYourHead: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const count = Math.floor(interpolate(frame, [r(10.6), r(15.8)], [0, 23], clamp));
  const meter = interpolate(frame, [r(10.4), r(14.6)], [0.12, 0.88], clamp);
  const turn = ramp(frame, r(13.3), 12);

  return (
    <AbsoluteFill>
      <Stage>
        {PANES.map((p, i) => {
          const x = 120 + (i % 2) * 520;
          const y = 200 + Math.floor(i / 2) * 340;
          const at = r(9.95) + i * 6;
          const askAt = r(11.2) + i * 22;
          const asked = frame >= askAt;
          const spin = (frame * 9 + i * 80) % 360;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: 490,
                height: 310,
                borderRadius: 16,
                background: C.bgDeep,
                border: `1.5px solid ${asked ? C.danger : C.teal}`,
                boxShadow: asked ? glow(C.danger, 0.5) : "none",
                overflow: "hidden",
                ...rise(frame, at),
              }}
            >
              <div
                style={{
                  height: 46,
                  background: C.panel,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "0 16px",
                }}
              >
                {[C.danger, C.qwen, C.neon].map((c) => (
                  <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c, opacity: 0.7 }} />
                ))}
                <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, marginLeft: 12 }}>{p.title}</div>
              </div>
              <div style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
                {p.lines.map((l, j) => (
                  <div
                    key={j}
                    style={{
                      fontFamily: F.mono,
                      fontSize: 22,
                      color: C.white,
                      opacity: ramp(frame, at + 8 + j * 10, 8),
                    }}
                  >
                    <span style={{ color: C.neon }}>▸ </span>
                    {l}
                  </div>
                ))}
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: C.danger,
                    opacity: ramp(frame, askAt, 6),
                  }}
                >
                  ? {p.ask}
                </div>
              </div>
              <div style={{ position: "absolute", left: 22, bottom: 20, display: "flex", alignItems: "center", gap: 12 }}>
                {asked ? (
                  <Pill color={C.danger} size={18}>
                    needs you
                  </Pill>
                ) : (
                  <>
                    <svg width={26} height={26} viewBox="0 0 26 26" style={{ rotate: `${spin}deg` }}>
                      <circle cx={13} cy={13} r={10} fill="none" stroke={C.teal} strokeWidth={3} />
                      <path d="M 13 3 A 10 10 0 0 1 23 13" fill="none" stroke={C.neon} strokeWidth={3} />
                    </svg>
                    <Tag size={18}>running</Tag>
                  </>
                )}
              </div>
            </div>
          );
        })}

        <div
          style={{
            position: "absolute",
            left: 1260,
            top: 230,
            width: 540,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 60,
            ...rise(frame, r(10.2)),
          }}
        >
          <div style={{ position: "relative" }}>
            <Icon name="bell" size={170} color={C.white} strokeWidth={1.2} />
            <div
              style={{
                position: "absolute",
                right: -20,
                top: -6,
                minWidth: 76,
                height: 76,
                padding: "0 14px",
                borderRadius: 38,
                background: C.danger,
                color: C.white,
                fontFamily: F.display,
                fontSize: 40,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: glow(C.danger, 0.8),
                opacity: count > 0 ? 1 : 0,
              }}
            >
              {count}
            </div>
          </div>
          <div style={{ width: 520 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 52 }}>
              <Tag size={24} color={C.white}>
                busier
              </Tag>
              <div style={{ position: "relative", width: 230, height: 52 }}>
                <Tag size={22} style={{ position: "absolute", right: 0, top: 14, opacity: 1 - turn }}>
                  felt
                </Tag>
                <div style={{ position: "absolute", right: 0, top: 0, opacity: turn }}>
                  <Pill color={C.neon} size={22}>
                    <Icon name="check" size={24} color={C.neon} strokeWidth={2.4} />
                    measured
                  </Pill>
                </div>
              </div>
            </div>
            <div
              style={{
                marginTop: 18,
                height: 34,
                borderRadius: 17,
                background: C.panel,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${meter * 100}%`,
                  borderRadius: 17,
                  background: turn > 0.5 ? C.neon : `linear-gradient(90deg, ${C.teal}, ${C.gray})`,
                  boxShadow: turn > 0.5 ? glow(C.neon, 0.8) : "none",
                }}
              />
            </div>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const panelTitle: React.CSSProperties = {
  fontFamily: F.bold,
  fontSize: 44,
  color: C.white,
  marginTop: 14,
};

/** One bar row inside the first signal panel. */
const SignalBar: React.FC<{ label: string; value: string; share: number; color: string; at: number }> = ({
  label,
  value,
  share,
  color,
  at,
}) => {
  const frame = useCurrentFrame();
  const g = ramp(frame, at, 24);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, opacity: ramp(frame, at - 4, 8) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <Tag size={22} color={C.white}>
          {label}
        </Tag>
        <div style={{ fontFamily: F.display, fontSize: 64, color, textShadow: textGlow(color, 0.6) }}>{value}</div>
      </div>
      <div style={{ height: 30, borderRadius: 8, background: `${C.panel}`, overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: `${share * 100}%`,
            borderRadius: 8,
            background: color,
            scale: `${g} 1`,
            transformOrigin: "left center",
            boxShadow: glow(color, 0.5),
          }}
        />
      </div>
    </div>
  );
};

/**
 * The three numbers the cold open runs on, each with the picture of its
 * claim inside its own panel: code against finished work, the hour-of-day
 * spill, and the tool count where the curve breaks.
 */
export const ThreeSignals: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const a1 = r(16.4);
  const a2 = r(23.22);
  const a3 = r(28.14);
  const collapse = ramp(frame, r(30.6), 14);
  const rise4 = ramp(frame, a3 + 30, 22);
  const h4 = 0.86 * rise4 * (1 - collapse) + 0.2 * collapse;
  const workHours = (h: number) => h >= 9 && h < 18;

  return (
    <AbsoluteFill>
      <Stage>
        <Panel delay={a1} accent={C.teal} padding={44} width={540} height={620} style={{ position: "absolute", left: 120, top: 230 }}>
          <Tag size={20}>700+ companies</Tag>
          <div style={panelTitle}>AI agents</div>
          <div style={{ height: 70 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 54 }}>
            <SignalBar label="code" value="+30%" share={1} color={C.neon} at={a1 + 20} />
            <SignalBar label="finished work" value="+12%" share={0.4} color={C.white} at={r(19.4)} />
          </div>
        </Panel>

        <Panel delay={a2} accent={C.teal} padding={44} width={540} height={620} style={{ position: "absolute", left: 690, top: 230 }}>
          <Tag size={20}>500+ engineers</Tag>
          <div style={panelTitle}>commits after hours</div>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 120,
              color: C.danger,
              textShadow: textGlow(C.danger, 0.7),
              marginTop: 18,
              opacity: ramp(frame, a2 + 18, 12),
            }}
          >
            +19.6%
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 150, marginTop: 20 }}>
            {Array.from({ length: 24 }).map((_, h) => {
              const inside = workHours(h);
              const n = inside ? 4 + ((h * 7) % 3) : 1 + ((h * 5) % 3);
              const at = inside ? a2 + 6 + h : a2 + 40 + ((h * 11) % 24);
              return (
                <div
                  key={h}
                  style={{
                    width: 15,
                    display: "flex",
                    flexDirection: "column-reverse",
                    gap: 4,
                    background: inside ? `${C.teal}22` : "transparent",
                    borderRadius: 4,
                    height: "100%",
                  }}
                >
                  {Array.from({ length: n }).map((__, k) => (
                    <div
                      key={k}
                      style={{
                        width: 15,
                        height: 15,
                        borderRadius: 8,
                        background: inside ? C.neon : C.danger,
                        opacity: ramp(frame, at + k * 3, 6) * (inside ? 0.75 : 1),
                      }}
                    />
                  ))}
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}>
            <Tag size={16}>00:00</Tag>
            <Tag size={16} color={C.teal}>
              9 – 18
            </Tag>
            <Tag size={16}>24:00</Tag>
          </div>
        </Panel>

        <Panel delay={a3} accent={C.teal} padding={44} width={540} height={620} style={{ position: "absolute", left: 1260, top: 230 }}>
          <Tag size={20}>1,488 workers</Tag>
          <div style={panelTitle}>AI tools at once</div>
          <Tag size={18} style={{ marginTop: 26 }}>
            self-reported productivity
          </Tag>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 26, height: 270, marginTop: 16, borderBottom: `2px solid ${C.gray}55` }}>
            {[0.42, 0.58, 0.74, h4].map((v, i) => {
              const g = i < 3 ? ramp(frame, a3 + 8 + i * 7, 18) : 1;
              const bad = i === 3 && collapse > 0.3;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: `${v * g * 100}%`,
                    borderRadius: "8px 8px 0 0",
                    background: bad ? C.danger : i === 3 ? C.white : C.neon,
                    boxShadow: glow(bad ? C.danger : C.neon, 0.5),
                    opacity: i === 3 ? Math.min(1, rise4 * 2) : 1,
                  }}
                />
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 26, marginTop: 12 }}>
            {["1", "2", "3", "4+"].map((l, i) => (
              <div
                key={l}
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: i === 3 && collapse > 0.3 ? C.danger : C.gray,
                }}
              >
                {l}
              </div>
            ))}
          </div>
        </Panel>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * Six sources that share nothing — an ethnography, a survey, a 300-million
 * event dataset, a team-analytics vendor, a trial, one person's calendar —
 * filling six numbered slots, then wiring into one verdict.
 */
export const SixSources: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Stage>
        <Tag
          size={22}
          color={C.neon}
          style={{ position: "absolute", left: 0, right: 0, top: 110, textAlign: "center", opacity: ramp(frame, r(33.2), 12) }}
        >
          6 sources · 6 methods
        </Tag>
        <SourceRow
          slotsAt={r(33.3)}
          ats={[r(35.78), r(39.2), r(42.5), r(45.94), r(49.78), r(52.3)]}
          convergeAt={r(57.3)}
          verdict={
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                padding: "22px 48px",
                borderRadius: 999,
                background: C.bgDeep,
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, 1.1),
              }}
            >
              <Tag size={22}>same answer</Tag>
              <div style={{ width: 2, height: 40, background: `${C.gray}55` }} />
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
                time saved <span style={{ color: C.neon }}>→ more work</span>
              </div>
            </div>
          }
        />
      </Stage>
    </AbsoluteFill>
  );
};

const LEFT_HALF = "polygon(0% 0%, 54% 0%, 47% 18%, 57% 37%, 46% 58%, 55% 79%, 49% 100%, 0% 100%)";
const RIGHT_HALF = "polygon(54% 0%, 100% 0%, 100% 100%, 49% 100%, 55% 79%, 46% 58%, 57% 37%, 47% 18%)";

/** The METR card's face — drawn twice, once per half of the crack. */
const MetrFace: React.FC<{ runAt: number }> = ({ runAt }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: 24,
        background: `linear-gradient(180deg, ${C.panel}, ${C.bgDeep})`,
        border: `2px solid ${C.teal}`,
        padding: "44px 50px",
        display: "flex",
        flexDirection: "column",
        gap: 22,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <BrandMark name="metr" size={110} />
        <div>
          <div style={{ fontFamily: F.display, fontSize: 64, color: C.white, lineHeight: 1 }}>METR</div>
          <Tag size={20} color={C.neon} style={{ marginTop: 10 }}>
            randomized trial
          </Tag>
        </div>
      </div>
      <div style={{ height: 10 }} />
      {[0.62, 0.38, 0.84, 0.5].map((w, i) => {
        const g = ramp(frame, runAt + 6 + i * 16, 22);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, opacity: ramp(frame, runAt + i * 16, 8) }}>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, width: 110 }}>task {String(i + 1).padStart(2, "0")}</div>
            <div style={{ flex: 1, height: 18, borderRadius: 9, background: C.bgDeep }}>
              <div
                style={{
                  height: "100%",
                  width: `${w * 100}%`,
                  borderRadius: 9,
                  background: C.neon,
                  scale: `${g} 1`,
                  transformOrigin: "left center",
                }}
              />
            </div>
            <Icon name="clock" size={28} color={C.neon} />
          </div>
        );
      })}
    </div>
  );
};

/**
 * The warning up front: the one lab that tried to clock the saving, its
 * stopwatch running over tasks — then the card cracks and the readout goes to
 * dashes. The question mark is the promise of act 7, with no explanation yet.
 */
export const BrokenExperiment: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const runAt = r(64.4);
  const crackAt = r(67.7);
  const crack = ramp(frame, crackAt, 10);
  const q = ramp(frame, r(70.0), 14);
  const W = 640;
  const H = 520;

  return (
    <AbsoluteFill>
      <Stage>
        <div
          style={{
            position: "absolute",
            left: 230,
            top: 150,
            display: "flex",
            alignItems: "center",
            gap: 16,
            ...rise(frame, r(62.2)),
          }}
        >
          <Icon name="alert" size={44} color={C.danger} strokeWidth={2} />
          <Tag size={24} color={C.danger}>
            warning
          </Tag>
        </div>
        <div style={{ position: "absolute", left: 230, top: 250, width: W, height: H, ...rise(frame, r(62.3), 24) }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              clipPath: LEFT_HALF,
              translate: `${-18 * crack}px ${6 * crack}px`,
              rotate: `${-1.6 * crack}deg`,
            }}
          >
            <MetrFace runAt={runAt} />
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              clipPath: RIGHT_HALF,
              translate: `${18 * crack}px ${-4 * crack}px`,
              rotate: `${1.4 * crack}deg`,
            }}
          >
            <MetrFace runAt={runAt} />
          </div>
          <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: crack, overflow: "visible" }}>
            <polyline
              points={[
                [0.54, 0],
                [0.47, 0.18],
                [0.57, 0.37],
                [0.46, 0.58],
                [0.55, 0.79],
                [0.49, 1],
              ]
                .map(([x, y]) => `${x * W},${y * H}`)
                .join(" ")}
              fill="none"
              stroke={C.danger}
              strokeWidth={4}
              style={{ filter: `drop-shadow(0 0 10px ${C.danger})` }}
            />
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.display,
              fontSize: 260,
              color: C.neon,
              textShadow: textGlow(C.neon, 1.4),
              opacity: q,
              translate: `0px ${(1 - q) * 24}px`,
            }}
          >
            ?
          </div>
        </div>
        <Stopwatch size={330} runAt={runAt} breakAt={crackAt} delay={r(64.22)} style={{ position: "absolute", left: 1230, top: 230 }} />
      </Stage>
    </AbsoluteFill>
  );
};
