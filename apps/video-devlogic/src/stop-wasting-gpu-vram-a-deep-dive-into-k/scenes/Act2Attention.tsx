import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { AttentionMatrix } from "../components/AttentionMatrix";
import { rel, type SceneComponent } from "../timeline";

const SENTENCE = ["The", "cat", "sat", "on", "the", "mat"];

/** Word row with arcs from the newest token back to the ones before it. */
const TokenArcs: React.FC<{ delay: number; words: string[] }> = ({ delay, words }) => {
  const frame = useCurrentFrame();
  const cellW = 190;
  const width = cellW * words.length;
  const arcTop = 96;

  return (
    <div style={{ width, position: "relative", height: arcTop + 84 }}>
      <svg
        width={width}
        height={arcTop}
        viewBox={`0 0 ${width} ${arcTop}`}
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        {words.slice(0, -1).map((_, i) => {
          const at = delay + 14 + i * 8;
          const p = interpolate(frame, [at, at + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (p <= 0) return null;
          const x1 = cellW * (words.length - 1) + cellW / 2;
          const x2 = cellW * i + cellW / 2;
          const lift = arcTop - 12 - i * 10;
          return (
            <path
              key={i}
              d={`M ${x1} ${arcTop - 4} C ${x1} ${arcTop - lift}, ${x2} ${arcTop - lift}, ${x2} ${arcTop - 4}`}
              stroke={C.neon}
              strokeWidth={1.8}
              fill="none"
              opacity={p * 0.65}
            />
          );
        })}
      </svg>

      <div style={{ position: "absolute", top: arcTop, left: 0, display: "flex" }}>
        {words.map((w, i) => {
          const at = delay + i * 4;
          const p = interpolate(frame, [at, at + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const newest = i === words.length - 1;
          return (
            <div
              key={w}
              style={{
                width: cellW,
                display: "flex",
                justifyContent: "center",
                opacity: p,
                transform: `translateY(${(1 - p) * 12}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: newest ? C.white : C.gray,
                  padding: "16px 24px",
                  borderRadius: 10,
                  border: `1px solid ${newest ? C.neon : "rgba(160,170,178,0.3)"}`,
                  background: newest ? `${C.neon}22` : "rgba(42,50,58,0.4)",
                  boxShadow: newest ? glow(C.neon, 0.5) : "none",
                }}
              >
                {w}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Per-token K and V cells, either re-fired on every step or held still. */
const KvRows: React.FC<{
  delay: number;
  cells?: number;
  steps?: number;
  every?: number;
  frozen?: boolean;
  title: string;
}> = ({ delay, cells = 7, steps = 3, every = 46, frozen = false, title }) => {
  const frame = useCurrentFrame();
  const step = Math.max(0, Math.min(steps - 1, Math.floor((frame - delay) / every)));
  const eventAt = delay + step * every;
  const pulse = interpolate(frame, [eventAt, eventAt + 4, eventAt + 16], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const grown = Math.min(cells, 4 + step);

  return (
    <div>
      <Mono delay={delay} size={22} color={C.gray}>
        {title}
      </Mono>
      <div style={{ height: 18 }} />
      {["K", "V"].map((rowLabel) => (
        <div key={rowLabel} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, width: 30 }}>{rowLabel}</div>
          {Array.from({ length: grown }, (_, i) => {
            const isNew = i === grown - 1;
            const hot = frozen ? (isNew ? pulse : 0) : pulse;
            const tone = frozen && !isNew ? C.teal : hot > 0 && !frozen ? C.danger : C.neon;
            return (
              <div
                key={i}
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 8,
                  border: `1px solid ${tone}${hot > 0 ? "" : "77"}`,
                  background: `${tone}${hot > 0 ? "44" : "1C"}`,
                  boxShadow: hot > 0 ? glow(tone, hot * 0.7) : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {frozen && !isNew ? <Icon name="lock" size={22} color={C.teal} /> : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** Where self attention sits inside the block, before it gets taken apart. */
export const Refresher: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 200px" }}>
      <Reveal delay={r(78.4)} y={18}>
        <Kicker delay={0}>Inside one transformer block</Kicker>
      </Reveal>
      <div style={{ height: 36 }} />
      <StageRail
        stages={[
          { label: "Token embeddings" },
          { label: "Self attention", sub: "where the cost lives" },
          { label: "Feed forward" },
          { label: "Next-token probabilities" },
        ]}
        delay={r(78.9)}
        stagger={16}
        active={1}
        activeAt={r(82.6)}
        width={1380}
        size={38}
      />
    </AbsoluteFill>
  );
};

/** Relationship first, then the three vectors that encode it. */
export const ThreeVectors: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 90px" }}>
      <TokenArcs delay={r(87.2)} words={SENTENCE} />

      <div style={{ height: 34 }} />

      <div style={{ display: "flex", gap: 32 }}>
        <FeatureCard
          icon={<Icon name="target" size={40} color={C.neon} />}
          title="Query"
          value="Q"
          sub="what this token is asking for"
          delay={r(92.5)}
          width={400}
        />
        <FeatureCard
          icon={<Icon name="fingerprint" size={40} color={C.qwen} />}
          title="Key"
          value="K"
          sub="how a token advertises itself"
          accent={C.qwen}
          delay={r(93.6)}
          width={400}
        />
        <FeatureCard
          icon={<Icon name="layers" size={40} color={C.minimax} />}
          title="Value"
          value="V"
          sub="what it hands over when matched"
          accent={C.minimax}
          delay={r(94.7)}
          width={400}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The filing-cabinet metaphor, drawn: query card, folder tabs, one document. */
export const FilingCabinet: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const folders = ["cat", "sat", "mat"];
  const openP = interpolate(frame, [r(105.6), r(106.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 120px" }}>
      <Reveal delay={r(98.1)} y={18}>
        <Sub delay={0} size={32} color={C.gray}>
          One filing cabinet, three roles
        </Sub>
      </Reveal>

      <div style={{ height: 44 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        {/* Query — the request card */}
        <Reveal delay={r(100.9)} y={20}>
          <div
            style={{
              width: 300,
              padding: "30px 28px",
              borderRadius: 14,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}18`,
              boxShadow: glow(C.neon, 0.6),
            }}
          >
            <Icon name="target" size={38} color={C.neon} />
            <div style={{ height: 14 }} />
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Query</div>
            <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, marginTop: 8 }}>
              the request
            </div>
          </div>
        </Reveal>

        {/* Keys — the folder tabs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {folders.map((f, i) => {
            const at = r(103.4) + i * 9;
            const p = interpolate(frame, [at, at + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            const hit = i === folders.length - 1;
            return (
              <div
                key={f}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  opacity: p,
                  transform: `translateX(${(1 - p) * -20}px)`,
                }}
              >
                <div
                  style={{
                    width: 260,
                    height: 74,
                    borderRadius: "10px 10px 4px 4px",
                    border: `1px solid ${hit && openP > 0 ? C.qwen : `${C.qwen}66`}`,
                    background: `${C.qwen}${hit && openP > 0 ? "2E" : "12"}`,
                    display: "flex",
                    alignItems: "center",
                    paddingLeft: 22,
                    gap: 14,
                    boxShadow: hit && openP > 0 ? glow(C.qwen, 0.6) : "none",
                  }}
                >
                  <Icon name="fingerprint" size={26} color={C.qwen} />
                  <span style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>{f}</span>
                </div>
              </div>
            );
          })}
          <Mono delay={r(103.6)} size={22} color={C.gray}>
            keys · the labels
          </Mono>
        </div>

        {/* Value — the document that comes out */}
        <div
          style={{
            width: 320,
            opacity: openP,
            transform: `translateY(${(1 - openP) * 24}px)`,
          }}
        >
          <Panel delay={0} accent={C.minimax} padding={28}>
            <Icon name="layers" size={34} color={C.minimax} />
            <div style={{ height: 16 }} />
            {[0.95, 0.8, 0.9, 0.55].map((w, i) => (
              <div
                key={i}
                style={{
                  height: 12,
                  width: `${w * 100}%`,
                  borderRadius: 6,
                  background: `${C.minimax}55`,
                  marginBottom: 12,
                }}
              />
            ))}
            <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, marginTop: 10 }}>
              Value
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 22, color: C.gray }}>
              the contents
            </div>
          </Panel>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Q·Kᵀ over the causal grid, one row lit, then the multiply by V. */
export const AttentionScores: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 100px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <AttentionMatrix
          n={6}
          label="query × key"
          delay={r(109.2)}
          litRow={5}
          litAt={r(116.4)}
          cell={72}
        />

        <div style={{ width: 520 }}>
          <Reveal delay={r(116.4)} y={20}>
            <Title size={48} align="left">
              How much focus
            </Title>
            <div style={{ height: 12 }} />
            <Sub delay={0} size={28} color={C.gray} align="left">
              one row of weights, summing to one
            </Sub>
          </Reveal>

          <div style={{ height: 44 }} />

          <Reveal delay={r(123.8)} y={20}>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 34,
                color: C.white,
                padding: "24px 26px",
                borderRadius: 12,
                border: `1px solid ${C.neon}66`,
                background: "rgba(42,50,58,0.5)",
                textShadow: textGlow(C.neon, 0.5),
              }}
            >
              softmax(Q·Kᵀ) × V
            </div>
          </Reveal>
        </div>
      </div>

      <div style={{ height: 54 }} />

      <FlowChain
        nodes={[
          { label: "Q of new token" },
          { label: "K of every token" },
          { label: "scores" },
          { label: "V weighted sum", accent: C.minimax },
        ]}
        delay={r(124.6)}
        stagger={12}
        nodeWidth={280}
        compact
      />
    </AbsoluteFill>
  );
};

