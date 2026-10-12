import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { AgentSwarm } from "../../shared/AgentSwarm";
import { Chip } from "../../shared/Chip";
import { Funnel } from "../../shared/Funnel";
import { GhostEditor, type EditorLine } from "../../shared/GhostEditor";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SocialPost } from "../../shared/SocialPost";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Title } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, EASE_IO, F, glow, mixHex } from "../../shared/theme";
import { FUNNEL, layerBands } from "../components/layers";
import { PromptCollapse } from "../components/PromptCollapse";
import { ReviewLag } from "../components/ReviewLag";
import { TalkPast } from "../components/TalkPast";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const LOGOS = "yt-video-51";

const EDITOR_CPS = 14;

/** A keycap that goes down on `pressAt` and lights for a moment. */
const KeyCap: React.FC<{ label: string; pressAt: number; delay: number }> = ({ label, pressAt, delay }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  const down = interpolate(frame, [pressAt - 3, pressAt, pressAt + 6, pressAt + 12], [0, 1, 1, 0], clamp);
  return (
    <div
      style={{
        opacity: enter,
        padding: "14px 30px",
        borderRadius: 14,
        border: `2px solid ${mixHex(C.gray, C.neon, down)}`,
        borderBottomWidth: 8 - down * 5,
        background: down > 0 ? `${C.neon}22` : C.panel,
        boxShadow: down > 0 ? glow(C.neon, down) : "none",
        translate: `0px ${down * 5}px`,
        fontFamily: F.mono,
        fontSize: 28,
        color: down > 0.3 ? C.neon : C.white,
      }}
    >
      {label}
    </div>
  );
};

/**
 * Cold open. The old way, shown rather than described: code going in one
 * character at a time, a small grey completion taken with Tab, and a running
 * keystroke count. The credentials arrive beside the name on the sentence
 * that says them, logos in a row over their company names.
 */
export const ByHand: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const lines: EditorLine[] = [
    { text: "import json", at: r(1.0) },
    { text: "", at: r(2.0) },
    { text: "def load_config(path):", at: r(2.3) },
    { text: "    with open(path) as f:", at: r(4.2) },
    { text: "        cfg = json.load(f)", at: r(6.1) },
    { text: "    cfg = normalize(cfg)", at: r(8.0) },
  ];
  const acceptAt = r(11.2);

  const keystrokes = lines.reduce((sum, l) => {
    if (l.at === undefined || frame < l.at) return sum;
    const body = l.text.trimStart().length;
    return sum + Math.min(body, Math.floor(((frame - l.at) * EDITOR_CPS) / fps)) + 1;
  }, 0);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", padding: "0 110px", gap: 70 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <GhostEditor
          file="config.py"
          lines={lines}
          ghost={["    for key, value in cfg.items():", "        cfg[key] = clean(value)"]}
          ghostAt={r(9.9)}
          ghostEvery={3}
          acceptAt={acceptAt}
          hint="Tab"
          cps={EDITOR_CPS}
          rows={9}
          width={1060}
          size={30}
          ghostColor={mixHex(C.gray, C.teal, 0.35)}
          delay={r(0.3)}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <Reveal delay={r(5.5)} y={12}>
            <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray }}>
              KEYSTROKES{" "}
              <span style={{ color: C.white, fontSize: 34, marginLeft: 10 }}>{keystrokes}</span>
            </div>
          </Reveal>
          <div style={{ flex: 1 }} />
          <KeyCap label="Tab ⇥" pressAt={acceptAt} delay={r(9.6)} />
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 560 }}>
        <Kicker delay={r(0.9)}>&lt; 1 year ago</Kicker>
        <Title delay={r(2.4)} size={76} align="left">
          Andrej Karpathy
        </Title>

        <div style={{ height: 30 }} />

        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          <Reveal delay={r(13.6)} y={16}>
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              <Logo name="openai" dir={LOGOS} size={84} plate />
              <div>
                <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>OpenAI</div>
                <div style={{ fontFamily: F.mono, fontSize: 21, letterSpacing: 2, color: C.gray, marginTop: 6 }}>
                  FOUNDING MEMBER
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={r(15.4)} y={16}>
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              <Logo name="tesla" dir={LOGOS} size={84} />
              <div>
                <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Tesla</div>
                <div style={{ fontFamily: F.mono, fontSize: 21, letterSpacing: 2, color: C.gray, marginTop: 6 }}>
                  FORMER HEAD OF AI
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FILES = ["api/routes.py", "billing/invoice.py", "billing/tax.py", "db/migrations/", "web/checkout.tsx", "tests/"];

