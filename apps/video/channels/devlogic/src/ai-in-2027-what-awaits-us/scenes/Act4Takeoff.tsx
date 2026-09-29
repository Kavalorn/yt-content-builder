import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CAL_FROM, CAL_MONTHS, cal } from "../components/calendar";
import { CopiesPanel } from "../components/CopiesPanel";
import { Multiplier } from "../components/Multiplier";
import { ScenarioTag } from "../components/ScenarioTag";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/**
 * A training run with no finish line. The 100% tick stays where it is and the
 * fill goes past it, which is the whole sentence: the number that was supposed
 * to end the process is now just a mark the process walked over.
 */
export const NeverFinishes: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const fill = interpolate(frame, [r(225.2), r(229.9)], [0, 1180], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const running = frame >= r(228.02);

  return (
    <AbsoluteFill style={{ ...centre, gap: 70 }}>
      <ScenarioTag when="January 2027" delay={r(220.9)} accent={C.qwen} />

      <div style={{ width: 1240, opacity: 0.55 }}>
        <CalendarStrip
          from={CAL_FROM}
          months={CAL_MONTHS}
          delay={r(221.4)}
          height={44}
          filled={cal(2027, 1)}
          accent={C.qwen}
          years={false}
        />
      </div>

      <div style={{ width: 1240 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 14,
          }}
        >
          <Mono size={24} color={running ? C.qwen : C.gray} style={{ letterSpacing: 5 }}>
            {running ? "TRAINING · WHILE SERVING" : "TRAINING"}
          </Mono>
          <Mono size={22} color={C.gray}>
            NO CHECKPOINT DECLARED FINAL
          </Mono>
        </div>

        <div
          style={{
            position: "relative",
            height: 74,
            borderRadius: 8,
            background: "rgba(160,170,178,0.08)",
            border: `1px solid ${C.gray}33`,
            overflow: "visible",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: fill,
              maxWidth: 1238,
              background: `linear-gradient(90deg, ${C.qwen}55, ${C.qwen}22)`,
              borderRight: `4px solid ${C.qwen}`,
              boxShadow: glow(C.qwen, 0.7),
            }}
          />
          {/* where training was supposed to stop */}
          <div
            style={{
              position: "absolute",
              top: -18,
              bottom: -18,
              left: 840,
              width: 2,
              background: `${C.gray}aa`,
            }}
          >
            <div
              style={{
                position: "absolute",
                bottom: "100%",
                left: "50%",
                translate: "-50% -8px",
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 2,
                color: C.gray,
                whiteSpace: "nowrap",
              }}
            >
              100%
            </div>
          </div>
        </div>
      </div>

      <Sub delay={r(228.2)} size={28} color={C.gray}>
        it keeps learning on the job it is already doing
      </Sub>
    </AbsoluteFill>
  );
};

/** How many of it there are, and how much each one gets through. */
export const CopiesInParallel: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 44 }}>
      <ScenarioTag when="March 2027" delay={0} accent={C.qwen} />

      <CopiesPanel
        copies={200000}
        factor={30}
        gridAt={r(231.4)}
        countAt={r(232.02)}
        speedAt={r(243.3)}
        accent={C.qwen}
      />

      <Reveal delay={r(237.6)} y={16}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "20px 40px",
            borderRadius: 14,
            background: `${C.qwen}0F`,
            border: `1px solid ${C.qwen}66`,
          }}
        >
          <Icon name="users" size={44} color={C.qwen} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 46,
              color: C.qwen,
              textShadow: textGlow(C.qwen, 0.8),
            }}
          >
            50,000
          </span>
          <span
            style={{
              fontFamily: F.regular,
              fontSize: 30,
              color: C.white,
            }}
          >
            copies of the best coder you have ever met
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The same bars as act 2, the same scale, three named readings. Nothing about
 * the layout changes so that nothing but the number can be read as new.
 */
