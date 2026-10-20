import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AreaCompare } from "../../shared/AreaCompare";
import { ChapterCard } from "../../shared/ChapterCard";
import { Icon } from "../../shared/Icons";
import { LineCompare } from "../../shared/LineCompare";
import { Panel } from "../../shared/Panel";
import { RaceLanes } from "../../shared/RaceLanes";
import { Reveal } from "../../shared/Reveal";
import { ScatterFrontier, type FrontierPoint } from "../../shared/ScatterFrontier";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../components/Mark";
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

// ── FamilyOfFour ────────────────────────────────────────────────

const ROW_W = 1240;

/** Four sizes of one model as four squares, one recipe under all of them, and the trade-off between the ends. */
export const FamilyOfFour: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const bracket = interpolate(frame, [r(159.0), r(159.6)], [0, 1], { ...clamp, easing: EASE });
  const arrows = interpolate(frame, [r(162.0), r(162.6)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(149.1)}>
        <ChapterCard index="03" kicker="Part three" title="Running it yourself" />
      </Phase>
      <Phase from={r(149.0)} to={r(166.4)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={r(149.3)}>Timestral · one family</Kicker>
          <AreaCompare
            maxSide={380}
            gap={90}
            items={[
              { value: 5, display: "5M", at: r(152.6) },
              { value: 28, display: "28M", at: r(153.5) },
              { value: 123, display: "123M", at: r(154.9) },
              { value: 209, display: "209M", at: r(157.0) },
            ]}
          />
          {/* one recipe under all four */}
          <div style={{ width: ROW_W, opacity: bracket, translate: `0 ${(1 - bracket) * 10}px` }}>
            <div
              style={{
                height: 22,
                borderLeft: `2px solid ${C.teal}`,
                borderRight: `2px solid ${C.teal}`,
                borderBottom: `2px solid ${C.teal}`,
                borderRadius: "0 0 10px 10px",
              }}
            />
            <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 14 }}>
              <span style={{ ...mono, color: C.white }}>same architecture</span>
              <span style={{ ...mono, color: C.teal }}>·</span>
              <span style={{ ...mono, color: C.white }}>same recipe</span>
            </div>
          </div>
          {/* the trade-off between the ends */}
          <div style={{ width: ROW_W, display: "flex", alignItems: "center", gap: 20, opacity: arrows }}>
            <span style={{ ...mono, color: C.neon, fontSize: 24 }}>faster · cheaper</span>
            <svg width={ROW_W - 600} height={30} style={{ overflow: "visible" }}>
              <path d={`M 4 15 L ${ROW_W - 604} 15`} stroke={C.teal} strokeWidth={3} />
              <path d="M 18 4 L 4 15 L 18 26" fill="none" stroke={C.neon} strokeWidth={3} />
              <path
                d={`M ${ROW_W - 618} 4 L ${ROW_W - 604} 15 L ${ROW_W - 618} 26`}
                fill="none"
                stroke={C.neon}
                strokeWidth={3}
              />
            </svg>
            <span style={{ ...mono, color: C.neon, fontSize: 24 }}>more accurate</span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── ParetoFront ─────────────────────────────────────────────────

const PLOT = { w: 1500, h: 640, pad: { top: 70, right: 90, bottom: 96, left: 120 } };
const px = (v: number) => PLOT.pad.left + v * (PLOT.w - PLOT.pad.left - PLOT.pad.right);
const py = (v: number) => PLOT.pad.top + (1 - v) * (PLOT.h - PLOT.pad.top - PLOT.pad.bottom);

const POINTS = (r: (t: number) => number): FrontierPoint[] => [
  { label: "5M", sub: "Timestral", x: 0.05, y: 0.2, at: r(167.0) },
  { label: "28M", sub: "Timestral", x: 0.17, y: 0.52, at: r(167.3) },
  { label: "123M", sub: "Timestral", x: 0.46, y: 0.8, at: r(167.6) },
  { label: "209M", sub: "Timestral", x: 0.6, y: 0.9, at: r(167.9) },
  { label: "Chronos-2", sub: "Amazon", x: 0.42, y: 0.44, at: r(174.4), accent: C.qwen, dominated: true },
  { label: "TimesFM-3", sub: "Google", x: 0.82, y: 0.72, at: r(181.3), accent: C.qwen, dominated: true },
  { label: "Falcon-2.0", sub: "", x: 0.95, y: 0.62, at: r(182.7), accent: C.qwen, dominated: true },
];

