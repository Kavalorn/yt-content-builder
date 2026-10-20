import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { LoadBalance } from "../../shared/LoadBalance";
import { PrefillDecode } from "../../shared/PrefillDecode";
import { Phase } from "../../shared/Scene";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, glow, mixHex, useEnter } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { PieceHeader } from "../components/PieceHeader";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const column: React.CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center" };

/** Prefill pins compute in one pass; decode drips tokens and pins memory. */
export const TwoJobs: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...column, gap: 56 }}>
        <PieceHeader n={2} label="Prefill / decode split" icon="branch" at={r(216.65)} />
        <PrefillDecode
          prefill={{ label: "Prefill", sub: "the whole prompt\nin one pass", tag: "compute-heavy", tagAt: r(224.8) }}
          decode={{ label: "Decode", sub: "one token\nat a time", tag: "waits on memory", tagAt: r(230.2) }}
          prefillAt={r(222.3)}
          decodeAt={r(227.5)}
          decodeEvery={11}
          delay={r(219.1)}
          stagger={20}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Same chart twice: one pool where prefill stalls decode, then two pools. */
export const SeparatePools: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(235.75)}>
        <div style={{ ...column, gap: 56 }}>
          <Kicker delay={r(232.3)} accent={C.danger}>
            One pool
          </Kicker>
          <ScheduleLanes
            span={10}
            width={1560}
            laneHeight={100}
            accent={C.neon}
            lanes={[
              {
                label: "Prefill",
                sub: "same GPUs",
                spans: [{ from: 3.6, to: 7.0, label: "new prompt", at: r(233.2) }],
              },
              {
                label: "Decode",
                sub: "same GPUs",
                accent: C.teal,
                spans: [
                  { from: 0, to: 1.7, at: r(232.5) },
                  { from: 1.8, to: 3.5, at: r(232.7) },
                  { from: 3.6, to: 7.0, label: "stalled", ghost: true, at: r(233.6) },
                  { from: 7.1, to: 8.6, at: r(234.0) },
                  { from: 8.7, to: 10, at: r(234.2) },
                ],
              },
            ]}
            overlap={{ from: 3.6, to: 7.0, label: "in each other's way", at: r(234.2) }}
            delay={r(232.3)}
          />
        </div>
      </Phase>
      <Phase from={r(235.5)} to={r(238.43)}>
        <div style={{ ...column, gap: 56 }}>
          <Kicker delay={r(235.7)}>Separate pools</Kicker>
          <ScheduleLanes
            span={10}
            width={1560}
            laneHeight={100}
            lanes={[
              {
                label: "Prefill",
                sub: "prefill pool",
                spans: [
                  { from: 0, to: 3.2, label: "prompt", at: r(235.9) },
                  { from: 3.3, to: 6.6, label: "prompt", at: r(236.1) },
                  { from: 6.7, to: 10, label: "prompt", at: r(236.3) },
                ],
              },
              {
                label: "Decode",
                sub: "decode pool",
                accent: C.teal,
                spans: [{ from: 0, to: 10, label: "never waits", at: r(236.6) }],
              },
            ]}
            delay={r(235.6)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A pool drawn as its GPUs, inside the one tightly linked group it lives in. */
const Pool: React.FC<{
  cols: number;
  rows: number;
  label: string;
  sub: string;
  at: number;
  domainAt: number;
  accent?: string;
  unit?: boolean;
}> = ({ cols, rows, label, sub, at, domainAt, accent = C.neon, unit = true }) => {
  const d = useEnter(domainAt, 16);
  return (
    <div style={{ position: "relative", padding: "46px 46px 30px" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 26,
          border: `2px dashed ${accent}`,
          opacity: d,
          boxShadow: glow(accent, d * 0.4),
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -16,
          left: "50%",
          translate: "-50% 0px",
          padding: "4px 14px",
          borderRadius: 8,
          background: C.bg,
          fontFamily: F.mono,
          fontSize: 17,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: accent,
          whiteSpace: "nowrap",
          opacity: d,
        }}
      >
        one scale-up domain
      </div>
      <UnitGrid cols={cols} rows={rows} cell={34} gap={8} label={label} sub={sub} unit={unit ? "1 cell = 1 SM100" : undefined} accent={accent} delay={at} litOver={cols * rows > 4 ? 40 : 14} />
    </div>
  );
};

/** DeepSeek's own benchmark split: 4 GPUs prefill, 64 decode, then the README line. */
export const FourAndSixtyFour: SceneComponent = ({ start }) => {
  const r = rel(start);
  const q = useEnter(r(247.9), 18);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...column, gap: 44 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark name="deepseek" size={52} delay={r(238.5)} />
          <Kicker delay={r(238.7)}>DeepSeek's own benchmarks</Kicker>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 110 }}>
          <Pool cols={2} rows={2} label="4 GPUs" sub="prefill" at={r(242.0)} domainAt={r(245.3)} />
          <Pool cols={8} rows={8} label="64 GPUs" sub="decode" at={r(243.4)} domainAt={r(245.6)} accent={C.teal} />
        </div>
        <div
          style={{
            maxWidth: 1400,
            display: "flex",
            alignItems: "baseline",
            gap: 24,
            opacity: q,
            translate: `0px ${(1 - q) * 14}px`,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
            “most required engine functionality is <span style={{ color: C.neon }}>already implemented</span>”
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, whiteSpace: "nowrap" }}>
            — DeepInfer README
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The split is the gap between the pools, and it is not in the release. A KV
 * packet has to cross that gap for every request — which is where pieces one
 * and two turn out to be the same problem.
 */
export const Tangled: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const W = 1560;
  const H = 560;
  const gapL = 420;
  const gapR = 1040;
  const laneY = 300;
  const gap = useEnter(r(252.3), 16);
  const bridge = useEnter(r(256.6), 16);
  const tie = useEnter(r(261.9), 16);
  const period = 54;
  const t0 = r(257.4);
  const cyc = frame >= t0 ? ((frame - t0) % period) / (period - 14) : -1;
  const px = cyc >= 0 && cyc <= 1 ? interpolate(cyc, [0, 1], [gapL - 40, gapR - 60], { easing: EASE }) : -999;
  const po = cyc >= 0 && cyc <= 1 ? interpolate(cyc, [0, 0.1, 0.9, 1], [0, 1, 1, 0], clamp) : 0;

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative", width: W, height: H }}>
        <div style={{ position: "absolute", left: 40, top: laneY - 150 }}>
          <Pool cols={2} rows={2} label="prefill" sub="machine A" at={r(252.2)} domainAt={r(252.2)} unit={false} />
        </div>
        <div style={{ position: "absolute", right: 20, top: laneY - 250 }}>
          <Pool cols={8} rows={8} label="decode" sub="machine B" at={r(252.4)} domainAt={r(252.4)} accent={C.teal} unit={false} />
        </div>

        <div
          style={{
            position: "absolute",
            left: gapL,
            width: gapR - gapL - 60,
            top: 40,
            bottom: 40,
            borderRadius: 24,
            border: `3px dashed ${C.danger}aa`,
            background: "repeating-linear-gradient(135deg, transparent 0 18px, rgba(255,107,107,0.05) 18px 20px)",
            opacity: gap,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: gapL,
            width: gapR - gapL - 60,
            top: 70,
            ...column,
            gap: 8,
            opacity: gap,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>the split</span>
          <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.danger, textTransform: "uppercase" }}>
            not included
          </span>
        </div>

        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <line
            x1={gapL - 40}
            y1={laneY}
            x2={gapR + 70}
            y2={laneY}
            stroke={C.neon}
            strokeWidth={3}
            strokeDasharray="10 10"
            opacity={bridge * 0.7}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            left: gapL + (gapR - gapL - 60) / 2,
            top: laneY + 26,
            translate: "-50% 0px",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            color: C.neon,
            textTransform: "uppercase",
            opacity: bridge,
            whiteSpace: "nowrap",
          }}
        >
          KV cache transfer
        </div>
        <div
          style={{
            position: "absolute",
            left: px,
            top: laneY - 26,
            width: 100,
            height: 52,
            borderRadius: 10,
            background: C.teal,
            border: `2px solid ${C.neon}`,
            boxShadow: glow(C.neon, 1),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.white,
            opacity: po,
          }}
        >
          K V
        </div>

        <div
          style={{
            position: "absolute",
            left: gapL,
            width: gapR - gapL - 60,
            bottom: 70,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            opacity: tie,
            translate: `0px ${(1 - tie) * 12}px`,
          }}
        >
          <TieChip icon="database" label="piece 1" />
          <Icon name="link" size={40} color={C.danger} strokeWidth={2.2} />
          <TieChip icon="branch" label="piece 2" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const TieChip: React.FC<{ icon: "database" | "branch"; label: string }> = ({ icon, label }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: "10px 18px",
      borderRadius: 12,
      border: `2px dashed ${C.danger}`,
      background: C.bg,
      fontFamily: F.mono,
      fontSize: 22,
      color: C.white,
      letterSpacing: 2,
      textTransform: "uppercase",
    }}
  >
    <Icon name={icon} size={28} color={C.danger} />
    {label}
  </div>
);

