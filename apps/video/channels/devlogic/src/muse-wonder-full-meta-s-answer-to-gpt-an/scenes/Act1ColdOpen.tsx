import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ClaimCard } from "../../shared/ClaimCard";
import { CodeBlock } from "../../shared/CodeBlock";
import { EnduranceTrack } from "../../shared/EnduranceTrack";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StackRebuild } from "../../shared/StackRebuild";
import { TierBoard } from "../../shared/TierBoard";
import { Highlight, Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ClaudeLogo, GptMark, MetaLogo } from "../components/Marks";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The five layers every frontier lab owns; the order the rebuild lands in. */
const STACK = [
  { label: "Product" },
  { label: "Post-training" },
  { label: "Pretraining" },
  { label: "Data" },
  { label: "Compute" },
];

const LOOP = ["requirements", "edit across repo", "run tests", "fail", "revise"];

/** Mono caption with a strike line that lands on `at` — "not this one". */
const Struck: React.FC<{ children: React.ReactNode; at: number; size?: number }> = ({ children, at, size = 26 }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        fontFamily: F.mono,
        fontSize: size,
        letterSpacing: 4,
        color: s > 0.5 ? C.gray : C.white,
      }}
    >
      {children}
      <span
        style={{
          position: "absolute",
          left: -6,
          right: -6,
          top: "52%",
          height: 4,
          borderRadius: 2,
          background: C.danger,
          scale: `${s} 1`,
          transformOrigin: "left center",
        }}
      />
    </span>
  );
};

