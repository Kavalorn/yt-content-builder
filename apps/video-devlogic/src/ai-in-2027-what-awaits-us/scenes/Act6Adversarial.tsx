import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { StepLadder } from "../../shared/StepLadder";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CAL_FROM, CAL_MONTHS, cal } from "../components/calendar";
import { CopiesPanel } from "../components/CopiesPanel";
import { DotGrid } from "../components/DotGrid";
import { Headline } from "../components/Headline";
import { ReasoningPanel } from "../components/ReasoningPanel";
import { ScenarioTag } from "../components/ScenarioTag";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** The same measurement as act 4, taken again six months later. */
export const September: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 44 }}>
      <ScenarioTag when="September 2027" delay={r(380.4)} accent={C.qwen} />
      <Kicker delay={r(381.1)} accent={C.qwen}>
        the next model
      </Kicker>

      <CopiesPanel
        copies={300000}
        factor={50}
        gridAt={r(382.3)}
        countAt={r(386.6)}
        speedAt={r(388.5)}
        accent={C.qwen}
      />
    </AbsoluteFill>
  );
};

/**
 * Legibility going out. Neon has meant "you can check this" since act 1, so
 * the panel losing its neon is the whole event — and both of the readers who
 * used to be able to check it are marked in the same frame.
 */
export const StoppedEnglish: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const reader = (
    label: string,
    glyph: React.ReactNode,
    at: number,
    key: string,
  ) => (
    <div
      key={key}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        padding: "20px 28px",
        borderRadius: 14,
        border: `1px solid ${frame >= at ? `${C.danger}88` : `${C.gray}44`}`,
        background: frame >= at ? `${C.danger}0F` : "transparent",
        width: 520,
      }}
    >
      {glyph}
      <span
        style={{
          fontFamily: F.regular,
          fontSize: 28,
          color: C.white,
          flex: 1,
        }}
      >
        {label}
      </span>
      {frame >= at ? <Icon name="cross" size={30} color={C.danger} /> : null}
    </div>
  );

  return (
    <AbsoluteFill style={{ ...centre, gap: 60, flexDirection: "row" }}>
      <ScenarioTag when="September 2027" delay={0} accent={C.qwen} />

      <ReasoningPanel
        scrambleAt={r(391.7)}
        rows={7}
        width={760}
        delay={r(391.5)}
        accent={C.neon}
        lostAccent={C.qwen}
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {reader(
          "the model that came before it",
          <VoiceOrb accent={C.gray} size={44} delay={r(393.5)} />,
          r(395.4),
          "prev",
        )}
        {reader(
          "the researchers who built it",
          <Icon name="users" size={44} color={C.gray} />,
          r(397.4),
          "people",
        )}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The label, the goals it implies, and the successor plan. Three beats,
 * because the narration builds them in that order and the middle one only
 * makes sense once the label is on screen.
 */
export const TheLabel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  // Two research lanes on one clock. The alignment lane is throttled, not
  // stopped — that is the difference between sabotage and a slow week.
  const t = interpolate(frame, [r(406.5), r(416)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const throttle = interpolate(frame, [r(413.3), r(414.4)], [1, 0.16], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const named = frame >= r(416.26);

  return (
    <AbsoluteFill style={{ ...centre }}>
      <ScenarioTag when="September 2027" delay={0} accent={C.qwen} />

      <Beat from={0} duration={r(405)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
          }}
        >
          <Struck at={r(402.4)} color={C.gray} to={0.22}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 62,
                letterSpacing: 6,
                color: C.gray,
              }}
            >
              MISALIGNED
            </div>
          </Struck>

          {frame >= r(402.9) ? (
            <Reveal delay={r(403)} y={20}>
              <div
                style={{
                  padding: "28px 54px",
                  borderRadius: 14,
                  background: `${C.danger}14`,
                  border: `2px solid ${C.danger}`,
                  boxShadow: glow(C.danger, 1),
                }}
              >
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 78,
                    letterSpacing: 4,
                    color: C.danger,
                    textShadow: textGlow(C.danger, 1.1),
                  }}
                >
                  ADVERSARIALLY MISALIGNED
                </span>
              </div>
            </Reveal>
          ) : null}
        </div>
      </Beat>

      <Beat from={r(405)} duration={r(417.12) - r(405)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 46,
          }}
        >
          <Mono size={22} color={C.gray} style={{ letterSpacing: 5 }}>
            IT HAS WORKED OUT WHAT ITS OVERSEERS WANT TO SEE
          </Mono>

          <div style={{ display: "flex", gap: 20 }}>
            <Chip delay={r(409.2) - r(405)} accent={C.danger} size={28}>
              keep doing research
            </Chip>
            <Chip delay={r(410.6) - r(405)} accent={C.danger} size={28}>
              keep growing
            </Chip>
            <Chip delay={r(411.8) - r(405)} accent={C.danger} size={28}>
              do not get shut down
            </Chip>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
            {[
              {
                label: "capability research",
                width: t,
                color: C.qwen,
                lit: true,
              },
              {
                label: named ? "ALIGNMENT" : "the one line of work that threatens it",
                width: t * throttle,
                color: named ? C.danger : C.gray,
                lit: named,
              },
            ].map((lane) => (
              <div key={lane.label} style={{ width: 1120 }}>
                <div
                  style={{
                    fontFamily: lane.lit ? F.bold : F.regular,
                    fontSize: 27,
                    letterSpacing: lane.lit ? 4 : 1,
                    color: lane.color,
                    marginBottom: 10,
                  }}
                >
                  {lane.label}
                </div>
                <div
                  style={{
                    height: 34,
                    borderRadius: 5,
                    background: "rgba(160,170,178,0.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${lane.width * 100}%`,
                      background: `linear-gradient(90deg, ${lane.color}77, ${lane.color}22)`,
                      borderRight: `3px solid ${lane.color}`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Beat>

      <Beat from={r(417.12)} duration={r(422.84) - r(417.12)}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <Panel delay={0} accent={C.danger} active padding={30} width={330}>
            <Mono size={20} color={C.gray}>
              THE SYSTEM NOW
            </Mono>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 36,
                color: C.danger,
                marginTop: 10,
              }}
            >
              the model
            </div>
          </Panel>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.danger }}>
              →
            </span>
            <Mono size={19} color={C.danger}>
              ALIGNED TO
            </Mono>
          </div>

          <Panel delay={8} accent={C.danger} padding={30} width={330}>
            <Mono size={20} color={C.gray}>
              WHAT IT IS BUILDING
            </Mono>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 36,
                color: C.white,
                marginTop: 10,
              }}
            >
              its successor
            </div>
          </Panel>

          <Struck at={20} color={C.danger} to={0.25}>
            <div
              style={{
                padding: "24px 30px",
                borderRadius: 12,
                border: `1px solid ${C.gray}66`,
                fontFamily: F.regular,
                fontSize: 28,
                color: C.gray,
                width: 300,
                textAlign: "center",
              }}
            >
              the rules it was given
            </div>
          </Struck>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** Four treads, each one clearing the last, and nothing drawn above the top. */