/** The balancer that does ship: EPLB, evening out experts inside one copy. */
export const ExpertBalancer: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const copy = useEnter(r(266.4), 16);
  const ok = interpolate(frame, [r(267.4), r(268.0)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...column, gap: 50 }}>
        <PieceHeader n={3} label="Replica load balancing" icon="sliders" at={r(264.1)} />
        <div
          style={{
            position: "relative",
            padding: "60px 60px 40px",
            borderRadius: 28,
            border: `2px solid ${C.neon}88`,
            background: "rgba(42,50,58,0.35)",
            opacity: copy,
            translate: `0px ${(1 - copy) * 16}px`,
          }}
        >
          <div style={{ position: "absolute", top: 20, left: 40, display: "flex", alignItems: "center", gap: 14 }}>
            <Icon name="cpu" size={30} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
              one copy of the model
            </span>
          </div>
          <div
            style={{
              position: "absolute",
              top: 16,
              right: 40,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "6px 16px",
              borderRadius: 999,
              background: C.neon,
              color: C.bgDeep,
              fontFamily: F.bold,
              fontSize: 20,
              letterSpacing: 2,
              textTransform: "uppercase",
              opacity: ok,
            }}
          >
            <Icon name="check" size={22} color={C.bgDeep} strokeWidth={2.6} />
            EPLB · in the release
          </div>
          <LoadBalance
            loads={[3.4, 0.5, 1.6, 0.4, 2.2, 0.7, 1.0, 0.5]}
            to={[1, 1, 1, 1, 1, 1, 1, 1]}
            shiftAt={r(269.8)}
            shiftDuration={45}
            evenLabel="even share"
            label="expert load per GPU"
            width={1320}
            height={380}
            delay={r(266.6)}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Ten copies of the engine and no router in front of them. With the wires the
 * missing router would draw, the queues are even; take them away and the
 * copies are islands — one drowns while nine sit idle.
 */
