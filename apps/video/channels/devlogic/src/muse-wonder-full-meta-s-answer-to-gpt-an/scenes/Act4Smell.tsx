import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { RepoTree } from "../../shared/RepoTree";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { TrendLift, type LiftSeries } from "../../shared/TrendLift";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { MetaLogo } from "../components/Marks";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Shape of Meta's generalisation plot — positions only, the text publishes no values. */
const SPARK: LiftSeries = {
  label: "Muse Spark 1.3",
  color: C.teal,
  points: [
    [0.1, 0.1],
    [0.26, 0.21],
    [0.42, 0.32],
    [0.56, 0.42],
  ],
};
const WONDER: LiftSeries = {
  label: "Muse Wonder Full",
  color: C.neon,
  points: [
    [0.34, 0.42],
    [0.5, 0.53],
    [0.66, 0.64],
    [0.82, 0.75],
  ],
};
const X_LABEL = "Score on targeted tasks";
const Y_LABEL = "Average on untargeted tasks";

/** Meta mark + "Meta's chart" tag — whose plot this is, on screen whenever it is. */
const MetaChartTag: React.FC<{ at: number; color?: string }> = ({ at, color = C.gray }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
    <MetaLogo size={44} delay={at} />
    <Reveal delay={at} y={8}>
      <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 4, color }}>META&apos;S CHART</span>
    </Reveal>
  </div>
);

/** A bar that fills to `to` from `at`. */
const Bar: React.FC<{ at: number; to: number; color: string; width: number; height?: number }> = ({
  at,
  to,
  color,
  width,
  height = 30,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 20], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ width, height, borderRadius: height / 2, background: `${C.panel}CC`, overflow: "hidden" }}>
      <div
        style={{
          width: width * to,
          height,
          borderRadius: height / 2,
          background: `linear-gradient(90deg, ${color}55, ${color})`,
          boxShadow: glow(color, 0.5),
          scale: `${p} 1`,
          transformOrigin: "left center",
        }}
      />
    </div>
  );
};

/** Unfamiliar work as a tile field; `solved` tiles light in a scattered order. */
const WorkTiles: React.FC<{ solved: number; at: number; color: string }> = ({ solved, at, color }) => {
  const frame = useCurrentFrame();
  const N = 32;
  const order = Array.from({ length: N }, (_, i) => (i * 13 + 5) % N);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 10, width: 560 }}>
      {Array.from({ length: N }).map((_, i) => {
        const k = order[i];
        const on = k < solved && frame >= at + k * 3;
        return (
          <div
            key={i}
            style={{
              height: 52,
              borderRadius: 8,
              background: on ? color : `${C.panel}AA`,
              border: `1px solid ${on ? color : `${C.gray}33`}`,
              boxShadow: on ? glow(color, 0.4) : "none",
            }}
          />
        );
      })}
    </div>
  );
};

// ── 219.65 · Benchmarks get gamed — same score, different reach ─
export const Gamed: SceneComponent = ({ start }) => {
  const r = rel(start);
  const END = r(231.19) + 30;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(224.31)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <Panel delay={r(219.8)} width={1100} padding={50} accent={C.qwen}>
            <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
              <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 4, color: C.gray }}>LEADERBOARD</span>
              {[0.52, 0.47, 0.98, 0.44].map((v, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 24 }}>
                  <span style={{ width: 40, fontFamily: F.mono, fontSize: 26, color: C.gray }}>{i + 1}</span>
                  <Bar at={r(220.0) + i * 3 + (i === 2 ? 12 : 0)} to={v} color={i === 2 ? C.qwen : C.teal} width={760} />
                  {i === 2 ? (
                    <Reveal delay={r(220.9)} y={10}>
                      <span
                        style={{
                          padding: "6px 16px",
                          borderRadius: 8,
                          border: `2px solid ${C.qwen}`,
                          fontFamily: F.mono,
                          fontSize: 22,
                          letterSpacing: 3,
                          color: C.qwen,
                        }}
                      >
                        GAMED
                      </span>
                    </Reveal>
                  ) : null}
                </div>
              ))}
            </div>
          </Panel>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <MetaLogo size={54} delay={r(221.8)} />
            <Reveal delay={r(222.0)} y={10}>
              <span style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 3, color: C.white }}>raised by Meta itself</span>
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={r(224.31)} to={END}>
        <div style={{ display: "flex", gap: 120 }}>
          {[
            { name: "Model A", solved: 7, color: C.teal },
            { name: "Model B", solved: 25, color: C.neon },
          ].map((m, i) => (
            <Reveal key={m.name} delay={r(224.4) + i * 6} y={24}>
              <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
                <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>{m.name}</span>
                <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.gray }}>BENCHMARK</span>
                <Bar at={r(224.8)} to={0.8} color={C.white} width={560} height={34} />
                <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.gray, marginTop: 30 }}>
                  UNFAMILIAR WORK
                </span>
                <WorkTiles solved={m.solved} at={r(227.6)} color={m.color} />
              </div>
            </Reveal>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Capability across tasks, first bar being the benchmark itself. */