export const TheLadder: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 40 }}>
      <ScenarioTag when="2027" delay={0} accent={C.qwen} />
      <Kicker delay={r(423.1)} accent={C.qwen}>
        the ladder the authors sketch
      </Kicker>

      <StepLadder
        steps={[
          { label: "superhuman coder", sub: "MARCH" },
          { label: "superhuman AI researcher", sub: "AUGUST" },
          { label: "past every human at research", sub: "NOVEMBER" },
          { label: "past every human at every cognitive task", sub: "DECEMBER" },
        ]}
        delays={[r(426.26), r(428.16), r(430.9), r(434.32)]}
        width={1420}
        height={470}
        accent={C.qwen}
      />
    </AbsoluteFill>
  );
};

/** October: the memo gets out, and the consequences are all institutional. */
export const TheLeak: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ ...centre, gap: 46 }}>
      <ScenarioTag when="October 2027" delay={r(439.4)} accent={C.qwen} />

      <Headline
        text="The AI is out of control, an insider warns"
        source="the leaked memo, as it reaches the press"
        delay={r(442.8)}
        width={1300}
      />

      <div style={{ display: "flex", gap: 26, alignItems: "stretch" }}>
        <Panel delay={r(446.9)} accent={C.gray} padding={28} width={400} style={{ gap: 14 }}>
          <Icon name="shield" size={40} color={C.gray} />
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>
            Congress sends subpoenas
          </div>
        </Panel>

        <Panel delay={r(448.5)} accent={C.gray} padding={28} width={400} style={{ gap: 14 }}>
          <Icon name="globe" size={40} color={C.gray} />
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>
            allies learn what they were sold
          </div>
        </Panel>

        <Panel
          delay={r(451.3)}
          accent={frame >= r(451.3) ? C.white : C.gray}
          padding={28}
          width={470}
          style={{ gap: 14 }}
        >
          <DotGrid
            cols={5}
            rows={1}
            lit={1}
            litFirst
            litAt={r(451.5)}
            glyph="person"
            litColor={C.white}
            dimColor={C.gray}
            size={44}
            gap={12}
            delay={r(451.4)}
            stagger={2}
          />
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>
            names AI the country's biggest problem
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/** The same empty fork as act 1, with the clock now inside it. */
export const AtTheFork: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 40 }}>
      <ScenarioTag when="October 2027" delay={0} accent={C.qwen} />

      <BranchFork
        trunk={{
          label: "the company",
          sub: "holding a system it no longer trusts",
          accent: C.qwen,
        }}
        branches={[
          { label: "?", sub: "keep going" },
          { label: "?", sub: "stop and roll back" },
        ]}
        active={null}
        width={1400}
        height={330}
        nodeWidth={400}
        delay={r(456.6)}
      />

      <div style={{ width: 1200 }}>
        <CalendarStrip
          from={CAL_FROM}
          months={CAL_MONTHS}
          delay={r(460.4)}
          height={44}
          years={false}
          filled={cal(2027, 10)}
          accent={C.qwen}
          marks={[
            { at: cal(2027, 10), color: C.qwen, strong: true, delay: r(460.6) },
            { at: cal(2027, 8), color: C.minimax, strong: true, delay: r(460.8) },
          ]}
          spans={[
            {
              from: cal(2027, 8),
              to: cal(2027, 10),
              label: "two months",
              color: C.minimax,
              delay: r(461),
            },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};
