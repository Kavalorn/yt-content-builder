import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, mixHex, textGlow } from "../../shared/theme";
import { DIR, LFM, LfmMark, QWEN, QwenMark } from "../components/models";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** One benchmark head to head, on the absolute 0–100 scale every row shares. */
const Duel: React.FC<{
  title: string;
  sub?: string;
  lfm: number;
  qwen: number;
  lead: 0 | 1 | null;
  gap?: string;
  at: number;
  gapAt?: number;
  stamp?: { label: string; at: number; color: string };
  node?: React.ReactNode;
}> = ({ title, sub, lfm, qwen, lead, gap, at, gapAt, stamp, node }) => {
  const frame = useCurrentFrame();
  const s = stamp ? interpolate(frame, [stamp.at, stamp.at + 12], [0, 1], { ...clamp, easing: EASE }) : 0;
  return (
    <div style={{ position: "relative" }}>
      <ScoreDuel
        title={title}
        sub={sub}
        entries={[
          { label: "LFM2.5", value: lfm, display: lfm.toFixed(2), accent: LFM, mark: <LfmMark size={46} />, at: at + 6 },
          { label: "Qwen3.6", value: qwen, display: qwen.toFixed(2), accent: QWEN, mark: <QwenMark size={46} />, at: at + 10 },
        ]}
        min={0}
        max={100}
        width={1560}
        barHeight={40}
        labelWidth={330}
        lead={lead}
        leadAt={at + 30}
        gap={gap ? { a: 0, b: 1, label: gap, at: gapAt ?? at + 34, color: lead === 1 ? QWEN : lead === 0 ? LFM : C.white } : undefined}
        delay={at}
        stagger={4}
      />
      {node ? <div style={{ position: "absolute", right: 0, top: 0 }}>{node}</div> : null}
      {stamp ? (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 4,
            padding: "8px 26px",
            borderRadius: 12,
            border: `2.5px solid ${stamp.color}`,
            background: C.bgDeep,
            fontFamily: F.bold,
            fontSize: 40,
            letterSpacing: 6,
            color: stamp.color,
            textShadow: textGlow(stamp.color, 0.6),
            boxShadow: glow(stamp.color, 0.6),
            opacity: s,
            translate: `0 ${(1 - s) * -14}px`,
          }}
        >
          {stamp.label}
        </div>
      ) : null}
    </div>
  );
};

/** "Liquid's own numbers" — who published the table, kept on screen. */
const SourceLine: React.FC<{ at: number }> = ({ at }) => (
  <Reveal delay={at} y={10}>
    <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3 }}>
      SOURCE · LIQUID AI RELEASE TABLE
    </span>
  </Reveal>
);

// ── 150.17 · Three clear wins ───────────────────────────────────
export const ClearWins: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingTop: 30 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Kicker delay={r(150.6)}>the scoreboard · head to head</Kicker>
          <SourceLine at={r(151.6)} />
        </div>
        <Duel title="AutomationBench" lfm={27.69} qwen={8.72} lead={0} gap="3.2×" at={r(154.0)} />
        <Duel title="LiveClaw" lfm={48.09} qwen={38.19} lead={0} gap="+9.9" at={r(158.6)} />
        <Duel title="ToolSandbox" lfm={80.71} qwen={75.02} lead={0} gap="+5.7" at={r(160.9)} />
      </div>
    </AbsoluteFill>
  );
};

// ── 165.61 · Two photo finishes ─────────────────────────────────
export const PhotoFinish: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const single = interpolate(frame, [r(171.4), r(172.2)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 70 }}>
        <Kicker delay={r(165.7)} accent={C.white}>
          photo finish
        </Kicker>
        <div style={{ position: "relative" }}>
          <Duel
            title="τ³-Bench Banking"
            sub="out of 100"
            lfm={8.04}
            qwen={7.63}
            lead={null}
            at={r(167.4)}
            stamp={{ label: "TIE", at: r(183.3), color: C.white }}
          />
          <div
            style={{
              position: "absolute",
              left: 330,
              top: 120,
              width: (1560 - 330 - 230) * 0.1,
              height: 136,
              borderRadius: 10,
              border: `2px dashed ${C.qwen}`,
              background: `${C.qwen}14`,
              opacity: single,
            }}
          >
            <span
              style={{
                position: "absolute",
                left: "100%",
                marginLeft: 16,
                top: "50%",
                translate: "0 -50%",
                whiteSpace: "nowrap",
                fontFamily: F.mono,
                fontSize: 26,
                color: C.qwen,
                letterSpacing: 2,
              }}
            >
              SINGLE DIGITS
            </span>
          </div>
        </div>
        <Duel
          title="BFCLv4"
          sub="Berkeley function calling"
          lfm={65.01}
          qwen={65.0}
          lead={null}
          gap="Δ 0.01"
          at={r(174.2)}
          gapAt={r(181.6)}
          stamp={{ label: "TIE", at: r(183.5), color: C.white }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── 187.37 · Where Qwen fights back ─────────────────────────────
export const QwenFightsBack: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingTop: 30 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <QwenMark size={46} delay={r(187.4)} />
          <Kicker delay={r(187.5)} accent={QWEN}>
            where Qwen leads
          </Kicker>
        </div>
        <Duel title="PinchBench" lfm={83.18} qwen={89.93} lead={1} gap="+6.8" at={r(189.2)} />
        <Duel title="WebArena Verified" sub="drives a real browser" lfm={26.75} qwen={37.62} lead={1} gap="+10.9" at={r(191.5)} />
        <Duel
          title="SWE-Bench Verified"
          sub="OpenCode harness"
          lfm={51.0}
          qwen={66.2}
          lead={1}
          gap="+15.2"
          at={r(198.0)}
          gapAt={r(204.6)}
          node={
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>REAL ISSUES</span>
              <Logo name="github" dir={DIR} size={58} plate delay={r(200.2)} />
            </div>
          }
        />
      </div>
    </AbsoluteFill>
  );
};

