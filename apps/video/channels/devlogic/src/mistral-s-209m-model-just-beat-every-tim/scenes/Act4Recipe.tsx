import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { VisibilityLanes } from "../../shared/VisibilityLanes";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { MaskedWindow } from "../components/MaskedWindow";
import { makeSeries, sparkPath } from "../components/series";
import { Spark } from "../components/Spark";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const mono: React.CSSProperties = {
  fontFamily: F.mono,
  fontSize: 22,
  letterSpacing: 2,
  color: C.gray,
  textTransform: "uppercase",
  whiteSpace: "nowrap",
};

// ── ThreeIdeas ──────────────────────────────────────────────────

/** The three ideas as numbered stages; the first one lights. */
export const ThreeIdeas: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <Kicker delay={r(216.4)}>the recipe</Kicker>
        <StageRail
          width={1500}
          delay={r(216.8)}
          stagger={8}
          active={0}
          activeAt={r(219.3)}
          stages={[
            { label: "Synthetic data", sub: "long context" },
            { label: "Input roles", sub: "covariate-aware attention" },
            { label: "Full history", sub: "forecast tokens" },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── SyntheticWorld ──────────────────────────────────────────────

const N = 80;
const pulse = (i: number, c: number) => 0.34 * Math.exp(-(((i - c) / 2.4) ** 2));
const SIG_A = Array.from({ length: N }, (_, i) => 0.32 + 0.1 * Math.sin(i / 5) + pulse(i, 22) + pulse(i, 56));
const SIG_B = SIG_A.map((_, i) => {
  const a = SIG_A[Math.max(0, i - 5)];
  return 0.3 + 0.08 * Math.sin(i / 8 + 1) + 2.4 * Math.max(0, a - 0.45) ** 2;
});
const SIG_C = SIG_B.map((_, i) => {
  const b = SIG_B[Math.max(0, i - 6)];
  return Math.max(0.12, 0.66 + 0.05 * Math.sin(i / 4) - 1.1 * (b - 0.32));
});
const COUPLED = [
  { label: "A", values: SIG_A, color: C.neon },
  { label: "B", values: SIG_B, color: C.teal },
  { label: "C", values: SIG_C, color: C.white },
];
const CH_W = 640;
const CH_H = 104;
const CH_GAP = 24;
/** Where the drive passes from one channel to the next: [index, channel]. */
const LINKS: [number, number, number, number][] = [
  [22, 0, 27, 1],
  [27, 1, 33, 2],
];

const PRIMS = [
  { name: "trend", values: Array.from({ length: 30 }, (_, i) => 0.15 + i * 0.024), t: 225.3 },
  { name: "season", values: Array.from({ length: 30 }, (_, i) => 0.5 + 0.35 * Math.sin(i / 2.2)), t: 225.8 },
  { name: "noise", values: makeSeries({ n: 30, seed: 77, trend: 0, season: 0.02, noise: 0.5, lo: 0.1, hi: 0.9 }), t: 226.5 },
];

/** Generator one makes the parts; generator two wires them so that one signal drives the next. */
export const SyntheticWorld: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const conv = interpolate(frame, [r(227.6), r(228.3)], [0, 1], { ...clamp, easing: EASE });
  const links = interpolate(frame, [r(230.0), r(230.7)], [0, 1], { ...clamp, easing: EASE });
  const drive = frame >= r(231.8) ? ((frame - r(231.8)) % 40) / 40 : -1;
  const x = (i: number) => (i / (N - 1)) * CH_W;
  const y = (ch: number, v: number) => ch * (CH_H + CH_GAP) + (1 - v) * CH_H;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 44 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark name="mistralai" size={46} delay={r(222.1)} />
          <Kicker delay={r(222.3)}>idea 1 · synthetic training data</Kicker>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
          {/* the parts */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Reveal delay={r(223.0)} y={8}>
              <span style={{ ...mono, fontSize: 20 }}>generator 1</span>
            </Reveal>
            {PRIMS.map((p) => (
              <Panel key={p.name} delay={r(p.t)} width={400} padding={20} accent={C.teal}>
                <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                  <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white, width: 110 }}>{p.name}</span>
                  <Spark values={p.values} width={230} height={64} color={C.neon} at={r(p.t) + 4} over={16} strokeWidth={2.5} />
                </div>
              </Panel>
            ))}
          </div>

          {/* into the second generator */}
          {/* Same height as the column of parts, so the curves leave from each card's middle. */}
          <svg width={150} height={396} style={{ overflow: "visible" }}>
            {[100, 222, 344].map((sy) => (
              <path
                key={sy}
                d={`M 0 ${sy} C 70 ${sy}, 70 198, 140 198`}
                fill="none"
                stroke={C.teal}
                strokeWidth={2.5}
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - conv}
              />
            ))}
          </svg>
          <Reveal delay={r(227.7)} y={10}>
            <div
              style={{
                width: 150,
                padding: "22px 0",
                borderRadius: 18,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}16`,
                boxShadow: glow(C.neon, 0.5),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 10,
              }}
            >
              <Icon name="branch" size={48} color={C.neon} />
              <span style={{ ...mono, fontSize: 18, color: C.white }}>generator 2</span>
            </div>
          </Reveal>
          <svg width={70} height={20} style={{ overflow: "visible" }}>
            <path d="M 6 10 L 60 10" stroke={C.neon} strokeWidth={3} opacity={conv} />
            <path d="M 50 2 L 62 10 L 50 18" fill="none" stroke={C.neon} strokeWidth={3} opacity={conv} />
          </svg>

          {/* the woven result */}
          <Panel delay={r(228.4)} padding={30} accent={C.neon}>
            <div style={{ ...mono, fontSize: 20, marginBottom: 18 }}>nonlinear dependencies</div>
            <div style={{ position: "relative", width: CH_W + 60, height: 3 * CH_H + 2 * CH_GAP }}>
              {COUPLED.map((c, k) => (
                <div
                  key={c.label}
                  style={{
                    position: "absolute",
                    left: 0,
                    top: k * (CH_H + CH_GAP),
                    width: 40,
                    height: CH_H,
                    display: "flex",
                    alignItems: "center",
                    fontFamily: F.bold,
                    fontSize: 30,
                    color: c.color,
                  }}
                >
                  {c.label}
                </div>
              ))}
              <svg
                width={CH_W}
                height={3 * CH_H + 2 * CH_GAP}
                style={{ position: "absolute", left: 60, top: 0, overflow: "visible" }}
              >
                {COUPLED.map((c, k) => (
                  <g key={c.label} transform={`translate(0 ${k * (CH_H + CH_GAP)})`}>
                    <rect x={0} y={0} width={CH_W} height={CH_H} rx={10} fill={C.bgDeep} opacity={0.6} />
                    <path
                      d={sparkPath(c.values, CH_W, CH_H)}
                      fill="none"
                      stroke={c.color}
                      strokeWidth={3}
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={
                        1 -
                        interpolate(frame, [r(228.7) + k * 6, r(228.7) + k * 6 + 26], [0, 1], { ...clamp, easing: EASE })
                      }
                    />
                  </g>
                ))}
                {LINKS.map(([i1, c1, i2, c2], k) => {
                  const x1 = x(i1);
                  const y1 = y(c1, COUPLED[c1].values[i1]);
                  const x2 = x(i2);
                  const y2 = y(c2, COUPLED[c2].values[i2]);
                  const lit = drive >= 0 && Math.abs(drive - (k + 0.5) / 2) < 0.25;
                  return (
                    <g key={k} opacity={links}>
                      <circle cx={x1} cy={y1} r={9} fill="none" stroke={C.qwen} strokeWidth={2.5} />
                      <circle cx={x2} cy={y2} r={9} fill="none" stroke={C.qwen} strokeWidth={2.5} />
                      <path
                        d={`M ${x1 + 6} ${y1 + 8} L ${x2 - 4} ${y2 - 10}`}
                        stroke={C.qwen}
                        strokeWidth={lit ? 4 : 2.5}
                        strokeDasharray="7 6"
                        style={lit ? { filter: `drop-shadow(0 0 8px ${C.qwen})` } : undefined}
                      />
                      <path
                        d={`M ${x2 - 4} ${y2 - 10} l -9 -3 M ${x2 - 4} ${y2 - 10} l -1 -9`}
                        stroke={C.qwen}
                        strokeWidth={2.5}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          </Panel>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── LongContext ─────────────────────────────────────────────────

const WIN_W = 1120;
const LONG = makeSeries({ n: 240, seed: 5, trend: 0.15, season: 0.22, period: 10, noise: 0.12 });

const WindowBar: React.FC<{ width: number; at: number; accent: string; children?: React.ReactNode }> = ({
  width,
  at,
  accent,
  children,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "relative",
        width,
        height: 120,
        borderRadius: 14,
        border: `2px solid ${accent}`,
        background: `${accent}12`,
        boxShadow: glow(accent, 0.4),
        overflow: "hidden",
        opacity: p,
        marginLeft: "auto",
      }}
    >
      {/* right-anchored, so widening the window reveals older history on the left */}
      <svg width={WIN_W} height={120} style={{ position: "absolute", right: 0, top: 0 }}>
        <path d={sparkPath(LONG, WIN_W, 100)} transform="translate(0 10)" fill="none" stroke={accent} strokeWidth={2} opacity={0.8} />
      </svg>
      {children}
    </div>
  );
};

/** Pre-training's look-back window, then the same window four times wider for post-training. */
export const LongContext: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const widen = interpolate(frame, [r(243.0), r(244.2)], [0, 1], { ...clamp, easing: EASE });
  const row2W = WIN_W / 4 + (WIN_W - WIN_W / 4) * widen;
  const label: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 6, width: 330 };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 46, width: 1500 }}>
        <Kicker delay={r(234.7)}>two training stages</Kicker>

        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <Reveal delay={r(234.9)} y={10} style={label}>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Pre-train</span>
            <span style={{ ...mono, fontSize: 20 }}>synthetic only</span>
          </Reveal>
          <div style={{ position: "relative", width: WIN_W }}>
            {/* Both windows end at "now"; the history they hold runs back to the left. */}
            <Reveal delay={r(235.2)} y={8} style={{ position: "absolute", right: -36, top: -58 }}>
              <span
                style={{
                  ...mono,
                  fontSize: 20,
                  padding: "6px 16px",
                  borderRadius: 999,
                  border: `1px solid ${C.gray}66`,
                  background: C.bgDeep,
                }}
              >
                now
              </span>
            </Reveal>
            <WindowBar width={WIN_W / 4} at={r(236.4)} accent={C.teal} />
            <Reveal delay={r(238.0)} y={8} style={{ position: "absolute", right: WIN_W / 4 + 24, top: 38 }}>
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>
                <CountUp to={8192} delay={r(238.0)} duration={24} group />
              </span>
              <span style={{ ...mono, fontSize: 20, marginLeft: 12 }}>steps</span>
            </Reveal>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <Reveal delay={r(240.4)} y={10} style={label}>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Post-train</span>
            <span style={{ ...mono, fontSize: 20 }}>real + synthetic</span>
          </Reveal>
          <div style={{ position: "relative", width: WIN_W }}>
            <WindowBar width={row2W} at={r(240.8)} accent={C.neon} />
            <Reveal delay={r(243.5)} y={8} style={{ position: "absolute", left: 20, top: -64 }}>
              <span
                style={{
                  padding: "6px 18px",
                  borderRadius: 10,
                  background: C.bgDeep,
                  border: `1.5px solid ${C.neon}`,
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.neon,
                }}
              >
                ×4
              </span>
            </Reveal>
          </div>
        </div>

        {/* "now" sits at the right edge of both windows */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingLeft: 370 }}>
          <Reveal delay={r(244.6)} y={14}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <span style={{ fontFamily: F.bold, fontSize: 96, color: C.neon, textShadow: textGlow(C.neon, 0.9) }}>
                <CountUp from={8192} to={32768} delay={r(244.7)} duration={30} group />
              </span>
              <span style={{ ...mono, fontSize: 24 }}>time steps of history</span>
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── InputRoles ──────────────────────────────────────────────────

/** Three roles on one window: what each may see, and which way information may flow. */
export const InputRoles: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        <Kicker delay={r(247.9)}>idea 2 · input roles</Kicker>
        <VisibilityLanes
          width={1640}
          laneHeight={124}
          labelWidth={480}
          delay={r(250.2)}
          lanes={[
            {
              label: "Target",
              sub: "the series you forecast",
              icon: "target",
              accent: C.neon,
              sees: "past",
              at: r(251.5),
              splitAt: r(263.3),
              note: "tomorrow's answer",
              noteAt: r(270.3),
              noteColor: C.danger,
            },
            {
              label: "Past covariate",
              sub: "known only up to now",
              icon: "clock",
              accent: C.teal,
              sees: "past",
              at: r(253.6),
              splitAt: r(263.6),
            },
            {
              label: "Future covariate",
              sub: "calendar · weather forecast",
              icon: "cloud",
              accent: C.teal,
              sees: "all",
              at: r(256.3),
              splitAt: r(260.2),
              note: "tomorrow's weather",
              noteAt: r(268.9),
              noteColor: C.neon,
            },
          ]}
          flows={[
            { from: 1, to: 0, at: r(265.5) },
            { from: 2, to: 0, at: r(265.8) },
            { from: 0, to: 2, at: r(266.8), blocked: true },
          ]}
          flowLabel="covariates → target, never back"
        />
      </div>
    </AbsoluteFill>
  );
};

// ── KeepTheHistory ──────────────────────────────────────────────

/** Rivals black out what they predict; Timestral keeps every value and appends forecast tokens. */
export const KeepTheHistory: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 30, width: 1500 }}>
        <Kicker delay={r(271.9)}>idea 3 · keep the history</Kicker>

        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 10 }}>
          <Reveal delay={r(272.6)} y={8}>
            <span style={{ fontFamily: F.bold, fontSize: 38, color: C.qwen }}>Toto 2.0</span>
          </Reveal>
          <Reveal delay={r(273.9)} y={8}>
            <span style={{ fontFamily: F.bold, fontSize: 38, color: C.qwen }}>· TimesFM-3</span>
          </Reveal>
        </div>
        <div style={{ marginTop: 60 }}>
          <MaskedWindow
            mode="mask"
            at={r(272.2)}
            maskAt={r(275.4)}
            missingAt={r(277.5)}
            contextAt={r(279.0)}
            accent={C.qwen}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 6 }}>
          <Mark name="mistralai" size={44} delay={r(281.2)} />
          <Reveal delay={r(281.3)} y={8}>
            <span style={{ fontFamily: F.bold, fontSize: 38, color: C.neon }}>Timestral</span>
          </Reveal>
          <Reveal delay={r(281.6)} y={8}>
            <span style={{ ...mono, fontSize: 20 }}>decoupled horizon forecasting</span>
          </Reveal>
        </div>
        <div style={{ marginTop: 120, position: "relative" }}>
          <MaskedWindow
            mode="keep"
            at={r(281.5)}
            contextAt={r(282.6)}
            tokensAt={r(283.6)}
            readAt={r(284.8)}
            twiceAt={r(286.6)}
          />
          <Reveal delay={r(287.8)} y={10} style={{ position: "absolute", right: 0, top: -150 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 22px",
                borderRadius: 999,
                border: `1.5px solid ${C.neon}`,
                background: C.bgDeep,
                boxShadow: glow(C.neon, 0.5),
                fontFamily: F.bold,
                fontSize: 28,
                color: C.white,
              }}
            >
              <Icon name="repeat" size={28} color={C.neon} />
              each value: target <span style={{ color: C.teal }}>+</span> context
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};