/** One developer tool as a tile with a price tag — "what you already pay for". */
const ToolTile: React.FC<{ glyph: string; label: string; delay: number }> = ({ glyph, label, delay }) => (
  <Reveal delay={delay} y={24}>
    <div
      style={{
        width: 300,
        height: 190,
        borderRadius: 20,
        background: `${C.panel}CC`,
        border: `1px solid ${C.gray}44`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
        position: "relative",
      }}
    >
      <span style={{ fontFamily: F.mono, fontSize: 64, color: C.white }}>{glyph}</span>
      <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.gray }}>{label}</span>
      <div
        style={{
          position: "absolute",
          top: -18,
          right: -18,
          width: 50,
          height: 50,
          borderRadius: 25,
          background: C.bg,
          border: `2px solid ${C.neon}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: glow(C.neon, 0.5),
        }}
      >
        <Icon name="dollar" size={26} color={C.neon} />
      </div>
    </div>
  </Reveal>
);

// ── 0.00 · Fourteen months ago, Meta tore it all down ────────────
export const Teardown: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const months = Math.round(interpolate(frame, [r(0.9), r(2.3)], [0, 14], { ...clamp, easing: EASE }));

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 150 }}>
      <StackRebuild
        layers={STACK}
        collapseAt={r(2.4)}
        rebuildAt={r(4.4)}
        rebuildEvery={6}
        oldTag="META AI · BEFORE"
        newTag="FROM FIRST PRINCIPLES"
        width={720}
        slabHeight={92}
      />

      <div style={{ width: 640, display: "flex", flexDirection: "column", gap: 26 }}>
        <MetaLogo size={104} delay={r(0.66)} style={{ alignItems: "flex-start" }} />
        <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
          <span
            style={{
              fontFamily: F.display,
              fontSize: 280,
              lineHeight: 0.9,
              color: C.white,
              textShadow: textGlow(C.neon, 0.9),
            }}
          >
            {months}
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 46, letterSpacing: 8, color: C.neon }}>MONTHS</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {Array.from({ length: 14 }).map((_, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                height: 40,
                borderRadius: 6,
                background: i < months ? C.neon : `${C.panel}CC`,
                boxShadow: i < months ? glow(C.neon, 0.4) : "none",
                border: `1px solid ${C.gray}33`,
              }}
            />
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray }}>
          <span>TEARDOWN</span>
          <span>RELEASE</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 7.34 · Muse Wonder Full, Prometheus, superintelligence ──────
export const WonderFull: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const END = r(24.24) + 30;
  const lift = interpolate(frame, [r(17.76), r(18.5)], [200, 0], { ...clamp, easing: EASE });
  const dim = interpolate(frame, [r(17.76), r(18.5)], [1, 0.32], clamp);
  const sweep = interpolate(frame, [r(10.2), r(12.4)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(13.88)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
          <MetaLogo size={92} delay={r(7.5)} />
          <Title size={156} delay={r(7.8)}>
            Muse <Highlight delay={r(9.0)}>Wonder Full</Highlight>
          </Title>

          <Panel delay={r(10.1)} width={1240} padding={36} accent={C.teal}>
            <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(16, 22px)", gap: 8 }}>
                {Array.from({ length: 64 }).map((_, i) => {
                  const on = (i % 16) / 16 < sweep;
                  return (
                    <div
                      key={i}
                      style={{
                        width: 22,
                        height: 38,
                        borderRadius: 3,
                        background: on ? `${C.neon}${i % 3 === 0 ? "FF" : "88"}` : `${C.gray}22`,
                        boxShadow: on && i % 3 === 0 ? glow(C.neon, 0.3) : "none",
                      }}
                    />
                  );
                })}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 4, color: C.gray }}>TRAINED AT</span>
                <span style={{ fontFamily: F.bold, fontSize: 58, color: C.white }}>Prometheus</span>
                <Reveal delay={r(11.7)} y={12}>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "8px 20px",
                      borderRadius: 999,
                      border: `1px solid ${C.neon}88`,
                      background: `${C.neon}14`,
                    }}
                  >
                    <Icon name="bolt" size={28} color={C.neon} />
                    <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 3, color: C.neon }}>GIGAWATT-SCALE</span>
                  </div>
                </Reveal>
              </div>
            </div>
          </Panel>
        </div>
      </Phase>

      <Phase from={r(13.88)} to={END}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 28,
              translate: `0px ${lift}px`,
              opacity: dim,
            }}
          >
            <Reveal delay={r(14.0)} y={20}>
              <div
                style={{
                  maxWidth: 1500,
                  textAlign: "center",
                  fontFamily: F.bold,
                  fontSize: 84,
                  lineHeight: 1.12,
                  color: C.white,
                }}
              >
                “A major leap toward <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>personal superintelligence</span>”
              </div>
            </Reveal>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <MetaLogo size={46} delay={r(14.3)} />
              <Reveal delay={r(14.3)} y={8}>
                <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 4, color: C.gray }}>META · RELEASE</span>
              </Reveal>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <Reveal delay={r(17.9)} y={24}>
              <ClaimCard
                source="THE LINE FOR DEVELOPERS"
                headline="Frontier coding performance"
                redacted
                revealAt={r(60)}
                width={640}
                size={40}
              />
            </Reveal>
            <Reveal delay={r(20.6)} y={0} x={-30}>
              <span style={{ fontFamily: F.mono, fontSize: 64, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>→</span>
            </Reveal>
            <div style={{ display: "flex", gap: 30 }}>
              <ToolTile glyph=">_" label="terminal agent" delay={r(21.0)} />
              <ToolTile glyph="</>" label="IDE assistant" delay={r(21.3)} />
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 24.24 · Frontier. Not catching up. Not almost there. ─────────
export const FrontierTier: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 44 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Reveal delay={r(24.3)} y={18}>
          <div style={{ fontFamily: F.bold, fontSize: 76, color: C.white, textAlign: "center" }}>
            “<span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>Frontier</span> coding performance”
          </div>
        </Reveal>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <MetaLogo size={38} delay={r(24.6)} />
          <Reveal delay={r(24.6)} y={8}>
            <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.gray }}>META · RELEASE</span>
          </Reveal>
        </div>
      </div>

      <TierBoard
        width={1560}
        rowHeight={166}
        labelWidth={440}
        slotWidth={270}
        tiers={[
          { label: "Frontier", at: r(24.9), litAt: r(28.44) },
          { label: "Almost there", at: r(25.1), struckAt: r(27.06) },
          { label: "Catching up", at: r(25.3), struckAt: r(26.02) },
        ]}
        occupants={[
          { tier: 0, slot: 0, at: r(29.0), node: <GptMark size={78} delay={r(29.0)} />, label: "GPT" },
          { tier: 0, slot: 1, at: r(29.6), node: <ClaudeLogo size={78} delay={r(29.6)} />, label: "Claude" },
          {
            tier: 0,
            slot: 2,
            at: r(28.6),
            claimed: true,
            node: <MetaLogo size={78} delay={r(28.6)} />,
            label: "Muse Wonder Full",
          },
          {
            tier: 0,
            slot: 3,
            at: r(31.2),
            node: (
              <div
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: 14,
                  background: C.bgDeep,
                  border: `2px solid ${C.gray}88`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: C.neon,
                }}
              >
                &gt;_
              </div>
            ),
            label: "your terminal",
          },
        ]}
      />
    </AbsoluteFill>
  );
};

// ── 33.42 · Not a bug fix: SWE-Marathon ─────────────────────────
export const Marathon: SceneComponent = ({ start }) => {
  const r = rel(start);
  const END = r(53.78) + 30;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(36.8)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <MetaLogo size={60} delay={r(33.5)} />
            <Kicker delay={r(33.6)}>The test Meta leans on</Kicker>
          </div>
          <Struck at={r(35.3)} size={34}>
            QUICK BUG FIX
          </Struck>
          <CodeBlock
            title="auth.ts"
            delay={r(33.9)}
            markAt={r(34.6)}
            width={900}
            size={34}
            lines={[
              { text: "if (user = null) return;", mark: "bad" },
              { text: "if (user === null) return;", mark: "good", note: "done" },
            ]}
          />
        </div>
      </Phase>

      <Phase from={r(36.8)} to={END}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <Kicker delay={r(36.9)}>Benchmark</Kicker>
              <Title size={124} delay={r(37.0)} align="left">
                SWE-<Highlight delay={r(37.6)}>Marathon</Highlight>
              </Title>
            </div>
            <Reveal delay={r(43.6)} y={16}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  padding: "16px 28px",
                  borderRadius: 16,
                  border: `1px solid ${C.gray}44`,
                  background: `${C.panel}AA`,
                }}
              >
                <span style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>fn()</span>
                <Icon name="check" size={30} color={C.gray} />
                <Struck at={r(44.4)} size={24}>
                  ONE FUNCTION
                </Struck>
              </div>
            </Reveal>
          </div>

          <EnduranceTrack
            delay={r(38.4)}
            runners={[{ label: "Agent", sub: "ONE PROJECT", at: r(38.4) }]}
            laps={6}
            cycle={LOOP}
            runAt={r(45.48)}
            runOver={30 * 15}
            width={1680}
            labelWidth={260}
            laneHeight={110}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 53.78 · Where agents fall apart — and Meta's claim ──────────
export const OutOfBreath: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 60 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, height: 80 }}>
        <MetaLogo size={60} delay={r(57.1)} />
        <Reveal delay={r(57.2)} y={10}>
          <div
            style={{
              padding: "12px 26px",
              borderRadius: 999,
              border: `2px dashed ${C.neon}`,
              fontFamily: F.mono,
              fontSize: 28,
              letterSpacing: 4,
              color: C.neon,
            }}
          >
            META&apos;S CLAIM
          </div>
        </Reveal>
      </div>

      <EnduranceTrack
        delay={0}
        runners={[
          { label: "Agent A", sub: "TYPICAL", accent: C.white, dropAt: 0.34 },
          { label: "Agent B", sub: "TYPICAL", accent: C.teal, dropAt: 0.57 },
          { label: "Muse Wonder Full", sub: "CLAIMED", accent: C.neon, claimed: true, at: r(54.2) },
        ]}
        laps={6}
        runAt={r(54.0)}
        runOver={r(61.7) - r(54.0)}
        width={1720}
        labelWidth={380}
        laneHeight={120}
      />
    </AbsoluteFill>
  );
};

const AGENDA: { icon: IconName | "meta"; title: string; at: number }[] = [
  { icon: "meta", title: "The evidence", at: 64.2 },
  { icon: "eye", title: "The catch", at: 66.1 },
  { icon: "clock", title: "Monday morning", at: 67.6 },
];

// ── 62.94 · Is it backed up? Three questions ────────────────────
export const TakeItApart: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const spread = interpolate(frame, [r(69.68), r(70.4)], [28, 90], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 70 }}>
      <ClaimCard
        source="META · RELEASE"
        headline="Frontier coding performance"
        status="rumor"
        statusLabel="backed up?"
        statusAt={r(63.2)}
        delay={r(63.0)}
        width={1180}
        size={62}
      />

      <div style={{ display: "flex", gap: spread }}>
        {AGENDA.map((a, i) => (
          <FeatureCard
            key={a.title}
            delay={r(a.at)}
            width={460}
            height={230}
            active={frame >= r(69.68)}
            icon={
              a.icon === "meta" ? (
                <MetaLogo size={60} delay={r(a.at)} />
              ) : (
                <Icon name={a.icon} size={56} color={C.neon} />
              )
            }
            title={a.title}
            sub={<span style={{ fontFamily: F.mono, letterSpacing: 3 }}>{`0${i + 1}`}</span>}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