/** What a naive implementation does on every single step. */
export const FromScratch: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 140px" }}>
      <Reveal delay={r(131.1)} y={18}>
        <Kicker delay={0} accent={C.danger}>
          Naive decoding
        </Kicker>
      </Reveal>

      <div style={{ height: 40 }} />

      <KvRows delay={r(135.8)} title="every step · whole sequence recomputed" steps={4} every={54} />

      <div style={{ height: 30 }} />

      <Reveal delay={r(141.5)} y={18}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="bolt" size={34} color={C.danger} />
          <span style={{ fontFamily: F.bold, fontSize: 38, color: C.danger, textShadow: textGlow(C.danger, 0.8) }}>
            the same numbers, again and again
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The observation the cache is built on: past K and V are constants. */
export const NeverChange: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const stamp = interpolate(frame, [r(155.3), r(156.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 90px" }}>
      <SplitCompare
        delay={r(145.2)}
        centerGlyph={<Icon name="cross" size={40} color={C.gray} />}
        left={
          <div>
            <KvRows delay={r(145.4)} title="recomputed" steps={4} every={46} cells={6} />
          </div>
        }
        right={
          <div>
            <KvRows delay={r(148.3)} title="unchanged since it was written" steps={4} every={46} cells={6} frozen />
          </div>
        }
      />

      <div style={{ height: 40 }} />

      <div
        style={{
          alignSelf: "center",
          opacity: stamp,
          transform: `translateY(${(1 - stamp) * 18}px)`,
          padding: "20px 40px",
          borderRadius: 999,
          border: `1px solid ${C.danger}`,
          background: `${C.danger}1A`,
          boxShadow: glow(C.danger, 0.5),
          fontFamily: F.bold,
          fontSize: 40,
          color: C.white,
        }}
      >
        recomputing a constant
      </div>
    </AbsoluteFill>
  );
};
