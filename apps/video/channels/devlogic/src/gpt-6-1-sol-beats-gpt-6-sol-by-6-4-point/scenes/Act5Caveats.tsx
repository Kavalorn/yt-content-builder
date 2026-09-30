import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { DeltaScale } from "../../shared/DeltaScale";
import { FlowChain } from "../../shared/FlowChain";
import { HubSpokes } from "../../shared/HubSpokes";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";
import { EffortPicker } from "../components/EffortPicker";
import { ASTRA, MONEY, ModelTag, OLD, OPUS, OpenAIMark, SOL, Struck } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const col: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const caps: React.CSSProperties = {
  fontFamily: F.mono,
  fontSize: 24,
  letterSpacing: 3,
  textTransform: "uppercase",
  color: C.gray,
};

/** A panel with a caps label and a short stack of big lines. */
const Where: React.FC<{ label: string; lines: string[]; accent: string; delay: number }> = ({
  label,
  lines,
  accent,
  delay,
}) => (
  <Panel delay={delay} accent={accent} width={640} padding={44}>
    <div style={{ ...caps, marginBottom: 22 }}>{label}</div>
    {lines.map((l) => (
      <div key={l} style={{ fontFamily: F.bold, fontSize: 56, lineHeight: 1.25, color: C.white }}>
        {l}
      </div>
    ))}
  </Panel>
);

/** 294.01 — caveat one: every figure is the vendor's own, measured on its own setup. */
export const SelfReported: SceneComponent = ({ start }) => {
  const r = rel(start);
  const approx = useEnter(r(307.3), 12);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(298.1)}>
        <div style={{ ...col, gap: 30 }}>
          <Kicker delay={r(294.9)}>before you rewrite your stack</Kicker>
          <Title delay={r(295.5)} size={150} align="center">
            A few caveats
          </Title>
        </div>
      </Phase>

      <Phase from={r(298.1)} to={r(310.45) + 20}>
        <div style={{ ...col, gap: 56 }}>
          <ClaimCard
            delay={r(298.3)}
            width={1500}
            size={56}
            headline="Every number here is OpenAI’s own"
            source="OpenAI announcement"
            status="reported"
            statusAt={r(300.2)}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
            <Where label="evaluated in" lines={["research environment", "or the API"]} accent={OLD} delay={r(302.2)} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 110,
                color: MONEY,
                opacity: approx,
                translate: `0 ${(1 - approx) * 18}px`,
              }}
            >
              ≈
            </div>
            <Where label="what you use" lines={["ChatGPT", "Codex"]} accent={SOL} delay={r(308.4)} />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** 310.45 — caveat two: rivals' numbers are borrowed, and 6.4 is a distance. */
export const NotSideBySide: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(315.0)}>
        <div style={{ ...col, gap: 50 }}>
          <Kicker delay={r(310.6)}>competitor scores</Kicker>
          <div style={{ display: "flex", alignItems: "stretch", gap: 160 }}>
            <Panel delay={r(311.0)} accent={SOL} width={620} padding={44}>
              <div style={{ ...caps, marginBottom: 28 }}>OpenAI’s own runs</div>
              <div style={{ ...col, alignItems: "flex-start", gap: 26 }}>
                <ModelTag name="GPT-6.1 Sol" color={SOL} delay={r(311.2)} size={46} />
                <ModelTag name="GPT-6 Astra" color={ASTRA} delay={r(311.4)} size={46} />
              </div>
            </Panel>
            <Panel delay={r(312.2)} accent={OPUS} width={620} padding={44}>
              <div style={{ ...caps, marginBottom: 28 }}>public reports</div>
              <ModelTag name="Opus 5.5" sub="Anthropic" color={OPUS} mark="claude" delay={r(312.4)} size={46} />
            </Panel>
          </div>
          <Struck delay={r(313.3)} at={r(314.2)} size={64}>
            rerun side by side
          </Struck>
        </div>
      </Phase>

      <Phase from={r(315.0)} to={r(319.89) + 20}>
        <div style={{ ...col, gap: 50 }}>
          <Kicker delay={r(315.2)}>6.4 is</Kicker>
          <DeltaScale
            width={1560}
            stemLabel="not to scale"
            unitLabel="1 pt"
            entries={[
              { label: "GPT-6 Sol", sub: "its best score", offset: 0, accent: OLD, at: r(315.3) },
              { label: "GPT-6.1 Sol", sub: "new", offset: 6.4, accent: SOL, at: r(315.5) },
            ]}
            gaps={[{ a: 0, b: 1, label: "+6.4 pts", at: r(316.5) }]}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 70, minHeight: 90 }}>
            <Chip delay={r(316.6)} accent={SOL} solid size={34}>
              a gap between two scores
            </Chip>
            <Struck delay={r(318.1)} at={r(318.8)} size={54}>
              a score of its own
            </Struck>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** 319.89 — caveat three: how the factuality prompts were collected. */
export const WarningLabel: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 60 }}>
      <Reveal delay={r(320.0)} y={16}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <Icon name="shield" size={64} color={MONEY} />
          <Kicker accent={MONEY}>factuality test · warning label</Kicker>
        </div>
      </Reveal>
      <FlowChain
        accent={MONEY}
        nodeWidth={460}
        delays={[r(323.3), r(325.2), r(326.5)]}
        nodes={[
          { label: "a real conversation", sub: "earlier model" },
          { label: "user flags a mistake", sub: "already caught" },
          { label: "kept for the test", sub: "hard prompt" },
        ]}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 70, minHeight: 90 }}>
        <Chip delay={r(327.7)} accent={MONEY} solid size={36}>
          hard on purpose
        </Chip>
        <Struck delay={r(328.6)} at={r(329.6)} size={60}>
          everyday use
        </Struck>
      </div>
    </AbsoluteFill>
  );
};

