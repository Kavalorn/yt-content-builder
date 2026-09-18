import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CAL_FROM, CAL_MONTHS } from "../components/calendar";
import { DotGrid } from "../components/DotGrid";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** The lines of an essay nobody wrote — the shape of prose, no words in it. */
const EssayGhost: React.FC<{ delay: number }> = ({ delay }) => (
  <Panel delay={delay} accent={C.gray} width={900} padding={40}>
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {[1, 0.92, 0.97, 0.88, 0.94, 0.99, 0.6].map((w, i) => (
        <div
          key={i}
          style={{
            height: 13,
            width: `${w * 100}%`,
            borderRadius: 7,
            background: `${C.gray}44`,
          }}
        />
      ))}
    </div>
  </Panel>
);

/**
 * A line of what is printed on the calendar, ghosted. The narration names
 * three things on it — months, model names, numbers — and the months are the
 * strip itself, so these rows carry the other two.
 */
const PrintedRow: React.FC<{
  items: string[];
  opacity: number;
  bottom: number;
}> = ({ items, opacity, bottom }) => (
  <div
    style={{
      position: "absolute",
      bottom,
      display: "flex",
      gap: 62,
      opacity,
    }}
  >
    {items.map((n) => (
      <span
        key={n}
        style={{
          fontFamily: F.mono,
          fontSize: 30,
          letterSpacing: 3,
          color: C.gray,
        }}
      >
        {n}
      </span>
    ))}
  </div>
);

/**
 * The cold open. A date, five forecasters, and the object itself.
 *
 * The calendar has to be on screen before the narration finishes saying the
 * word, because everything that follows — the six-month gap, the theft in one
 * cell, the "you are here" head in act 8 — is read off this same strip. The
 * essay it is not gets drawn and struck rather than never appearing: the
 * sentence is an elimination, and you cannot eliminate something that was
 * never in the frame.
 */