/** The finished project: files ticking done in a burst, then one progress bar at 100%. */
const Finished: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  const bar = interpolate(frame, [at + 4, at + 30], [0, 1], { ...clamp, easing: EASE_IO });
  return (
    <div
      style={{
        width: 1500,
        padding: "34px 40px",
        borderRadius: 24,
        background: "rgba(26, 30, 35, 0.9)",
        border: `1.5px solid ${C.teal}88`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 20}px`,
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "18px 30px" }}>
        {FILES.map((f, i) => {
          const done = frame >= at + 4 + i * 3;
          return (
            <div key={f} style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Icon name={done ? "check" : "file"} size={30} color={done ? C.neon : C.gray} strokeWidth={2} />
              <span style={{ fontFamily: F.mono, fontSize: 26, color: done ? C.white : C.gray }}>{f}</span>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 28, display: "flex", alignItems: "center", gap: 24 }}>
        <div style={{ flex: 1, height: 14, borderRadius: 7, background: C.panel }}>
          <div
            style={{
              width: `${bar * 100}%`,
              height: "100%",
              borderRadius: 7,
              background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
              boxShadow: glow(C.neon, 0.6),
            }}
          />
        </div>
        <span style={{ fontFamily: F.mono, fontSize: 26, color: bar >= 1 ? C.neon : C.gray, width: 110 }}>
          {Math.round(bar * 100)}%
        </span>
      </div>
    </div>
  );
};

/**
 * Weeks of calendar light up one at a time — the old cost of a project —
 * then fold into a single prompt line, and the whole project ticks done
 * underneath it.
 */
export const OnePrompt: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 56 }}>
      <PromptCollapse
        litFrom={r(18.3)}
        litTo={r(21.3)}
        collapseAt={r(21.7)}
        prompt="rebuild the billing service, tests included"
        typeAt={r(22.1)}
        cps={48}
        delay={r(17.95)}
      />
      <Finished at={r(22.5)} />
    </AbsoluteFill>
  );
};

/** Two date pills joined by a line that draws between them. */
const DateSpan: React.FC<{ at: number; from: string; to: string; label: string }> = ({ at, from, to, label }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: EASE_IO });
  const pill = (text: string, lit: boolean, o: number) => (
    <div
      style={{
        opacity: o,
        padding: "10px 22px",
        borderRadius: 999,
        border: `2px solid ${lit ? C.neon : C.gray}`,
        fontFamily: F.mono,
        fontSize: 24,
        color: lit ? C.neon : C.gray,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20, width: 1100 }}>
      {pill(from, false, Math.min(1, e * 3))}
      <div style={{ flex: 1, position: "relative", height: 40 }}>
        <div
          style={{
            position: "absolute",
            top: 19,
            left: 0,
            width: `${e * 100}%`,
            height: 2,
            background: `linear-gradient(90deg, ${C.gray}, ${C.neon})`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: -26,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.white,
            opacity: e,
          }}
        >
          {label}
        </div>
      </div>
      {pill(to, true, interpolate(e, [0.8, 1], [0, 1], clamp))}
    </div>
  );
};

/**
 * "Almost nobody understands" as a field of grey people with a handful lit,
 * then the April post, then the October post quoting it, then the gap
 * itself — two slabs pulling apart on "it's widening".
 */
export const TheGap: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const widen = interpolate(frame, [r(39.3), r(40.2)], [0, 1], { ...clamp, easing: EASE_IO });
  const gapW = 110 + widen * 330;
  const lit = [212, 517, 803, 1009];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(27.58)}>
        <UnitGrid
          cols={64}
          rows={18}
          cell={18}
          gap={6}
          lit={0}
          accent={C.gray}
          marks={lit.map((index, i) => ({ index, color: C.neon, at: r(25.0) + i * 4 }))}
          delay={r(24.0)}
        />
      </Phase>

      <Phase from={r(27.58)} to={r(34.66)}>
        <SocialPost
          author="Andrej Karpathy"
          handle="@karpathy"
          date="Apr 9, 2026"
          lines={4}
          width={1100}
          at={r(27.8)}
          tag={<Chip delay={r(30.4)} size={28}>a growing gap</Chip>}
          tagAt={r(30.4)}
        />
      </Phase>

      <Phase from={r(34.66)} to={r(37.36)} style={{ flexDirection: "column", gap: 54 }}>
        <DateSpan at={r(34.9)} from="Apr 9" to="Oct 11" label="6 MONTHS" />
        <SocialPost
          author="Andrej Karpathy"
          handle="@karpathy"
          date="Oct 11, 2026"
          lines={1}
          width={1100}
          at={r(35.0)}
          quoted={{ author: "Andrej Karpathy", handle: "@karpathy", date: "Apr 9, 2026", lines: 2, at: r(35.3) }}
        />
      </Phase>

      <Phase from={r(37.36)} to={r(40.48) + 12}>
        <div style={{ position: "relative", width: 1500, height: 460 }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 60,
              width: 520,
              height: 340,
              borderRadius: 24,
              background: `linear-gradient(180deg, ${C.gray}33, ${C.gray}10)`,
              border: `2px solid ${C.gray}88`,
              display: "flex",
              alignItems: "flex-end",
              padding: 32,
              fontFamily: F.bold,
              fontSize: 40,
              color: C.white,
            }}
          >
            what people think
          </div>
          <div
            style={{
              position: "absolute",
              left: 520 + gapW,
              top: 60,
              width: 520,
              height: 340,
              borderRadius: 24,
              background: `linear-gradient(180deg, ${C.neon}33, ${C.teal}14)`,
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.6),
              display: "flex",
              alignItems: "flex-end",
              padding: 32,
              fontFamily: F.bold,
              fontSize: 40,
              color: C.white,
            }}
          >
            what AI can do
          </div>
          {/* the measured gap */}
          <div
            style={{
              position: "absolute",
              left: 540,
              width: gapW - 40,
              top: 214,
              height: 3,
              background: widen > 0 ? C.danger : C.gray,
              boxShadow: widen > 0 ? glow(C.danger, widen) : "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 520,
              width: gapW,
              top: 150,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 3,
              color: widen > 0 ? C.danger : C.gray,
            }}
          >
            {widen > 0.2 ? "← WIDENING →" : "GAP"}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The old picture — two crowds talking past each other, their bubbles
 * curving away before they land — replaced by Karpathy's own words.
 */
export const TwoGroups: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(44.08)}>
        <TalkPast at={r(40.6)} />
      </Phase>
      <Phase from={r(44.08)} to={r(46.6) + 12}>
        <QuoteBlock source="Andrej Karpathy · Oct 2026" delay={r(44.15)} size={60} maxWidth={1500}>
          It&apos;s now less &lsquo;two groups of people speaking past each other&rsquo; and more a{" "}
          <Highlight delay={r(44.9)}>sharp funnel</Highlight>.
        </QuoteBlock>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The funnel, whole. The planet is poured in at the mouth, particles stop at
 * each layer, and the few that reach the neck are the five thousand.
 */
export const PlanetFunnel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const bands = layerBands([
    { value: "≈ 8B", label: "the whole planet", sub: undefined, icon: "globe", labelAt: r(47.6), at: r(46.7) },
    { value: undefined, label: undefined, sub: undefined, at: r(46.9) },
    { value: undefined, label: undefined, sub: undefined, at: r(47.1) },
    { value: "5,000", label: "at the narrow end", sub: "INSIDE THE LABS", labelAt: r(51.3), subAt: r(54.9), at: r(47.3) },
  ]);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative" }}>
        <Funnel
          bands={bands}
          {...FUNNEL}
          focus={3}
          focusAt={r(51.0)}
          dimOthers={0.55}
          flow
          flowAt={r(47.2)}
          survive={[1, 0.3, 0.1, 0.035]}
          particles={120}
        />
        <div style={{ position: "absolute", left: 40, top: 500 }}>
          <StatCard value="0.00006%" label="of the world's population" delay={r(58.8)} size={66} align="flex-start" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Core of the swarm: the one job everyone is working on. */
const ProjectCore: React.FC = () => (
  <div
    style={{
      padding: "26px 36px",
      borderRadius: 22,
      background: "rgba(26, 30, 35, 0.95)",
      border: `2px solid ${C.neon}`,
      boxShadow: glow(C.neon, 0.9),
      display: "flex",
      alignItems: "center",
      gap: 20,
    }}
  >
    <Icon name="code" size={50} color={C.neon} strokeWidth={1.8} />
    <div>
      <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>one project</div>
      <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray, marginTop: 4 }}>
        RUNNING FOR WEEKS
      </div>
    </div>
  </div>
);

/**
 * The bottom of the funnel up close — a swarm working a single project with
 * review falling behind it — then the whole funnel again, each layer labelled
 * with the different thing it sees, and a "you?" pin walking down.
 */
export const Swarms: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bands = layerBands([
    { value: undefined, sub: undefined, icon: "file", label: "a headline", labelAt: r(69.4) },
    { value: undefined, sub: undefined, icon: "chat", label: "a chatbot", labelAt: r(70.2) },
    { value: undefined, sub: undefined, icon: "code", label: "a coworker", labelAt: r(71.0) },
    { value: undefined, sub: undefined, icon: "users", label: "a swarm", labelAt: r(71.8) },
  ]).map((b, i) => ({ ...b, at: r(68.4) + i * 4 }));

  const swarmGlow = interpolate(frame, [r(61.4), r(63)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(68.24)} style={{ flexDirection: "column", gap: 70 }}>
        <div style={{ opacity: swarmGlow }}>
          <AgentSwarm
            nodes={240}
            width={1500}
            height={540}
            revealAt={r(61.4)}
            revealOver={55}
            pulseAt={r(62.2)}
            core={<ProjectCore />}
            label="THOUSANDS OF AGENTS"
          />
        </div>
        <ReviewLag at={r(64.6)} over={50} reviewed={0.12} width={1300} />
      </Phase>

      <Phase from={r(68.24)} to={r(78.83) + 12}>
        <Funnel
          bands={bands}
          {...FUNNEL}
          marker={{
            label: "you?",
            accent: C.white,
            stops: [
              { band: 0, at: r(74.7) },
              { band: 1, at: r(75.6) },
              { band: 2, at: r(76.4) },
              { band: 3, at: r(77.2) },
            ],
          }}
        />
      </Phase>
    </AbsoluteFill>
  );
};