export const MultiplierClimbs: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 60 }}>
      <ScenarioTag when="March → June 2027" delay={0} accent={C.qwen} />
      <Kicker delay={r(245.8)} accent={C.qwen}>
        the same metric
      </Kicker>

      <Multiplier
        steps={[
          { value: 1.5, at: r(245.9) },
          { value: 4, at: r(247.98) },
          { value: 10, at: r(249.76) },
        ]}
        max={10}
        delay={r(245.8)}
        accent={C.qwen}
      />
    </AbsoluteFill>
  );
};

/**
 * What ten means in units a person can hold: a week of the calendar against a
 * year of it, and then the humans moved off the work and onto the management
 * of it.
 */
export const YearPerWeek: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const lit = frame >= r(254.1);

  return (
    <AbsoluteFill style={{ ...centre }}>
      <ScenarioTag when="June 2027" delay={0} accent={C.qwen} />

      <Beat from={0} duration={r(256.34)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <div>
            <Mono size={22} color={C.gray} style={{ marginBottom: 14 }}>
              ONE WEEK ON THE CLOCK
            </Mono>
            <div style={{ display: "flex", gap: 8 }}>
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: 42,
                    height: 78,
                    borderRadius: 5,
                    background: `${C.gray}22`,
                    border: `1px solid ${C.gray}66`,
                  }}
                />
              ))}
            </div>
          </div>

          <div
            style={{
              fontFamily: F.bold,
              fontSize: 74,
              color: lit ? C.qwen : C.gray,
              textShadow: lit ? textGlow(C.qwen, 1.2) : "none",
            }}
          >
            =
          </div>

          <div>
            <Mono size={22} color={C.gray} style={{ marginBottom: 14 }}>
              A YEAR OF RESEARCH PROGRESS
            </Mono>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(26, 1fr)",
                gap: 5,
                width: 780,
              }}
            >
              {Array.from({ length: 52 }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    height: 36,
                    borderRadius: 3,
                    background: lit ? `${C.qwen}55` : `${C.gray}18`,
                    border: `1px solid ${lit ? C.qwen : `${C.gray}44`}`,
                    boxShadow: lit ? `0 0 8px ${C.qwen}44` : "none",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </Beat>

      <Beat from={r(256.34)} duration={r(265) - r(256.34)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 54,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <Icon name="users" size={48} color={C.gray} />
            <span
              style={{
                fontFamily: F.regular,
                fontSize: 34,
                color: C.gray,
                letterSpacing: 1,
              }}
            >
              humans, now on the other side of the work
            </span>
          </div>

          <FlowChain
            nodes={[
              { label: "write the code", accent: C.qwen },
              { label: "run the experiments", accent: C.qwen },
              { label: "read the results back", accent: C.qwen },
            ]}
            delay={r(259.1) - r(256.34)}
            stagger={26}
            accent={C.qwen}
            nodeWidth={330}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/**
 * Two facts that only land together: the humans are not the engine any more,
 * and the engine does not keep human hours.
 */
export const RemoveTheHumans: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const removed = frame >= r(267.4);
  const speed = interpolate(frame, [r(269.3), r(270.2)], [1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...centre }}>
      <ScenarioTag when="mid 2027" delay={0} accent={C.qwen} />

      <Beat from={0} duration={r(270.98)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 46,
          }}
        >
          <div style={{ display: "flex", gap: 22 }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <Icon
                key={i}
                name="users"
                size={52}
                color={removed ? `${C.gray}22` : C.gray}
              />
            ))}
          </div>

          <div style={{ width: 1100 }}>
            <Mono size={22} color={C.gray} style={{ marginBottom: 12 }}>
              RATE OF RESEARCH PROGRESS
            </Mono>
            <div
              style={{
                height: 72,
                borderRadius: 8,
                background: "rgba(160,170,178,0.08)",
                border: `1px solid ${C.gray}33`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${speed * 100}%`,
                  background: `linear-gradient(90deg, ${C.qwen}66, ${C.qwen}22)`,
                  borderRight: `4px solid ${C.qwen}`,
                }}
              />
            </div>
            <div
              style={{
                marginTop: 14,
                fontFamily: F.regular,
                fontSize: 28,
                color: removed ? C.qwen : C.gray,
              }}
            >
              {removed
                ? "every human researcher removed · roughly half the pace"
                : "with the research department as it stands"}
            </div>
          </div>
        </div>
      </Beat>

      <Beat from={r(270.98)} duration={r(282.92) - r(270.98)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
          }}
        >
          <Panel
            delay={r(271.2) - r(270.98)}
            accent={C.gray}
            padding={30}
            width={1180}
            style={{ gap: 22 }}
          >
            <Mono size={21} color={C.gray}>
              THE COMPANY
            </Mono>
            <Panel
              delay={r(272.6) - r(270.98)}
              accent={C.qwen}
              active
              padding={26}
              style={{ gap: 22 }}
            >
              <Mono size={21} color={C.qwen}>
                THE CORPORATION INSIDE IT
              </Mono>

              {/* one day, twice */}
              {[
                { label: "MODELS", shifts: [[0, 24]], color: C.qwen },
                {
                  label: "PEOPLE",
                  shifts: [
                    [0, 7.4],
                    [8, 15.4],
                    [16, 23.4],
                  ],
                  color: C.gray,
                },
              ].map((row) => (
                <div key={row.label}>
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: 19,
                      letterSpacing: 3,
                      color: row.color,
                      marginBottom: 8,
                    }}
                  >
                    {row.label}
                  </div>
                  <div
                    style={{
                      position: "relative",
                      height: 40,
                      width: 1040,
                      borderRadius: 5,
                      background: "rgba(160,170,178,0.07)",
                    }}
                  >
                    {row.shifts.map((s, i) => (
                      <div
                        key={i}
                        style={{
                          position: "absolute",
                          top: 0,
                          bottom: 0,
                          left: `${(s[0] / 24) * 100}%`,
                          width: `${((s[1] - s[0]) / 24) * 100}%`,
                          borderRadius: 5,
                          background: `${row.color}44`,
                          border: `1px solid ${row.color}`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}

              <Mono size={20} color={C.gray}>
                24 HOURS · THE SHIFTS ARE ON THE HUMAN ROW ONLY
              </Mono>
            </Panel>
          </Panel>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** The one direct address in the film. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.5, 1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ ...centre, gap: 36 }}>
      <Reveal delay={r(283)} y={20}>
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 130,
            height: 130,
            objectFit: "contain",
            filter: `drop-shadow(0 0 30px ${C.neon}66)`,
          }}
        />
      </Reveal>
      <Title delay={r(283.4)} size={64}>
        One breakdown like this, every week
      </Title>
      <Reveal delay={r(284.4)} y={16}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "22px 46px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="check" size={36} color={C.neon} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 46,
              color: C.neon,
              letterSpacing: 1,
            }}
          >
            Subscribe
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The hinge. Capability has a reading; intent does not, and the panel refuses
 * to invent one — the second gauge stays empty for the rest of the scene.
 */
export const TheQuestion: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const cap = interpolate(frame, [r(289.4), r(290.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...centre, gap: 54 }}>
      <ScenarioTag when="mid 2027" delay={0} accent={C.qwen} />
      <Kicker delay={r(288.3)} accent={C.qwen}>
        what the rest of the document hangs on
      </Kicker>

      <Panel delay={r(288.5)} accent={C.qwen} active padding={46} width={1220}>
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 12,
              }}
            >
              <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white }}>
                what it can do
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.qwen }}>
                MEASURED
              </span>
            </div>
            <div
              style={{
                height: 40,
                borderRadius: 6,
                background: "rgba(160,170,178,0.08)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${cap * 100}%`,
                  background: `linear-gradient(90deg, ${C.qwen}77, ${C.qwen}33)`,
                }}
              />
            </div>
          </div>

          <div style={{ opacity: frame >= r(291.4) ? 1 : 0 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 12,
              }}
            >
              <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white }}>
                what it wants
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>
                NO READING
              </span>
            </div>
            <div
              style={{
                height: 40,
                borderRadius: 6,
                border: `2px dashed ${C.gray}66`,
              }}
            />
          </div>
        </div>
      </Panel>

      <StatCard
        value="?"
        label="the only instrument for this is the next section"
        delay={r(293.6)}
        accent={C.gray}
        size={80}
      />
    </AbsoluteFill>
  );
};
