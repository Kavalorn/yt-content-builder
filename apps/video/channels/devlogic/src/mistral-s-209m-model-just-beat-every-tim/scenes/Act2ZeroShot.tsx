import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { DeltaScale } from "../../shared/DeltaScale";
import { ForecastFan } from "../../shared/ForecastFan";
import { Icon } from "../../shared/Icons";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { makeSeries, smooth, splitAt } from "../components/series";
import { Spark } from "../components/Spark";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const chip = (color: string): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  padding: "8px 18px",
  borderRadius: 999,
  border: `1.5px solid ${color}`,
  background: `${color}1c`,
  fontFamily: F.mono,
  fontSize: 22,
  letterSpacing: 1,
  color: C.white,
  whiteSpace: "nowrap",
});

// ── OneSeriesOneModel ───────────────────────────────────────────

const CELLS = [
  { seed: 5, model: "ARIMA", t: 77.5 },
  { seed: 9, model: "linear regression", t: 78.6 },
  { seed: 14, model: "ARIMA", t: 77.7 },
  { seed: 21, model: "linear regression", t: 78.8 },
];

const SeriesCell: React.FC<{ seed: number; model: string; at: number; modelAt: number; fitAt: number; pastAt: number }> = ({
  seed,
  model,
  at,
  modelAt,
  fitAt,
  pastAt,
}) => {
  const frame = useCurrentFrame();
  const s = makeSeries({ n: 40, seed, trend: 0.2 + (seed % 3) * 0.1, season: 0.2, period: 6 + (seed % 5), noise: 0.1 });
  const lit = frame >= fitAt && frame < fitAt + 26;
  return (
    <Panel delay={at} width={640} padding={26} accent={lit ? C.neon : C.teal} active={lit}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <Reveal delay={modelAt} y={8}>
          <span style={chip(C.teal)}>{model}</span>
        </Reveal>
        <Icon name="lock" size={30} color={C.gray} />
      </div>
      <div style={{ position: "relative", width: 588, height: 160 }}>
        <Spark values={s} width={588} height={160} color={C.white} at={at + 4} over={22} glowOn={false} />
        <div style={{ position: "absolute", inset: 0 }}>
          <Spark values={smooth(s, 4)} width={588} height={160} color={C.neon} at={fitAt} dashed />
        </div>
        <Reveal delay={pastAt} y={8} style={{ position: "absolute", right: 0, bottom: -6 }}>
          <span style={{ ...chip(C.gray), fontSize: 19, background: C.bgDeep }}>
            <Icon name="repeat" size={22} color={C.gray} />
            own past only
          </span>
        </Reveal>
      </div>
    </Panel>
  );
};