export const Calendar: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  // The essay lies over the calendar for the second and a half it takes to
  // reject it, so the two objects are never on screen competing as equals.
  // Both the rule and the thing it crossed out leave on the same beat the
  // calendar comes back up: `Struck` keeps its rule at full strength outside
  // the dimmed content, so fading the content to nothing on its own leaves a
  // lit bar hanging over an empty frame.
  const stripDim = interpolate(
    frame,
    [r(5.4), r(5.7), r(7.2), r(7.56)],
    [1, 0.2, 0.2, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
  );
  const essayOut = interpolate(frame, [r(7.2), r(7.56)], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const names = interpolate(frame, [r(9.36), r(9.9)], [0, 0.75], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const teaser = interpolate(frame, [r(10.16), r(10.7)], [0, 0.75], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={centre}>
      <div style={{ position: "absolute", top: 168 }}>
        <Mono delay={r(0.68)} size={46} color={C.gray} style={{ letterSpacing: 12 }}>
          APRIL 3 · 2025
        </Mono>
      </div>

      <div
        style={{
          position: "absolute",
          top: 268,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
        }}
      >
        <DotGrid
          cols={5}
          rows={1}
          lit={5}
          litFirst
          glyph="person"
          litColor={C.gray}
          size={56}
          gap={22}
          delay={r(2.64)}
          stagger={3}
        />
        <Mono delay={r(3.3)} size={22} color={C.gray} style={{ letterSpacing: 5 }}>
          A SMALL GROUP OF FORECASTERS
        </Mono>
      </div>

      <div style={{ width: 1480, opacity: stripDim }}>
        <CalendarStrip
          from={CAL_FROM}
          months={CAL_MONTHS}
          delay={r(4.1)}
          height={86}
          filled={0}
        />
      </div>

      {/* the thing it is not — over the calendar, struck, gone */}
      {frame < r(7.6) ? (
        <div style={{ position: "absolute", opacity: essayOut }}>
          <Struck at={r(6.02)} color={C.gray} to={0.16}>
            <EssayGhost delay={r(5.6)} />
          </Struck>
        </div>
      ) : null}

      {/* model names and numbers — the other two things printed on it, and
          every one of them arrives later in the film */}
      <PrintedRow
        items={["Agent-1", "Agent-2", "Agent-3", "Agent-4", "Agent-5"]}
        opacity={names}
        bottom={246}
      />
      <PrintedRow
        items={["×50", "×1000", "12%", "×10", "−35%"]}
        opacity={teaser}
        bottom={168}
      />
    </AbsoluteFill>
  );
};

/**
 * The span, and the two places it can end. The fork is drawn empty here on
 * purpose — act 7 is the only scene allowed to light one of its branches.
 *
 * The span is a bracket over the strip, not a fill. Lit cells mean *months
 * already spent* everywhere else in the film — eighteen of them in act 3, the
 * thirteen behind "you are here" in act 8 — so lighting all thirty here to
 * mean "this is how far the document reaches" would set the strip running
 * backwards for the rest of the film.
 */
export const TwoEndings: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const titled = frame >= r(19.66);

  return (
    <AbsoluteFill style={{ ...centre, justifyContent: "flex-start", paddingTop: 190 }}>
      <div style={{ width: 1480, opacity: titled ? 0.25 : 1 }}>
        <CalendarStrip
          from={CAL_FROM}
          months={CAL_MONTHS}
          height={86}
          spans={[
            {
              from: 0,
              to: CAL_MONTHS,
              label: "middle of 2025 → December 2027",
              color: C.neon,
              delay: r(11.5),
            },
          ]}
        />
      </div>

      {titled ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 24,
          }}
        >
          <Kicker delay={r(19.66)}>the document</Kicker>
          <Title delay={r(19.9)} size={148} accent={C.neon} name="AI 2027">
            AI 2027
          </Title>
          <Mono delay={r(20.9)} size={26} style={{ letterSpacing: 6 }}>
            A SCENARIO · MONTH BY MONTH · TO DECEMBER 2027
          </Mono>
        </div>
      ) : (
        <div style={{ marginTop: 40 }}>
          <BranchFork
            trunk={{ label: "DECEMBER 2027", sub: "the last page" }}
            branches={[
              { label: "?", sub: "ending one" },
              { label: "?", sub: "ending two" },
            ]}
            active={null}
            width={1360}
            height={360}
            nodeWidth={370}
            delay={r(16.4)}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};

/**
 * Why the lead author's name is worth two sentences of narration: he has a
 * scored track record, and the scoring is a date on an axis, not an opinion.
 */
export const LeadAuthor: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <Panel delay={r(22.8)} accent={C.neon} active padding={44} width={620}>
          <Kicker delay={r(22.9)}>lead author</Kicker>
          <div style={{ height: 18 }} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              lineHeight: 1.05,
              color: C.white,
              textShadow: textGlow(C.neon, 0.6),
            }}
          >
            Daniel Kokotajlo
          </div>
          <div style={{ height: 22 }} />
          <div style={{ display: "flex", gap: 14 }}>
            <Chip delay={r(24.9)} accent={C.gray} size={22}>
              former OpenAI researcher
            </Chip>
          </div>
        </Panel>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Reveal delay={r(29.8)} x={-20} y={0}>
            <Chip delay={r(29.8)} accent={C.neon}>
              chain of thought reasoning
            </Chip>
          </Reveal>
          <Reveal delay={r(31.2)} x={-20} y={0}>
            <Chip delay={r(31.2)} accent={C.neon}>
              scaling at inference time
            </Chip>
          </Reveal>
        </div>
      </div>

      <div style={{ width: 1400, marginTop: 40 }}>
        <CalendarStrip
          from={{ year: 2021, month: 1 }}
          months={26}
          delay={r(27.6)}
          height={54}
          accent={C.teal}
          years={false}
          marks={[
            {
              at: 6.5,
              label: "the earlier forecast",
              sub: "written in 2021",
              color: C.neon,
              below: true,
              delay: r(28.2),
            },
            {
              at: 22.5,
              label: "ChatGPT",
              sub: "November 2022",
              color: C.gray,
              below: true,
              delay: r(33.2),
            },
          ]}
          spans={[
            {
              from: 6.5,
              to: 22.5,
              label: "more than a year earlier",
              color: C.neon,
              delay: r(33.6),
            },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

const NamePlate: React.FC<{
  name: string;
  delay: number;
  badge?: string;
  badgeDelay?: number;
  muted?: boolean;
}> = ({ name, delay, badge, badgeDelay, muted = false }) => (
  <Panel
    delay={delay}
    accent={muted ? C.gray : C.neon}
    active={!muted}
    padding={26}
    width={268}
    style={{ minHeight: 168, justifyContent: "space-between" }}
  >
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 30,
        lineHeight: 1.15,
        color: muted ? C.gray : C.white,
      }}
    >
      {name}
    </div>
    {badge ? (
      <div style={{ marginTop: 16 }}>
        <Chip delay={badgeDelay ?? delay} accent={C.neon} size={20} solid>
          {badge}
        </Chip>
      </div>
    ) : null}
  </Panel>
);

/** Five names and the work behind the text — the reason to keep watching. */
export const TheTeam: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 64 }}>
      <div style={{ display: "flex", gap: 20, alignItems: "stretch" }}>
        <NamePlate name="Daniel Kokotajlo" delay={r(35.8)} muted />
        <NamePlate name="Scott Alexander" delay={r(36.54)} />
        <NamePlate name="Thomas Larsen" delay={r(37.52)} />
        <NamePlate name="Romeo Dean" delay={r(38.36)} />
        <NamePlate
          name="Eli Lifland"
          delay={r(39.16)}
          badge="#1 forecaster"
          badgeDelay={r(40.82)}
        />
      </div>

      <div style={{ display: "flex", gap: 120, alignItems: "flex-start" }}>
        <StatCard
          value="~25"
          label="tabletop exercises behind the text"
          delay={r(44.78)}
          accent={C.neon}
          size={86}
        />
        <StatCard
          value="100+"
          label="people who gave feedback"
          delay={r(47.46)}
          accent={C.neon}
          size={86}
        />
      </div>
    </AbsoluteFill>
  );
};

