import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Icon, type IconName } from "../../shared/Icons";
import { LatencyChain } from "../../shared/LatencyChain";
import { Panel } from "../../shared/Panel";
import { RaceLanes } from "../../shared/RaceLanes";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker, Mono, Title } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { Mark } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ─────────────────────────────────────────────────────────────────────────────
// 152.70 — 14× in a spreadsheet; in a product, usable or broken.
// ─────────────────────────────────────────────────────────────────────────────
const SHEET = [
  ["", "Quality", "Speed", "Cost"],
  ["Decision-1", "competitive", "14×", "1/200"],
  ["GPT-6 Sol", "baseline", "1×", "1×"],
];

const Spinner: React.FC<{ size?: number; color?: string }> = ({ size = 90, color = C.qwen }) => {
  const frame = useCurrentFrame();
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ rotate: `${frame * 9}deg` }}>
      <circle cx={20} cy={20} r={16} fill="none" stroke={`${color}33`} strokeWidth={4} />
      <circle
        cx={20}
        cy={20}
        r={16}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray="30 100"
      />
    </svg>
  );
};

export const UsableOrBroken: SceneComponent = ({ start }) => {
  const r = rel(start);
  const product = r(156.46);
  return (
    <AbsoluteFill>
      <Phase from={0} to={product + 6}>
        <Reveal delay={2} y={20}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "60px 300px 300px 300px 300px",
              borderRadius: 16,
              overflow: "hidden",
              border: `1px solid ${C.gray}44`,
              background: "rgba(26,30,35,0.92)",
            }}
          >
            {["", "A", "B", "C", "D"].map((h, i) => (
              <div
                key={`h${i}`}
                style={{
                  height: 46,
                  background: C.panel,
                  borderRight: `1px solid ${C.gray}22`,
                  fontFamily: F.mono,
                  fontSize: 20,
                  color: C.gray,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {h}
              </div>
            ))}
            {SHEET.map((row, ri) => (
              <React.Fragment key={ri}>
                <div
                  style={{
                    height: 96,
                    background: C.panel,
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: C.gray,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderTop: `1px solid ${C.gray}22`,
                  }}
                >
                  {ri + 1}
                </div>
                {row.map((cell, ci) => {
                  const hot = ri === 1 && ci === 2;
                  return (
                    <div
                      key={ci}
                      style={{
                        height: 96,
                        boxSizing: "border-box",
                        padding: "0 26px",
                        display: "flex",
                        alignItems: "center",
                        borderTop: `1px solid ${C.gray}22`,
                        borderRight: `1px solid ${C.gray}22`,
                        outline: hot ? `3px solid ${C.neon}` : "none",
                        outlineOffset: -3,
                        background: hot ? `${C.neon}14` : "transparent",
                        fontFamily: ri === 0 || ci === 0 ? F.bold : F.mono,
                        fontSize: hot ? 52 : 32,
                        color: hot ? C.neon : ri === 0 ? C.gray : C.white,
                        textShadow: hot ? textGlow(C.neon) : "none",
                      }}
                    >
                      {cell}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </Reveal>
      </Phase>

      <Phase from={product} to={r(159.72)}>
        <div style={{ display: "flex", gap: 60 }}>
          {[
            { title: "Decision-1", fast: true },
            { title: "Slow model", fast: false },
          ].map(({ title, fast }, i) => (
            <div key={title} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
              <AppWindow
                title={title}
                width={720}
                height={440}
                delay={product + 2 + i * 5}
                accent={fast ? C.neon : C.qwen}
              >
                <div
                  style={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 24,
                  }}
                >
                  {fast ? (
                    <Reveal delay={product + 8} y={10}>
                      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                        <Icon name="check" size={64} color={C.neon} strokeWidth={2.4} />
                        <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Routed</span>
                      </div>
                    </Reveal>
                  ) : (
                    <>
                      <Spinner />
                      <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>waiting…</span>
                    </>
                  )}
                </div>
              </AppWindow>
              <Reveal delay={product + 14 + i * 6} y={12}>
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 46,
                    color: fast ? C.neon : C.danger,
                    textShadow: textGlow(fast ? C.neon : C.danger, 0.6),
                  }}
                >
                  {fast ? "usable" : "broken"}
                </span>
              </Reveal>
            </div>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 159.72 — +100 ms on each of 20 sequential decisions = +2 s per workflow.
// ─────────────────────────────────────────────────────────────────────────────
export const TwentyDecisions: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Mark name="microsoft" size={52} delay={2} />
        <Kicker delay={4}>Microsoft's example</Kicker>
      </div>
      <Mono size={24} delay={r(162.4)} style={{ letterSpacing: 4, textTransform: "uppercase" }}>
        20 decisions, one after another
      </Mono>
      <LatencyChain
        steps={20}
        stepCost={0.1}
        stepLabel="+100 ms"
        totalLabel="workflow"
        runAt={r(163.0)}
        every={7}
        ghosts={3}
        ghostsAt={r(169.4)}
        width={1600}
        delay={r(162.2)}
      />
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 171.54 — Median latency ~35× vs GPT-6 Sol; 36 benchmarks, top accuracy,
// fastest, 2.5× ahead of the runner-up.
// ─────────────────────────────────────────────────────────────────────────────
const BenchTiles: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(9, 56px)", gap: 10 }}>
      {Array.from({ length: 36 }, (_, i) => {
        const on = interpolate(frame, [at + i * 0.8, at + i * 0.8 + 6], [0, 1], clamp);
        return (
          <div
            key={i}
            style={{
              height: 56,
              borderRadius: 10,
              border: `1px solid ${C.neon}66`,
              background: `rgba(21,242,214,${0.05 + on * 0.18})`,
              opacity: 0.2 + on * 0.8,
            }}
          />
        );
      })}
    </div>
  );
};

const ResultRow: React.FC<{
  at: number;
  icon: IconName;
  title: string;
  sub: string;
  children?: React.ReactNode;
}> = ({ at, icon, title, sub, children }) => (
  <Panel width={860} delay={at} padding={34} accent={C.neon} active style={{ gap: 18 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
      <Icon name={icon} size={52} color={C.neon} />
      <div>
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{title}</div>
        <div style={{ fontFamily: F.mono, fontSize: 21, color: C.gray, marginTop: 4 }}>{sub}</div>
      </div>
    </div>
    {children}
  </Panel>
);

export const LatencyRace: SceneComponent = ({ start }) => {
  const r = rel(start);
  const bench = r(177.92);
  return (
    <AbsoluteFill>
      <Phase from={0} to={bench + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <Mark name="microsoft" size={52} delay={2} />
            <Kicker delay={4}>median latency · measured by Microsoft</Kicker>
          </div>
          <RaceLanes
            width={1560}
            laneHeight={120}
            labelWidth={400}
            delay={6}
            startAt={r(173.2)}
            unitFrames={14}
            lanes={[
              {
                label: "Decision-1",
                time: 1,
                display: "1×",
                mark: <Mark name="microsoft" size={56} />,
              },
              {
                label: "GPT-6 Sol",
                time: 35,
                display: "35×",
                accent: C.qwen,
                mark: <Mark name="openai" size={56} />,
              },
            ]}
          />
        </div>
      </Phase>

      <Phase from={bench} to={r(192.12)}>
        <div style={{ display: "flex", gap: 80, alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 28, width: 600 }}>
            <Reveal delay={bench + 2} y={16}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
                <span style={{ fontFamily: F.display, fontSize: 120, color: C.white, lineHeight: 1 }}>36</span>
                <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>benchmarks</span>
              </div>
            </Reveal>
            <BenchTiles at={bench + 6} />
            <Reveal delay={r(179.8)} y={14}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
                <span style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>~150K</span>
                <span style={{ fontFamily: F.bold, fontSize: 32, color: C.gray }}>questions</span>
              </div>
            </Reveal>
            <Reveal delay={r(181.4)} y={14}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <Icon name="lock" size={34} color={C.neon} />
                <span style={{ fontFamily: F.mono, fontSize: 24, color: C.neon }}>held out of training</span>
              </div>
            </Reveal>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
            <ResultRow at={r(183.5)} icon="target" title="Highest accuracy" sub="of the models compared" />
            <ResultRow at={r(187.0)} icon="bolt" title="Fastest" sub="vs the runner-up">
              <RaceLanes
                width={790}
                laneHeight={70}
                labelWidth={330}
                delay={r(188.4)}
                startAt={r(189.0)}
                unitFrames={20}
                lanes={[
                  { label: "Decision-1", time: 1, display: "1×" },
                  { label: "H2O-Lightning-4B", sub: "v1.1", time: 2.5, display: "2.5×", accent: C.teal },
                ]}
              />
            </ResultRow>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 192.12 — Xbox wasn't the only internal test.
// ─────────────────────────────────────────────────────────────────────────────
const TeamCard: React.FC<{
  at: number;
  activeFrom: number;
  activeTo: number;
  head: React.ReactNode;
  team: string;
  value: string;
  lines: string[];
}> = ({ at, activeFrom, activeTo, head, team, value, lines }) => {
  const frame = useCurrentFrame();
  const on = frame >= activeFrom && frame < activeTo;
  const settled = frame >= activeTo;
  return (
    <div style={{ opacity: on ? 1 : settled ? 0.72 : 1 }}>
      <Panel width={400} height={520} delay={at} padding={34} accent={C.neon} active={on} style={{ gap: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, minHeight: 66 }}>
          {head}
          <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white, lineHeight: 1.1 }}>{team}</span>
        </div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: value.length > 5 ? 50 : 92,
            lineHeight: 1.05,
            color: C.neon,
            textShadow: textGlow(C.neon, on ? 1 : 0.5),
            minHeight: 110,
            display: "flex",
            alignItems: "center",
          }}
        >
          {value}
        </div>
        {lines.map((l) => (
          <div key={l} style={{ fontFamily: F.regular, fontSize: 25, lineHeight: 1.35, color: C.gray }}>
            {l}
          </div>
        ))}
      </Panel>
    </div>
  );
};

const IconHead: React.FC<{ name: IconName }> = ({ name }) => (
  <div
    style={{
      width: 56,
      height: 56,
      borderRadius: 14,
      border: `1px solid ${C.neon}66`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Icon name={name} size={34} color={C.neon} />
  </div>
);

export const InternalTeams: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cop = r(194.3);
  const onc = r(203.18);
  const disc = r(209.5);
  const end = r(220.58);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Mark name="microsoft" size={52} delay={2} />
        <Kicker delay={4}>Microsoft internal tests</Kicker>
      </div>
      <div style={{ display: "flex", gap: 28 }}>
        <TeamCard
          at={4}
          activeFrom={4}
          activeTo={cop}
          head={<IconHead name="users" />}
          team="Xbox Research"
          value="200×"
          lines={["cheaper", "sorting player feedback"]}
        />
        <TeamCard
          at={cop}
          activeFrom={cop}
          activeTo={onc}
          head={<Mark name="githubcopilot" size={56} delay={cop} />}
          team="Copilot"
          value="100×"
          lines={["faster at judging chat and agent replies", "≈ GPT-5.6 Luna quality"]}
        />
        <TeamCard
          at={onc}
          activeFrom={onc}
          activeTo={disc}
          head={<IconHead name="bell" />}
          team="On-call engineers"
          value="Better + faster"
          lines={["than an LLM", "at pulling knowledge in live incidents"]}
        />
        <TeamCard
          at={disc}
          activeFrom={disc}
          activeTo={end + 1}
          head={<Mark name="microsoft" size={56} delay={disc} />}
          team="Microsoft Discovery"
          value="46×"
          lines={["more consistent scores than an LLM grader", "~4× faster replanning loop"]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 220.58 — Subscribe.
// ─────────────────────────────────────────────────────────────────────────────
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={2} pressAt={r(221.9)} />
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 224.94 — But speed and price only matter if you can trust the answer.
// ─────────────────────────────────────────────────────────────────────────────
export const TrustTurn: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [r(226.4), r(226.4) + 12], [1, 0.3], clamp);
  const q = interpolate(frame, [r(226.6), r(226.6) + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", gap: 26, opacity: fade }}>
        {["35× faster", "200× cheaper"].map((t, i) => (
          <Reveal key={t} delay={2 + i * 5} y={14}>
            <div
              style={{
                padding: "16px 34px",
                borderRadius: 999,
                border: `1px solid ${C.neon}88`,
                fontFamily: F.bold,
                fontSize: 44,
                color: C.neon,
              }}
            >
              {t}
            </div>
          </Reveal>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 30,
          opacity: q,
          translate: `0px ${(1 - q) * 20}px`,
        }}
      >
        <div style={{ position: "relative", width: 150, height: 150, filter: `drop-shadow(0 0 22px ${C.neon}66)` }}>
          <Icon name="shield" size={150} color={C.white} strokeWidth={1.2} />
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.display,
              fontSize: 64,
              color: C.neon,
            }}
          >
            ?
          </div>
        </div>
        <Title size={96}>Trust</Title>
      </div>
    </AbsoluteFill>
  );
};