export const TenIslands: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const W = 1600;
  const n = 10;
  const boxW = 128;
  const gap = 24;
  const rowW = n * boxW + (n - 1) * gap;
  const rowX = (W - rowW) / 2;
  const routerY = 110;
  const routerH = 124;
  const boxY = 560;
  const src = useEnter(r(274.6), 14);
  const router = useEnter(r(274.8), 16);
  const stages = useEnter(r(279.4), 14);
  const wires = interpolate(frame, [r(276.0), r(276.8), r(281.5), r(282.6)], [0, 1, 1, 0], clamp);
  const islands = useEnter(r(281.7), 16);
  const pile = interpolate(frame, [r(285.2), r(287.6)], [0, 1], { ...clamp, easing: EASE });
  const idle = useEnter(r(286.2), 14);

  const queue = (i: number) => {
    const even = 2 + ((i * 7) % 3 === 0 ? 1 : 0);
    const to = i === 0 ? 12 : 0;
    return Math.round(even + (to - even) * pile);
  };

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative", width: W, height: 760 }}>
        <div
          style={{
            position: "absolute",
            left: W / 2,
            top: 10,
            translate: "-50% 0px",
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "10px 26px",
            borderRadius: 999,
            border: `2px solid ${C.gray}88`,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.white,
            opacity: src,
          }}
        >
          <Icon name="users" size={30} color={C.neon} />
          requests
        </div>
        <svg width={W} height={760} style={{ position: "absolute", inset: 0 }}>
          <line x1={W / 2} y1={66} x2={W / 2} y2={routerY} stroke={C.gray} strokeWidth={2} strokeDasharray="6 8" opacity={src} />
          {Array.from({ length: n }).map((_, i) => (
            <line
              key={i}
              x1={W / 2}
              y1={routerY + routerH}
              x2={rowX + i * (boxW + gap) + boxW / 2}
              y2={boxY}
              stroke={C.gray}
              strokeWidth={2}
              strokeDasharray="6 8"
              opacity={wires * 0.8}
            />
          ))}
        </svg>

        <div
          style={{
            position: "absolute",
            left: W / 2 - 330,
            top: routerY,
            width: 660,
            height: routerH,
            borderRadius: 22,
            border: `3px dashed ${C.danger}`,
            background: "repeating-linear-gradient(135deg, transparent 0 16px, rgba(255,107,107,0.05) 16px 18px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 26,
            opacity: router,
          }}
        >
          <Icon name="sliders" size={46} color={C.danger} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>replica router</span>
            <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.danger, textTransform: "uppercase" }}>
              not included
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, opacity: stages }}>
            <Chip size={18} accent={C.gray}>
              prefill
            </Chip>
            <Chip size={18} accent={C.gray}>
              decode
            </Chip>
          </div>
        </div>

        {Array.from({ length: n }).map((_, i) => {
          const x = rowX + i * (boxW + gap);
          const q = queue(i);
          const hot = i === 0 ? pile : 0;
          const at = r(275.2) + i * 2;
          const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          return (
            <React.Fragment key={i}>
              {Array.from({ length: q }).map((__, k) => (
                <div
                  key={k}
                  style={{
                    position: "absolute",
                    left: x + 14,
                    top: boxY - 24 - k * 20,
                    width: boxW - 28,
                    height: 14,
                    borderRadius: 5,
                    background: mixHex(C.neon, C.danger, hot),
                    opacity: e * 0.9,
                  }}
                />
              ))}
              <div
                style={{
                  position: "absolute",
                  left: x,
                  top: boxY,
                  width: boxW,
                  height: 100,
                  borderRadius: 16,
                  border: `2px solid ${mixHex(mixHex(C.neon, C.gray, islands * 0.5), C.danger, hot)}`,
                  background: "rgba(42,50,58,0.75)",
                  boxShadow: hot > 0 ? glow(C.danger, hot) : islands > 0 ? `0 0 0 ${islands * 10}px rgba(15,138,131,0.12)` : undefined,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  opacity: e,
                  translate: `0px ${(1 - e) * 14}px`,
                }}
              >
                <Icon name="cpu" size={36} color={i === 0 && hot > 0.5 ? C.danger : C.neon} />
                <span style={{ fontFamily: F.mono, fontSize: 16, color: C.gray }}>copy {i + 1}</span>
              </div>
              {i > 0 ? (
                <div
                  style={{
                    position: "absolute",
                    left: x,
                    top: boxY + 116,
                    width: boxW,
                    textAlign: "center",
                    fontFamily: F.mono,
                    fontSize: 18,
                    letterSpacing: 2,
                    color: C.gray,
                    textTransform: "uppercase",
                    opacity: idle,
                  }}
                >
                  idle
                </div>
              ) : (
                <div
                  style={{
                    position: "absolute",
                    left: x - 20,
                    top: boxY + 116,
                    width: boxW + 40,
                    textAlign: "center",
                    fontFamily: F.mono,
                    fontSize: 18,
                    letterSpacing: 2,
                    color: C.danger,
                    textTransform: "uppercase",
                    opacity: idle,
                  }}
                >
                  queue
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