type Tile = { label: string; mix?: boolean };

const Group: React.FC<{
  count: string;
  label: string;
  color: string;
  tiles: Tile[];
  at: number;
  glowAt?: number;
  /** Tags tiles from index `from` on: the first "browsing", the rest "coding". */
  tag?: { from: number; at: number };
}> = ({ count, label, color, tiles, at, glowAt, tag }) => {
  const frame = useCurrentFrame();
  const g = glowAt === undefined ? 0 : interpolate(frame, [glowAt, glowAt + 16], [0, 1], clamp);
  const tagP = tag ? interpolate(frame, [tag.at, tag.at + 12], [0, 1], { ...clamp, easing: EASE }) : 0;
  return (
    <Reveal delay={at} y={24}>
      <div style={{ width: 520, display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <span style={{ fontFamily: F.bold, fontSize: 130, lineHeight: 1, color, textShadow: textGlow(color, 0.6 + g) }}>
            {count}
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 4, textTransform: "uppercase" }}>
            {label}
          </span>
        </div>
        {tiles.map((t, i) => (
          <div
            key={t.label}
            style={{
              position: "relative",
              padding: "24px 28px",
              borderRadius: 16,
              border: `1.5px solid ${color}`,
              background: t.mix
                ? `linear-gradient(90deg, ${LFM}30 0 50%, ${QWEN}30 50% 100%)`
                : `${color}${Math.round(30 + g * 26).toString(16)}`,
              boxShadow: glow(color, 0.3 + g * 0.6),
              fontFamily: F.bold,
              fontSize: 36,
              color: C.white,
              whiteSpace: "nowrap",
            }}
          >
            {t.label}
            {tag && i >= tag.from ? (
              <span
                style={{
                  position: "absolute",
                  right: 18,
                  top: "50%",
                  translate: "0 -50%",
                  fontFamily: F.mono,
                  fontSize: 20,
                  color,
                  letterSpacing: 2,
                  opacity: tagP,
                }}
              >
                {i === tag.from ? "BROWSING" : "CODING"}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </Reveal>
  );
};

// ── 207.35 · The honest summary ─────────────────────────────────
export const HonestSplit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const tieColor = mixHex(LFM, QWEN, 0.5);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 60 }}>
          <Group
            count="3"
            label="clear wins"
            color={LFM}
            at={r(207.6)}
            glowAt={r(214.4)}
            tiles={[{ label: "AutomationBench" }, { label: "LiveClaw" }, { label: "ToolSandbox" }]}
          />
          <Group
            count="2"
            label="ties"
            color={tieColor}
            at={r(209.4)}
            glowAt={r(214.4)}
            tiles={[
              { label: "τ³-Bench Banking", mix: true },
              { label: "BFCLv4", mix: true },
            ]}
          />
          <Group
            count="3"
            label="to Qwen"
            color={QWEN}
            at={r(211.2)}
            tiles={[{ label: "PinchBench" }, { label: "WebArena Verified" }, { label: "SWE-Bench Verified" }]}
            tag={{ from: 1, at: r(212.6) }}
          />
        </div>
        <Reveal delay={r(214.5)} y={14}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <LfmMark size={56} />
            <span style={{ fontFamily: F.mono, fontSize: 30, color: LFM, letterSpacing: 3 }}>
              2B ACTIVE · 24B TOTAL
            </span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

// ── 217.11 · Subscribe ──────────────────────────────────────────
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard pressAt={r(220.8)} delay={r(217.3)} />
    </AbsoluteFill>
  );
};