/** A size bracket along the x axis between two points. */
const SizeSpan: React.FC<{ x1: number; x2: number; y: number; label: string; at: number; color?: string }> = ({
  x1,
  x2,
  y,
  label,
  at,
  color = C.qwen,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const left = px(x1);
  const width = px(x2) - left;
  return (
    <div style={{ position: "absolute", left, top: py(y), width, opacity: p }}>
      <div
        style={{
          height: 18,
          borderLeft: `2px dashed ${color}`,
          borderRight: `2px dashed ${color}`,
          borderTop: `2px dashed ${color}`,
          transformOrigin: "left center",
          scale: `${p} 1`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: -54,
          translate: "-50% 0",
          padding: "6px 18px",
          borderRadius: 10,
          background: C.bgDeep,
          border: `1.5px solid ${color}`,
          fontFamily: F.bold,
          fontSize: 28,
          color,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </div>
    </div>
  );
};

/** Every size on the frontier; the rivals behind it, each one larger than the Timestral that beats it. */
export const ParetoFront: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <Mark name="mistralai" size={52} delay={r(166.4)} />
          <Reveal delay={r(169.2)} y={10}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>
                “for each model size, no public model forecasts better”
              </span>
              <span style={{ ...mono, fontSize: 20 }}>— Mistral</span>
            </div>
          </Reveal>
        </div>
        <div style={{ position: "relative", width: PLOT.w, height: PLOT.h }}>
          <ScatterFrontier
            points={POINTS(r)}
            xLabel="model size"
            yLabel="forecast accuracy"
            frontier={[0, 1, 2, 3]}
            frontierAt={r(168.3)}
            frontierLabel="Pareto front"
            width={PLOT.w}
            height={PLOT.h}
          />
          <SizeSpan x1={0.17} x2={0.42} y={0.18} label="≈4× larger" at={r(175.6)} />
          <Reveal delay={r(177.8)} y={8} style={{ position: "absolute", left: px(0.17) - 20, top: py(0.52) + 40 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 18px",
                borderRadius: 999,
                border: `1.5px solid ${C.neon}`,
                background: C.bgDeep,
                fontFamily: F.mono,
                fontSize: 20,
                color: C.white,
                whiteSpace: "nowrap",
              }}
            >
              <Icon name="check" size={22} color={C.neon} strokeWidth={2.6} />
              ahead on GIFT-Eval · TIME
            </span>
          </Reveal>
          <SizeSpan x1={0.6} x2={0.82} y={0.4} label="fewer parameters" at={r(183.4)} color={C.neon} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── CpuRace ─────────────────────────────────────────────────────

const HIST_W = 1100;
const FORE_W = Math.round((HIST_W * 96) / 2016);

/** The task, in true proportion — three weeks of history, one day ahead — then the smallest and largest race it. */
export const CpuRace: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const hist = interpolate(frame, [r(189.6), r(190.6)], [0, 1], { ...clamp, easing: EASE });
  const fore = interpolate(frame, [r(188.7), r(189.1)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          <Panel delay={r(186.5)} padding={26} accent={C.neon} active>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Icon name="cpu" size={76} color={C.neon} strokeWidth={1.3} />
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>server CPU</span>
                <span style={{ ...mono, fontSize: 20 }}>8 threads · no GPU</span>
              </div>
            </div>
          </Panel>

          {/* three weeks of 15-minute readings → one day */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", width: HIST_W + FORE_W + 10 }}>
              <span style={{ ...mono, opacity: hist }}>3 weeks · 15-min readings</span>
              <span style={{ ...mono, color: C.neon, opacity: fore }}>1 day</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: HIST_W,
                  height: 64,
                  borderRadius: 8,
                  border: `1px solid ${C.teal}88`,
                  background: `repeating-linear-gradient(90deg, ${C.teal}55 0 1px, transparent 1px 5px)`,
                  transformOrigin: "left center",
                  scale: `${hist} 1`,
                }}
              />
              <div
                style={{
                  width: FORE_W,
                  height: 64,
                  borderRadius: 8,
                  background: `${C.neon}55`,
                  border: `2px solid ${C.neon}`,
                  boxShadow: glow(C.neon, 0.7),
                  opacity: fore,
                }}
              />
            </div>
          </div>
        </div>

        <RaceLanes
          width={1600}
          laneHeight={96}
          labelWidth={360}
          delay={r(192.2)}
          startAt={r(192.7)}
          unitFrames={6}
          lanes={[
            { label: "Timestral 5M", sub: "smallest", time: 1, display: "10 ms" },
            { label: "Timestral 209M", sub: "largest", time: 14, display: "140 ms", accent: C.teal },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── SweetSpot ───────────────────────────────────────────────────

/** All four sizes in the same race; then the middle one held up against the largest, line by line. */
export const SweetSpot: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
        <RaceLanes
          width={1600}
          laneHeight={70}
          labelWidth={360}
          delay={r(197.5)}
          startAt={r(197.9)}
          unitFrames={5}
          stagger={3}
          lanes={[
            { label: "5M", time: 1, display: "10 ms", accent: C.teal },
            { label: "28M", time: 2.8, display: "5× faster", accent: C.neon },
            { label: "123M", time: 10.5, display: "¾ latency", accent: C.neon },
            { label: "209M", time: 14, display: "140 ms", accent: C.teal },
          ]}
        />
        <LineCompare
          width={1600}
          delay={r(203.0)}
          stagger={8}
          sides={[
            { label: "Timestral 123M", accent: C.neon },
            { label: "Timestral 209M", accent: C.teal },
          ]}
          lines={[
            {
              label: "score",
              a: 99.8,
              b: 100,
              aDisplay: "−0.2%",
              bDisplay: "top",
              ratio: "≈ same",
              at: r(203.3),
              ratioAt: r(204.6),
            },
            {
              label: "latency",
              a: 105,
              b: 140,
              aDisplay: "≈105 ms",
              bDisplay: "140 ms",
              ratio: "¾",
              at: r(206.0),
              ratioAt: r(206.6),
            },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── LikeSubscribe ───────────────────────────────────────────────

/** The one like-and-subscribe beat (rule 14), then a pointer at the next act. */
export const LikeSubscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <SubscribeCard delay={r(208.9)} likeAt={r(212.0)} pressAt={r(212.5)} />
        <Reveal delay={r(213.6)} y={12}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Icon name="layers" size={36} color={C.neon} />
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 40,
                color: C.white,
                textShadow: textGlow(C.neon, 0.4),
              }}
            >
              the recipe
            </span>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>→</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