/** 330.85 — every surface the model ships through, and the two that are not there yet. */
export const WhereToUse: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <OpenAIMark size={56} delay={r(331.0)} />
        <Kicker delay={r(331.1)}>where you can use it</Kicker>
      </div>
      <HubSpokes
        width={1720}
        height={820}
        cardWidth={460}
        delay={r(332.1)}
        hub={{ label: "GPT-6.1 Sol", accent: SOL }}
        spokes={[
          { label: "ChatGPT Work", sub: "Plus · Pro · Business · Enterprise · Edu", at: r(334.5) },
          { label: "Codex", sub: "same plans", at: r(339.3) },
          { label: "ChatGPT", sub: "regular chat", tag: "not yet", accent: C.danger, at: r(340.5) },
          { label: "API", sub: "developers", at: r(342.1) },
          { label: "Codex Ultrafast", sub: "up to 8× faster tokens", tag: "coming days", accent: MONEY, at: r(346.4) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** 351.39 — default to Sol on a lower effort; keep Astra for the hardest work. */
export const Takeaway: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 56 }}>
      <Kicker delay={r(351.5)}>the practical takeaway</Kicker>
      <div style={{ display: "flex", alignItems: "stretch", gap: 50 }}>
        <Panel delay={r(353.6)} accent={SOL} width={980} padding={48}>
          <div style={{ ...caps, marginBottom: 28 }}>coding agents · start here</div>
          <ModelTag name="GPT-6.1 Sol" color={SOL} delay={r(355.0)} size={58} glowing />
          <div style={{ height: 40 }} />
          <EffortPicker delay={r(355.4)} steps={[r(355.8), r(356.2)]} width={880} />
          <div style={{ height: 36 }} />
          <Chip delay={r(358.9)} accent={SOL} solid size={30}>
            already beats GPT-6 Sol’s best
          </Chip>
        </Panel>
        <Panel delay={r(360.8)} accent={ASTRA} width={640} padding={48}>
          <div style={{ ...caps, marginBottom: 28 }}>keep for</div>
          <ModelTag name="GPT-6 Astra" color={ASTRA} delay={r(361.0)} size={58} />
          <div style={{ height: 50 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Icon name="target" size={60} color={ASTRA} />
            <span style={{ fontFamily: F.bold, fontSize: 52, lineHeight: 1.2, color: C.white }}>
              the genuinely
              <br />
              hardest problems
            </span>
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/** One gap between the cheaper model and the flagship, drawn as a span between their two marks. */
const GapRow: React.FC<{
  label: string;
  from: number;
  to?: number;
  shrinkAt?: number;
  at: number;
  verdict: string;
  verdictAt: number;
  verdictColor: string;
  lit?: number;
}> = ({ label, from, to, shrinkAt, at, verdict, verdictAt, verdictColor, lit = 1 }) => {
  const frame = useCurrentFrame();
  const e = useEnter(at, 14);
  const sAt = shrinkAt ?? at;
  const w = interpolate(frame, [sAt, sAt + 36], [from, to ?? from], { ...clamp, easing: EASE });
  const v = useEnter(verdictAt, 12);
  const dot = (color: string, name: string) => (
    <div style={{ ...col, gap: 12, width: 150 }}>
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          background: color,
          boxShadow: glow(color, 0.8 * lit),
        }}
      />
      <span style={{ fontFamily: F.bold, fontSize: 30, color, whiteSpace: "nowrap" }}>{name}</span>
    </div>
  );
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 40,
        width: 1700,
        opacity: e * (0.45 + 0.55 * lit),
        translate: `0 ${(1 - e) * 20}px`,
      }}
    >
      <span style={{ ...caps, fontSize: 30, width: 260 }}>{label}</span>
      <div style={{ flex: 1, display: "flex", alignItems: "flex-start", justifyContent: "center" }}>
        {dot(SOL, "Sol")}
        <div
          style={{
            width: w,
            height: 16,
            marginTop: 12,
            borderRadius: 8,
            background: `linear-gradient(90deg, ${SOL}, ${ASTRA})`,
            boxShadow: glow(ASTRA, 0.4 * lit),
          }}
        />
        {dot(ASTRA, "Astra")}
      </div>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 50,
          color: verdictColor,
          width: 330,
          opacity: v,
          whiteSpace: "nowrap",
        }}
      >
        {verdict}
      </span>
    </div>
  );
};

/** 363.31 — the closing line: one gap closed, the other did not move. */
export const TwoGaps: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const priceLit = interpolate(frame, [r(367.6), r(368.0)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 110 }}>
      <GapRow
        label="quality gap"
        from={820}
        to={90}
        shrinkAt={r(365.4)}
        at={r(363.5)}
        verdict="a lot smaller"
        verdictAt={r(366.6)}
        verdictColor={SOL}
      />
      <GapRow
        label="price gap"
        from={820}
        at={r(363.9)}
        verdict="≈ 5×"
        verdictAt={r(367.7)}
        verdictColor={MONEY}
        lit={priceLit}
      />
    </AbsoluteFill>
  );
};