/** Chapter opener, then the old world: every series fenced off with its own small model. */
export const OneSeriesOneModel: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(74.35)}>
        <ChapterCard index="02" kicker="Part two" title="A foundation model for numbers" />
      </Phase>
      <Phase from={r(74.3)} to={r(84.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Kicker delay={r(74.6)}>classic forecasting</Kicker>
          <div style={{ display: "grid", gridTemplateColumns: "640px 640px", gap: 36 }}>
            {CELLS.map((c, i) => (
              <SeriesCell
                key={i}
                seed={c.seed}
                model={c.model}
                at={r(75.2) + i * 6}
                modelAt={r(c.t)}
                fitAt={r(80.1) + i * 12}
                pastAt={r(82.6) + i * 4}
              />
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── FromScratch ─────────────────────────────────────────────────

const DatasetPanel: React.FC<{
  name: string;
  seeds: number[];
  at: number;
  modelAt: number;
  wireAt: number;
  trainAt: number;
}> = ({ name, seeds, at, modelAt, wireAt, trainAt }) => {
  const frame = useCurrentFrame();
  const wire = interpolate(frame, [wireAt, wireAt + 18], [0, 1], { ...clamp, easing: EASE });
  const train = interpolate(frame, [trainAt, trainAt + 30], [0, 1], { ...clamp, easing: EASE });
  const rowH = 52;
  const rowGap = 16;
  const colH = seeds.length * rowH + (seeds.length - 1) * rowGap;
  return (
    <Panel delay={at} width={680} padding={32} accent={C.teal}>
      <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray, marginBottom: 20 }}>{name}</div>
      <div style={{ display: "flex", alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: rowGap }}>
          {seeds.map((sd, i) => (
            <Spark
              key={sd}
              values={makeSeries({ n: 30, seed: sd, period: 7, season: 0.25, noise: 0.08, trend: 0.15 })}
              width={280}
              height={rowH}
              color={C.white}
              at={at + 4 + i * 3}
              over={18}
              strokeWidth={2.5}
              glowOn={false}
            />
          ))}
        </div>
        <svg width={120} height={colH} style={{ overflow: "visible" }}>
          {seeds.map((sd, i) => (
            <path
              key={sd}
              d={`M 8 ${i * (rowH + rowGap) + rowH / 2} C 60 ${i * (rowH + rowGap) + rowH / 2}, 60 ${colH / 2}, 116 ${colH / 2}`}
              fill="none"
              stroke={C.neon}
              strokeWidth={2.5}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - wire}
              opacity={0.8}
            />
          ))}
        </svg>
        <Reveal delay={modelAt} y={10}>
          <div
            style={{
              padding: "20px 26px",
              borderRadius: 16,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}18`,
              boxShadow: glow(C.neon, 0.5),
              fontFamily: F.bold,
              fontSize: 34,
              color: C.white,
            }}
          >
            PatchTST
          </div>
        </Reveal>
      </div>
      <div style={{ marginTop: 28, opacity: interpolate(frame, [trainAt - 6, trainAt], [0, 1], clamp) }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2 }}>
          <span>TRAINING · FROM SCRATCH</span>
          <span style={{ color: C.white }}>
            <CountUp to={100} delay={trainAt} duration={30} suffix="%" />
          </span>
        </div>
        <div style={{ marginTop: 10, height: 14, borderRadius: 7, background: C.bgDeep, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${train * 100}%`,
              background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
            }}
          />
        </div>
      </div>
    </Panel>
  );
};

/** Deep models learn across a dataset — and start from zero on the next one. */
export const FromScratch: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const arrow = interpolate(frame, [r(92.8), r(93.3)], [0, 1], { ...clamp, easing: EASE });
  const cross = interpolate(frame, [r(93.3), r(93.6)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
        <Kicker delay={r(84.7)}>deep learning, per dataset</Kicker>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <DatasetPanel name="DATASET A" seeds={[2, 7, 13, 19]} at={r(84.9)} modelAt={r(85.6)} wireAt={r(86.7)} trainAt={r(90.3)} />
          <div style={{ position: "relative", width: 150, height: 120 }}>
            <svg width={150} height={120} style={{ position: "absolute", inset: 0 }}>
              <path
                d="M 10 60 L 130 60"
                stroke={C.gray}
                strokeWidth={3}
                strokeDasharray="8 8"
                opacity={arrow}
              />
              <path d="M 118 48 L 134 60 L 118 72" fill="none" stroke={C.gray} strokeWidth={3} opacity={arrow} />
            </svg>
            <div
              style={{
                position: "absolute",
                left: 47,
                top: 32,
                width: 56,
                height: 56,
                borderRadius: 999,
                background: C.bgDeep,
                border: `2.5px solid ${C.danger}`,
                boxShadow: glow(C.danger, 0.7),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: cross,
                scale: `${0.6 + cross * 0.4}`,
              }}
            >
              <Icon name="cross" size={30} color={C.danger} strokeWidth={2.6} />
            </div>
            <div
              style={{
                position: "absolute",
                top: 104,
                left: 0,
                right: 0,
                textAlign: "center",
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: 2,
                color: C.danger,
                opacity: cross,
              }}
            >
              NO TRANSFER
            </div>
          </div>
          <DatasetPanel name="DATASET B" seeds={[31, 37, 43, 47]} at={r(91.2)} modelAt={r(91.5)} wireAt={r(91.7)} trainAt={r(91.9)} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── PretrainOnce ────────────────────────────────────────────────

const PILE = Array.from({ length: 16 }, (_, i) => i);
const NEW_SERIES = makeSeries({ n: 52, seed: 61, trend: 0.3, season: 0.18, period: 9, noise: 0.06 });
const NEW = splitAt(NEW_SERIES, 37);

const FlowDots: React.FC<{ from: number; to: number; x1: number; x2: number; y: number }> = ({ from, to, x1, x2, y }) => {
  const frame = useCurrentFrame();
  if (frame < from || frame > to + 30) return null;
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const t = ((frame - from + k * 5) % 30) / 30;
        const alive = frame - from + k * 5 >= 0 && frame < to + k * 5;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: x1 + (x2 - x1) * t - 5,
              top: y - 5 + Math.sin(k * 2.1) * 26,
              width: 10,
              height: 10,
              borderRadius: 999,
              background: C.neon,
              boxShadow: glow(C.neon, 0.7),
              opacity: alive ? Math.sin(t * Math.PI) : 0,
            }}
          />
        );
      })}
    </>
  );
};