const Skyline: React.FC<{ values: number[]; color: string; at: number }> = ({ values, color, at }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 16, height: 300 }}>
      {values.map((v, i) => {
        const p = interpolate(frame, [at + i * 3, at + i * 3 + 18], [0, 1], { ...clamp, easing: EASE });
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 62,
                height: 260 * v * p,
                borderRadius: "8px 8px 0 0",
                background: i === 0 ? color : `${color}88`,
                boxShadow: i === 0 ? glow(color, 0.6) : "none",
              }}
            />
            <span style={{ fontFamily: F.mono, fontSize: 18, color: i === 0 ? color : `${C.gray}AA` }}>
              {i === 0 ? "bench" : "new"}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// ── 231.19 · Benchmaxxing vs big model smell ────────────────────
export const ModelSmell: SceneComponent = ({ start }) => {
  const r = rel(start);

  const side = (term: string, color: string, values: number[], at: number) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
      <Reveal delay={at} y={16}>
        <span style={{ fontFamily: F.bold, fontSize: 64, color, textShadow: textGlow(color, 0.6) }}>“{term}”</span>
      </Reveal>
      <Skyline values={values} color={color} at={at + 6} />
    </div>
  );

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 50 }}>
      <SplitCompare
        delay={r(231.3)}
        gap={160}
        left={side("benchmaxxing", C.danger, [1, 0.22, 0.3, 0.18, 0.26, 0.2], r(231.6))}
        right={side("big model smell", C.neon, [0.86, 0.72, 0.78, 0.66, 0.74, 0.7], r(233.6))}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 18, height: 60 }}>
        <MetaLogo size={50} delay={r(236.5)} />
        <Reveal delay={r(236.6)} y={10}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Icon name="sliders" size={34} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 4, color: C.neon }}>MEASURE IT</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

// ── 238.61 · The chart: above the line Spark 1.3 predicts ───────
export const TheChart: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
      <div style={{ width: 1560, display: "flex", justifyContent: "flex-end" }}>
        <MetaChartTag at={r(238.7)} />
      </div>
      <TrendLift
        base={SPARK}
        lifted={WONDER}
        xLabel={X_LABEL}
        yLabel={Y_LABEL}
        axesAt={r(238.8)}
        baseAt={r(242.6)}
        liftedAt={r(253.6)}
        dotEvery={12}
        dotLabel="one dot = one reasoning effort"
        dotLabelAt={r(243.2)}
        xFocusAt={r(246.0)}
        yFocusAt={r(249.6)}
        trendAt={r(257.5)}
        trendLabel="Spark 1.3 trend"
        gapX={0.66}
        gapAt={r(261.6)}
        gapLabel="better on unfamiliar"
        width={1560}
        height={820}
      />
    </AbsoluteFill>
  );
};

const COMBOS = ["goals × tools", "tools × constraints", "goals × constraints", "all three"];

/** One model: base block, the same post-training slab on top, and how far it carries. */
const Carry: React.FC<{ label: string; baseW: number; baseH: number; reach: number; lit: number; at: number; color: string }> = ({
  label,
  baseW,
  baseH,
  reach,
  lit,
  at,
  color,
}) => {
  const frame = useCurrentFrame();
  const block = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const slab = interpolate(frame, [at + 60, at + 74], [0, 1], { ...clamp, easing: EASE });
  const beam = interpolate(frame, [at + 110, at + 150], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ width: 680, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, width: 640 }}>
        {COMBOS.map((c, i) => {
          const on = i < lit && beam > 0.5 + i * 0.12;
          return (
            <div
              key={c}
              style={{
                padding: "14px 0",
                textAlign: "center",
                borderRadius: 12,
                fontFamily: F.mono,
                fontSize: 24,
                color: on ? C.bg : C.gray,
                background: on ? color : "transparent",
                border: on ? `2px solid ${color}` : `2px dashed ${C.gray}55`,
                boxShadow: on ? glow(color, 0.5) : "none",
              }}
            >
              {c}
            </div>
          );
        })}
      </div>
      <div style={{ height: 240, display: "flex", alignItems: "flex-end" }}>
        <div
          style={{
            width: 8,
            height: 240 * reach,
            borderRadius: 4,
            background: `linear-gradient(0deg, ${color}, ${color}22)`,
            boxShadow: glow(color, 0.6),
            scale: `1 ${beam}`,
            transformOrigin: "bottom center",
          }}
        />
      </div>
      <div
        style={{
          width: baseW,
          height: 22,
          borderRadius: "8px 8px 0 0",
          background: C.neon,
          boxShadow: glow(C.neon, 0.6),
          opacity: slab,
          translate: `0px ${(1 - slab) * -30}px`,
        }}
      />
      <div
        style={{
          width: baseW,
          height: baseH,
          borderRadius: "0 0 14px 14px",
          border: `2px solid ${C.teal}`,
          background: `linear-gradient(180deg, ${C.teal}55, ${C.teal}11)`,
          opacity: block,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          color: C.white,
        }}
      >
        BASE
      </div>
      <span style={{ marginTop: 18, fontFamily: F.bold, fontSize: 36, color: C.white, opacity: block }}>{label}</span>
    </div>
  );
};