const SlipRow: React.FC<{ field: string; value: string; delay: number }> = ({
  field,
  value,
  delay,
}) => (
  <Reveal delay={delay} y={12}>
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 60,
        padding: "18px 4px",
        borderBottom: `1px solid ${C.gray}22`,
        width: 800,
      }}
    >
      <span
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 4,
          color: C.gray,
        }}
      >
        {field}
      </span>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 34,
          color: C.white,
        }}
      >
        {value}
      </span>
    </div>
  </Reveal>
);

/**
 * A bet, drawn as the paperwork of a bet. The slip carries the two facts that
 * separate a forecast from a story: a horizon and someone willing to be scored
 * against it.
 */
export const NotFiction: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 50 }}>
      <Struck at={r(50.2)} color={C.gray} to={0.18}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Icon name="sparkle" size={40} color={C.gray} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 48,
              letterSpacing: 4,
              color: C.gray,
            }}
          >
            SCIENCE FICTION, WITH A MORAL
          </span>
        </div>
      </Struck>

      <Panel delay={r(52.1)} accent={C.neon} active padding={44}>
        <SlipRow field="PUBLISHED" value="April 3, 2025" delay={r(52.3)} />
        <SlipRow field="HORIZON" value="December 2027" delay={r(53.4)} />
        <SlipRow field="SIGNED" value="5 forecasters" delay={r(54.4)} />
        <SlipRow field="TO BE GRADED" value="by what actually happens" delay={r(55.3)} />
      </Panel>
    </AbsoluteFill>
  );
};

const Toggle: React.FC<{ size?: number; color: string }> = ({
  size = 64,
  color,
}) => (
  <svg width={size * 1.7} height={size} viewBox="0 0 68 40" fill="none">
    <rect
      x="2"
      y="2"
      width="64"
      height="36"
      rx="18"
      stroke={color}
      strokeWidth="2.5"
    />
    <circle cx="20" cy="20" r="11" fill={color} />
  </svg>
);

/**
 * The handover, and the reason the film is worth ten minutes: it is not an
 * event. Human dots go out and machine cells come on inside the same box, and
 * that is the first amber on screen — from here to act 7, amber is the work
 * being done by something that is not a person.
 */
export const QuietlyHappens: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  // Nine researchers hand the room over between "just a research department"
  // and the end of the sentence.
  const handover = interpolate(frame, [r(62.4), r(66.4)], [0, 9], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const closing = frame >= r(67.18);

  return (
    <AbsoluteFill style={{ ...centre, gap: 60 }}>
      {closing ? (
        <div style={{ width: 1480 }}>
          <CalendarStrip
            from={CAL_FROM}
            months={CAL_MONTHS}
            delay={r(67.3)}
            height={86}
            marks={[
              {
                at: 0.05,
                strong: true,
                color: C.neon,
                delay: r(67.9),
              },
            ]}
          />
        </div>
      ) : (
        <>
          <Kicker delay={r(56.8)} accent={C.gray}>
            how it actually happens
          </Kicker>

          <div style={{ display: "flex", gap: 60, alignItems: "center" }}>
            <Reveal delay={r(59.5)} y={14}>
              <Struck at={r(60.05)} color={C.gray} to={0.16}>
                <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <Icon name="bolt" size={44} color={C.gray} />
                  <span
                    style={{
                      fontFamily: F.bold,
                      fontSize: 40,
                      letterSpacing: 3,
                      color: C.gray,
                    }}
                  >
                    AN UPRISING
                  </span>
                </div>
              </Struck>
            </Reveal>

            <Reveal delay={r(60.7)} y={14}>
              <Struck at={r(61.25)} color={C.gray} to={0.16}>
                <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <Toggle size={40} color={C.gray} />
                  <span
                    style={{
                      fontFamily: F.bold,
                      fontSize: 40,
                      letterSpacing: 3,
                      color: C.gray,
                    }}
                  >
                    A SWITCH
                  </span>
                </div>
              </Struck>
            </Reveal>
          </div>

          <Panel
            delay={r(62.2)}
            accent={C.qwen}
            active
            padding={44}
            width={1140}
            style={{ gap: 30 }}
          >
            <Kicker delay={r(62.3)} accent={C.gray}>
              one research department
            </Kicker>
            <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
              {Array.from({ length: 9 }).map((_, i) => {
                const gone = handover > i;
                return (
                  <div
                    key={i}
                    style={{
                      width: 92,
                      height: 92,
                      borderRadius: 14,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: gone ? `${C.qwen}1A` : "rgba(160,170,178,0.08)",
                      border: `1px solid ${gone ? `${C.qwen}aa` : `${C.gray}44`}`,
                      boxShadow: gone ? glow(C.qwen, 0.5) : "none",
                    }}
                  >
                    <Icon
                      name={gone ? "cpu" : "users"}
                      size={46}
                      color={gone ? C.qwen : C.gray}
                    />
                  </div>
                );
              })}
            </div>
            <Sub delay={r(65.2)} size={26} align="left" color={C.gray}>
              same building · same payroll · different hands on the work
            </Sub>
          </Panel>
        </>
      )}
    </AbsoluteFill>
  );
};