/** Pre-train once on a varied pile, then forecast a series it has never seen — with no training step. */
export const PretrainOnce: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const strike = interpolate(frame, [r(103.85), r(104.2)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(95.4)}>time-series foundation model</Kicker>
      </div>

      {/* the pile */}
      <div style={{ position: "absolute", left: 110, top: 330 }}>
        <Reveal delay={r(98.4)} y={8}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, marginBottom: 18 }}>
            PRE-TRAINING DATA
          </div>
        </Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 104px)", gap: 12 }}>
          {PILE.map((i) => (
            <Reveal key={i} delay={r(98.6) + i * 2} y={10}>
              <div
                style={{
                  width: 104,
                  height: 64,
                  borderRadius: 10,
                  background: C.panelSoft,
                  border: `1px solid ${C.teal}55`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Spark
                  values={makeSeries({
                    n: 18,
                    seed: 100 + i,
                    period: 3 + (i % 6),
                    season: 0.15 + (i % 3) * 0.08,
                    trend: ((i % 5) - 2) * 0.12,
                    noise: 0.04 + (i % 4) * 0.04,
                  })}
                  width={84}
                  height={42}
                  color={i % 3 === 0 ? C.neon : i % 3 === 1 ? C.teal : C.gray}
                  at={r(98.6) + i * 2}
                  over={12}
                  strokeWidth={2}
                  glowOn={false}
                />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      <FlowDots from={r(98.2)} to={r(101.2)} x1={580} x2={690} y={520} />

      {/* the model */}
      <div style={{ position: "absolute", left: 650, top: 400, width: 260, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <VoiceOrb size={230} accent={C.neon} delay={r(95.5)} speed={0.8} />
        <Reveal delay={r(97.9)} y={10}>
          <span style={chip(C.neon)}>pre-train · once</span>
        </Reveal>
      </div>

      {/* the series it has never seen */}
      <div style={{ position: "absolute", left: 1000, top: 300 }}>
        <Panel delay={r(101.3)} width={800} padding={30} accent={C.qwen}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ ...chip(C.qwen) }}>
              <Icon name="eye" size={24} color={C.qwen} />
              never seen
            </span>
            <div style={{ position: "relative", opacity: interpolate(frame, [r(103.6), r(103.85)], [0, 1], clamp) }}>
              <span style={{ ...chip(C.gray), color: C.gray }}>
                <Icon name="sliders" size={22} color={C.gray} />
                training
              </span>
              <div
                style={{
                  position: "absolute",
                  left: -8,
                  right: -8,
                  top: "50%",
                  height: 4,
                  borderRadius: 2,
                  background: C.danger,
                  boxShadow: glow(C.danger, 0.6),
                  transformOrigin: "left center",
                  scale: `${strike} 1`,
                }}
              />
            </div>
          </div>
          <ForecastFan
            history={NEW.history}
            forecast={smooth(NEW.future, 2)}
            quantiles={9}
            spread={0.15}
            width={740}
            height={340}
            delay={r(101.5)}
            drawAt={r(101.6)}
            drawOver={26}
            forecastAt={r(104.5)}
            forecastOver={26}
            fanAt={r(104.8)}
            strokeWidth={3.5}
          />
        </Panel>
      </div>
      <FlowDots from={r(101.4)} to={r(104.4)} x1={900} x2={1000} y={520} />

      {/* the name for it */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 860, display: "flex", justifyContent: "center" }}>
        <Reveal delay={r(106.2)} y={14}>
          <div
            style={{
              padding: "16px 46px",
              borderRadius: 999,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}1c`,
              boxShadow: glow(C.neon, 0.8),
              fontFamily: F.bold,
              fontSize: 54,
              letterSpacing: 2,
              color: C.white,
              textShadow: textGlow(C.neon, 0.6),
            }}
          >
            zero-shot
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

// ── TheFields ───────────────────────────────────────────────────

const FIELDS = [
  { name: "GIFT-Eval", count: 83, t: 109.9, metrics: ["GMean MASE", "GMean WQL"] },
  { name: "TIME", count: 35, t: 115.6, metrics: ["GMean MASE", "GMean CRPS"] },
  { name: "fev-bench", count: 37, t: 117.0, metrics: ["SQL skill score"] },
];

const FieldDot: React.FC<{ at: number; lead: boolean; leadAt: number }> = ({ at, lead, leadAt }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 6], [0, 1], clamp);
  const l = lead ? interpolate(frame, [leadAt, leadAt + 10], [0, 1], { ...clamp, easing: EASE }) : 0;
  return (
    <div
      style={{
        width: 22,
        height: 22,
        borderRadius: 999,
        background: l > 0 ? C.neon : C.gray,
        opacity: p * (lead ? 1 : 0.45),
        boxShadow: l > 0 ? `${glow(C.neon, 1.2)}, 0 0 0 ${5 * l}px ${C.neon}44` : "none",
      }}
    />
  );
};

const EntryField: React.FC<{ f: (typeof FIELDS)[number]; at: number; metricsAt: number }> = ({ f, at, metricsAt }) => {
  const leadAt = at + 8 + f.count * 0.4 + 4;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: 500 }}>
      <Panel delay={at} width={500} padding={30} accent={C.teal}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 22 }}>
          <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{f.name}</span>
          <span style={{ fontFamily: F.bold, fontSize: 42, color: C.gray }}>
            <CountUp to={f.count} delay={at + 6} duration={24} />
          </span>
        </div>
        <div style={{ height: 238, display: "grid", gridTemplateColumns: "repeat(12, 22px)", gap: 12, alignContent: "start" }}>
          {Array.from({ length: f.count }, (_, i) => (
            <FieldDot key={i} at={at + 8 + i * 0.4} lead={i === 0} leadAt={leadAt} />
          ))}
        </div>
        <Reveal delay={leadAt} y={6}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 20, color: C.gray }}>
            <div style={{ width: 14, height: 14, borderRadius: 999, background: C.neon }} />
            Timestral
            <span style={{ color: C.neon }}>#1</span>
          </div>
        </Reveal>
      </Panel>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {f.metrics.map((m, k) => (
          <Reveal key={m} delay={metricsAt + k * 4} y={8}>
            <span style={{ ...chip(C.neon), fontSize: 20 }}>
              <Icon name="check" size={20} color={C.neon} strokeWidth={2.6} />
              {m}
            </span>
          </Reveal>
        ))}
      </div>
    </div>
  );
};

/** How big each field is, and first in all of them on every metric — from one checkpoint. */
export const TheFields: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const struck = interpolate(frame, [r(124.6), r(124.9)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 38 }}>
        <Kicker delay={r(110.0)}>pre-trained · zero-shot entries</Kicker>
        <div style={{ display: "flex", gap: 44, alignItems: "flex-start" }}>
          {FIELDS.map((f, i) => (
            <EntryField key={f.name} f={f} at={r(f.t)} metricsAt={r(119.6) + i * 8} />
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 40, height: 80 }}>
          <Reveal delay={r(120.6)} y={10}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
              <span style={{ fontFamily: F.bold, fontSize: 64, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>5 / 5</span>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>METRICS</span>
            </div>
          </Reveal>
          <Reveal delay={r(123.0)} y={10}>
            <span style={{ ...chip(C.neon), fontSize: 24 }}>
              <Icon name="file" size={26} color={C.neon} />1 checkpoint
            </span>
          </Reveal>
          <Reveal delay={r(124.2)} y={10}>
            <div style={{ position: "relative" }}>
              <span style={{ ...chip(C.gray), fontSize: 24, color: C.gray }}>
                <Icon name="layers" size={26} color={C.gray} />
                ensemble
              </span>
              <div
                style={{
                  position: "absolute",
                  left: -8,
                  right: -8,
                  top: "50%",
                  height: 4,
                  borderRadius: 2,
                  background: C.danger,
                  transformOrigin: "left center",
                  scale: `${struck} 1`,
                }}
              />
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── PointClear ──────────────────────────────────────────────────

/** fev-bench: a full point of daylight. Then GIFT-Eval, where the lead is four thousandths. */
export const PointClear: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(131.05)}>
        <DeltaScale
          title="fev-bench"
          sub="SQL skill score · higher is better"
          unitLabel="1 point"
          delay={r(127.3)}
          stagger={5}
          entries={[
            { label: "Timestral", sub: "50.4", offset: 50.4, accent: C.neon },
            { label: "t0-gamma", sub: "49.4", offset: 49.4, accent: C.qwen },
            { label: "TimesFM-3", sub: "49.0", offset: 49.0, accent: C.gray },
            { label: "Chronos-2", sub: "47.3", offset: 47.3, accent: C.gray },
            { label: "Lingjiang2.0", sub: "47.0", offset: 47.0, accent: C.gray },
          ]}
          gaps={[{ a: 0, b: 1, label: "+1.0", sub: "points", at: r(129.0) }]}
        />
      </Phase>
      <Phase from={r(131.0)} to={r(137.97)}>
        <DeltaScale
          title="GIFT-Eval"
          sub="GMean MASE · lower is better"
          unitLabel="0.001"
          delay={r(131.3)}
          stagger={5}
          entries={[
            { label: "Timestral", sub: "0.657", offset: 10, accent: C.neon },
            { label: "t0-gamma", sub: "0.661", offset: 6, accent: C.qwen },
            { label: "Falcon-2.0", sub: "0.666", offset: 1, accent: C.gray },
            { label: "Lingjiang2.0", sub: "0.666", offset: 1, accent: C.gray },
            { label: "TimesFM-3", sub: "0.667", offset: 0, accent: C.gray },
          ]}
          gaps={[{ a: 0, b: 1, label: "0.004", sub: "MASE", at: r(135.3), color: C.qwen }]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── NoPhotoFinish ───────────────────────────────────────────────

/** TIME: first to second is wider than second to fifth. */
export const NoPhotoFinish: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative" }}>
        <DeltaScale
          title="TIME"
          sub="GMean MASE · lower is better"
          unitLabel="0.001"
          delay={r(138.1)}
          stagger={5}
          entries={[
            { label: "Timestral", sub: "0.626", offset: 16, accent: C.neon },
            { label: "t0-gamma", sub: "0.637", offset: 5, accent: C.qwen },
            { label: "QiYao-M", sub: "0.638", offset: 4, accent: C.gray },
            { label: "TimesFM-3", sub: "0.640", offset: 2, accent: C.gray },
            { label: "Toto-2.0-2.5B", sub: "0.642", offset: 0, accent: C.gray },
          ]}
          gaps={[
            { a: 0, b: 1, label: "0.011", sub: "1st → 2nd", at: r(139.5) },
            { a: 1, b: 4, label: "0.005", sub: "2nd → 5th", at: r(141.4), color: C.qwen },
          ]}
        />
        <Reveal delay={r(143.1)} y={10} style={{ position: "absolute", right: 0, top: 6 }}>
          <span style={{ ...chip(C.neon), fontSize: 26 }}>
            <Icon name="flag" size={28} color={C.neon} />
            clear lead
          </span>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