// ── 266.13 · Meta's explanation: a bigger base carries further ──
export const BaseModel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const slabTag = interpolate(frame, [r(270.4), r(270.9)], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <MetaLogo size={52} delay={r(266.2)} />
        <Kicker delay={r(266.3)}>Meta&apos;s explanation</Kicker>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 120, position: "relative" }}>
        <Carry label="Smaller base" baseW={260} baseH={90} reach={0.45} lit={1} at={r(268.3)} color={C.teal} />
        <Carry label="Larger base" baseW={520} baseH={180} reach={1} lit={4} at={r(268.5)} color={C.neon} />
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 300,
            translate: "-50% 0px",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.neon,
            opacity: slabTag,
            whiteSpace: "nowrap",
          }}
        >
          ← SAME POST-TRAINING →
        </div>
      </div>
    </AbsoluteFill>
  );
};

const REPO = [
  { name: "legacy-billing", depth: 0, dir: true },
  { name: "src", depth: 1, dir: true },
  { name: "invoice_v2_final.py", depth: 2 },
  { name: "utils_old.py", depth: 2 },
  { name: "vendor", depth: 1, dir: true },
  { name: "patched-lib-2014", depth: 2, dir: true },
  { name: "build.sh", depth: 1 },
  { name: "Makefile.old", depth: 1 },
];

// ── 277.35 · Your codebase is out of distribution ───────────────
export const YourCodebase: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 70 }}>
      <Reveal delay={r(277.4)} y={20}>
        <TrendLift
          base={SPARK}
          lifted={WONDER}
          xLabel="Targeted"
          yLabel="Untargeted"
          axesAt={r(277.4)}
          baseAt={r(277.4)}
          liftedAt={r(277.4)}
          dotEvery={2}
          trendAt={r(277.4)}
          trendLabel=""
          yFocusAt={r(278.4)}
          yNote={{ label: "your codebase", at: r(280.3) }}
          width={900}
          height={640}
        />
      </Reveal>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <Reveal delay={r(280.2)} y={12}>
          <div
            style={{
              alignSelf: "flex-start",
              display: "inline-block",
              padding: "10px 22px",
              borderRadius: 10,
              border: `2px solid ${C.qwen}`,
              fontFamily: F.mono,
              fontSize: 26,
              letterSpacing: 4,
              color: C.qwen,
            }}
          >
            OUT OF DISTRIBUTION
          </div>
        </Reveal>
        <RepoTree
          delay={r(280.4)}
          nodes={REPO}
          path={[0, 1, 2, 6]}
          pathAt={r(282.3)}
          pathEvery={14}
          title="your-company/legacy-billing"
          width={700}
          rowHeight={52}
        />
        <Reveal delay={r(283.9)} y={10}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Icon name="eye" size={30} color={C.qwen} />
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.qwen }}>build.sh · never seen in training</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

// ── 285.61 · Remember whose chart it is ─────────────────────────
export const WhoseChart: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
      <div style={{ width: 1500, display: "flex", justifyContent: "flex-end" }}>
        <MetaChartTag at={r(285.8)} color={C.qwen} />
      </div>
      <TrendLift
        base={SPARK}
        lifted={WONDER}
        xLabel={X_LABEL}
        yLabel={Y_LABEL}
        axesAt={0}
        baseAt={0}
        liftedAt={0}
        dotEvery={2}
        trendAt={0}
        trendLabel="Spark 1.3 trend"
        gapX={0.66}
        gapAt={0}
        xNote={{ label: "tasks picked by Meta", at: r(287.8) }}
        yNote={{ label: "“unfamiliar” defined by Meta", at: r(289.6) }}
        width={1500}
        height={780}
      />
    </AbsoluteFill>
  );
};
