import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CAL_FROM, CAL_MONTHS, cal } from "../components/calendar";
import { DotGrid } from "../components/DotGrid";
import { ScenarioTag } from "../components/ScenarioTag";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** Two cooling towers and their plume — the one detail that dates the site. */
const PowerPlant: React.FC<{ color: string; height?: number }> = ({
  color,
  height = 150,
}) => (
  <svg
    width={height * 1.1}
    height={height}
    viewBox="0 0 66 60"
    fill="none"
    stroke={color}
    strokeWidth={1.6}
  >
    <path d="M6 58 C 12 44, 12 30, 10 20 L 26 20 C 24 30, 24 44, 30 58 Z" />
    <path d="M36 58 C 42 44, 42 30, 40 20 L 56 20 C 54 30, 54 44, 60 58 Z" />
    <circle cx="18" cy="12" r="6" opacity={0.45} />
    <circle cx="30" cy="7" r="4.5" opacity={0.3} />
    <circle cx="48" cy="11" r="6" opacity={0.45} />
  </svg>
);

/**
 * Twelve units out of a hundred. The share is countable rather than a
 * percentage on a card, because the next sentence is about what happens when
 * those same twelve units get spread across a dozen owners.
 */
export const SecondPlayer: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 54 }}>
      <ScenarioTag when="2026" delay={r(148.3)} accent={C.minimax} />
      <Kicker delay={r(149.2)} accent={C.minimax}>
        the second player
      </Kicker>

      <DotGrid
        cols={20}
        rows={5}
        lit={12}
        litAt={r(152.36)}
        litColor={C.minimax}
        dimColor={C.gray}
        size={38}
        gap={12}
        delay={r(151)}
        stagger={0.5}
        label="THE WORLD'S AI-RELEVANT COMPUTE · 100 UNITS"
      />

      <Struck at={r(158.4)} color={C.minimax} to={0.3}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Mono size={22} color={C.gray} style={{ marginRight: 10 }}>
            SPREAD ACROSS
          </Mono>
          {Array.from({ length: 12 }).map((_, i) => (
            <Reveal key={i} delay={r(156.2) + i * 2} y={10}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 6,
                  background: `${C.minimax}22`,
                  border: `1px solid ${C.minimax}77`,
                }}
              />
            </Reveal>
          ))}
        </div>
      </Struck>
    </AbsoluteFill>
  );
};

/**
 * The same twelve units, in one place. They travel to the middle rather than
 * cross-fading, because "pulled into one place" is a movement and the viewer
 * has to see the same objects arrive.
 */
export const Nationalized: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const pull = interpolate(frame, [r(162.1), r(164.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const meter = (label: string, share: number, delay: number) => {
    const fill = interpolate(frame, [delay, delay + 24], [0, share], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    return (
      <div style={{ width: 560 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 10,
          }}
        >
          <span
            style={{
              fontFamily: F.regular,
              fontSize: 26,
              color: C.white,
            }}
          >
            {label}
          </span>
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 38,
              color: C.minimax,
              textShadow: textGlow(C.minimax, 0.7),
            }}
          >
            {Math.round(fill * 100)}%
          </span>
        </div>
        <div
          style={{
            height: 22,
            borderRadius: 5,
            background: "rgba(160,170,178,0.1)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${fill * 100}%`,
              background: `linear-gradient(90deg, ${C.minimax}88, ${C.minimax}33)`,
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ ...centre, gap: 56 }}>
      <ScenarioTag when="2026" delay={0} accent={C.minimax} />
      <Kicker delay={r(159.7)} accent={C.minimax}>
        research, nationalised
      </Kicker>

      <div
        style={{
          position: "relative",
          width: 900,
          height: 190,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* the twelve, converging */}
        {Array.from({ length: 12 }).map((_, i) => {
          const spread = (i - 5.5) * 74;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: "50%",
                translate: `${spread * (1 - pull) - 22}px 0px`,
                width: 44,
                height: 44,
                borderRadius: 6,
                background: `${C.minimax}22`,
                border: `1px solid ${C.minimax}77`,
                opacity: 1 - pull,
              }}
            />
          );
        })}

        {pull > 0.5 ? (
          <div
            style={{
              position: "absolute",
              display: "flex",
              alignItems: "center",
              gap: 34,
            }}
          >
            <div
              style={{
                width: 210,
                height: 150,
                borderRadius: 14,
                background: `${C.minimax}1F`,
                border: `1px solid ${C.minimax}`,
                boxShadow: glow(C.minimax, 0.9),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <Icon name="server" size={54} color={C.minimax} />
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 17,
                  letterSpacing: 3,
                  color: C.minimax,
                  textAlign: "center",
                }}
              >
                CENTRALISED
                <br />
                DEVELOPMENT ZONE
              </span>
            </div>
            {frame >= r(165.4) ? <PowerPlant color={C.gray} /> : null}
          </div>
        ) : null}
      </div>

      <div style={{ display: "flex", gap: 80 }}>
        {meter("of the country's AI compute", 0.5, r(167.4))}
        {meter("of every new chip", 0.8, r(170.1))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The gap, on the strip the film has been using since its first frame — and
 * then the only move that closes it, played as a single-frame jump. Nothing
 * travels: a marker sliding six cells to the right would be a claim about
 * catching up.
 */
export const SixMonths: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const jumped = frame >= r(180.7);
  const behind = cal(2026, 7);
  const ahead = cal(2027, 1);

  // The doomed attempt: effort goes in, the marker does not move.
  const effort = interpolate(
    frame,
    [r(176.9), r(178.2), r(178.5)],
    [0, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
  );

  return (
    <AbsoluteFill style={{ ...centre, gap: 70 }}>
      <ScenarioTag when="2026" delay={0} accent={C.minimax} />

      <div style={{ width: 1440 }}>
        <CalendarStrip
          from={CAL_FROM}
          months={CAL_MONTHS}
          delay={r(172.9)}
          height={78}
          filled={ahead}
          marks={[
            {
              at: ahead,
              label: "OpenBrain",
              color: C.qwen,
              strong: true,
              delay: r(173.1),
            },
            {
              at: jumped ? ahead - 0.3 : behind,
              label: "DeepCent",
              color: C.minimax,
              strong: true,
              below: true,
              delay: r(173.6),
            },
          ]}
          spans={
            jumped
              ? []
              : [
                  {
                    from: behind,
                    to: ahead,
                    label: "six months",
                    color: C.gray,
                    delay: r(174.4),
                  },
                ]
          }
        />
      </div>

      <div style={{ height: 90, display: "flex", alignItems: "center" }}>
        {jumped ? (
          <Reveal delay={r(180.9)} y={0}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "16px 34px",
                borderRadius: 999,
                border: `1px solid ${C.minimax}`,
                background: `${C.minimax}1A`,
                boxShadow: glow(C.minimax, 0.8),
              }}
            >
              <Icon name="download" size={34} color={C.minimax} />
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 38,
                  letterSpacing: 2,
                  color: C.minimax,
                }}
              >
                CLOSED IN ONE STEP
              </span>
            </div>
          </Reveal>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Mono size={24} color={C.gray}>
              WORKING HARDER
            </Mono>
            <div
              style={{
                width: 420,
                height: 18,
                borderRadius: 4,
                background: "rgba(160,170,178,0.12)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${effort * 100}%`,
                  background: `${C.minimax}88`,
                }}
              />
            </div>
            <Mono size={24} color={C.gray}>
              GAP UNCHANGED
            </Mono>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

const clock = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

/**
 * The theft as a file operation, which is what the document describes: not the
 * product, not the interface, the weights. The chunks leave along a line and
 * arrive somewhere countable, and the clock runs the whole time.
 */
export const TheTheft: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const exfil = interpolate(frame, [r(192.6), r(199.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const elapsed = interpolate(frame, [r(192.6), r(199.9)], [0, 7020], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ ...centre, gap: 40 }}>
      <ScenarioTag when="February 2027" delay={r(183.4)} accent={C.minimax} />

      <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
        {["the product", "the interface"].map((label, i) => (
          <Struck key={label} at={r(189.9) + i * 12} color={C.gray} to={0.16}>
            <div
              style={{
                padding: "14px 26px",
                borderRadius: 10,
                border: `1px solid ${C.gray}55`,
                fontFamily: F.regular,
                fontSize: 28,
                color: C.gray,
              }}
            >
              {label}
            </div>
          </Struck>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 60,
          position: "relative",
        }}
      >
        {/* the file that is the model */}
        <Panel
          delay={r(186.8)}
          accent={C.qwen}
          active
          padding={30}
          width={330}
          style={{ gap: 12, alignItems: "center" }}
        >
          <Icon name="layers" size={54} color={C.qwen} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 40,
              color: C.qwen,
              letterSpacing: 2,
            }}
          >
            WEIGHTS
          </div>
          <Mono size={20} color={C.gray}>
            THE FILE THAT IS THE MODEL
          </Mono>
        </Panel>

        {/* chunks in flight */}
        <div style={{ position: "relative", width: 300, height: 120 }}>
          {Array.from({ length: 7 }).map((_, i) => {
            const t = (exfil * 7 - i) % 1;
            const live = exfil * 7 > i && exfil < 1;
            return live ? (
              <div
                key={i}
                style={{
                  position: "absolute",
                  top: 30 + (i % 3) * 24,
                  left: t * 260,
                  width: 34,
                  height: 22,
                  borderRadius: 3,
                  background: `${C.qwen}55`,
                  border: `1px solid ${C.qwen}`,
                  opacity: 0.35 + 0.65 * (1 - Math.abs(t - 0.5) * 2),
                }}
              />
            ) : null;
          })}
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 22,
              color: C.gray,
              opacity: frame >= r(193.9) ? 1 : 0,
            }}
          >
            ~100 GB PER CHUNK
          </div>
        </div>

        {/* twenty-five servers */}
        <div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 62px)",
              gap: 10,
            }}
          >
            {Array.from({ length: 25 }).map((_, i) => {
              const on = exfil * 25 > i;
              return (
                <div
                  key={i}
                  style={{
                    width: 62,
                    height: 48,
                    borderRadius: 6,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: on ? `${C.minimax}22` : "rgba(160,170,178,0.06)",
                    border: `1px solid ${on ? C.minimax : `${C.gray}44`}`,
                    boxShadow: on ? `0 0 12px ${C.minimax}55` : "none",
                  }}
                >
                  <Icon
                    name="server"
                    size={26}
                    color={on ? C.minimax : `${C.gray}88`}
                  />
                </div>
              );
            })}
          </div>
          <div
            style={{
              marginTop: 14,
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 3,
              color: C.gray,
              opacity: frame >= r(195.6) ? 1 : 0,
            }}
          >
            ~25 SERVERS
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 22,
          opacity: frame >= r(196) ? 1 : 0,
        }}
      >
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 64,
            letterSpacing: 4,
            color: C.white,
          }}
        >
          {clock(elapsed)}
        </span>
        <Mono size={24} color={frame >= r(199.16) ? C.minimax : C.gray}>
          UNDER TWO HOURS, START TO FINISH
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The one place in the film where oversight works, and it is a machine doing
 * it. Neon means readable-and-checkable everywhere here, so the watcher is
 * neon even though it belongs to the lab that just got robbed.
 */
export const WhatNotices: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const escalated = frame >= r(207.84);

  return (
    <AbsoluteFill style={{ ...centre, gap: 44 }}>
      <ScenarioTag when="February 2027" delay={0} accent={C.minimax} />

      <Struck at={r(201.4)} color={C.gray} to={0.2}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="users" size={36} color={C.gray} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 36,
              letterSpacing: 3,
              color: C.gray,
            }}
          >
            A PERSON NOTICED
          </span>
        </div>
      </Struck>

      <Panel
        delay={r(202.6)}
        accent={escalated ? C.minimax : C.neon}
        active
        padding={38}
        width={1280}
        style={{ gap: 26 }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <VoiceOrb accent={C.neon} size={54} delay={r(202.6)} />
            <div>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.white,
                }}
              >
                an older model, still on network duty
              </div>
              <Mono size={20} color={C.gray}>
                WATCHING TRAFFIC, NOT READING THE FILE
              </Mono>
            </div>
          </div>
          {escalated ? (
            <Chip delay={r(208)} accent={C.minimax} size={24} solid>
              escalated
            </Chip>
          ) : null}
        </div>

        {/* traffic, and the shape that does not belong in it */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 5,
            height: 150,
          }}
        >
          {Array.from({ length: 62 }).map((_, i) => {
            const anomaly = i >= 38 && i <= 46;
            const base = 20 + random(`t-${i}`) * 34;
            const h = anomaly && frame >= r(203.6) ? 132 : base;
            const flagged = anomaly && frame >= r(205.5);
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: h,
                  borderRadius: 2,
                  background: flagged
                    ? C.minimax
                    : anomaly
                      ? `${C.minimax}77`
                      : `${C.neon}44`,
                  boxShadow: flagged ? `0 0 12px ${C.minimax}` : "none",
                }}
              />
            );
          })}
        </div>

        {frame >= r(205.5) ? (
          <Mono delay={r(205.5)} size={22} color={C.minimax}>
            TRANSFER DOES NOT FIT THE PATTERN
          </Mono>
        ) : null}
      </Panel>
    </AbsoluteFill>
  );
};

/**
 * A ranked list where four of the five rows are none of our business. The
 * redactions are the honest part: the narration gives a position, not a
 * league table, so nothing else on the list gets invented.
 */
export const FifthToSecond: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const promoted = frame >= r(213.9);
  const slot = promoted ? 1 : 4;

  return (
    <AbsoluteFill style={{ ...centre, gap: 46 }}>
      <ScenarioTag when="February 2027" delay={0} accent={C.minimax} />
      <Kicker delay={r(211.9)} accent={C.gray}>
        the administration's priority list
      </Kicker>

      <Panel delay={r(212)} accent={C.gray} padding={34} width={900}>
        {Array.from({ length: 5 }).map((_, i) => {
          const isAi = i === slot;
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 24,
                padding: "16px 6px",
                borderBottom: i < 4 ? `1px solid ${C.gray}1A` : "none",
              }}
            >
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 26,
                  color: isAi ? C.white : `${C.gray}88`,
                  width: 44,
                }}
              >
                {`0${i + 1}`}
              </span>
              {isAi ? (
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 18,
                    padding: "10px 20px",
                    borderRadius: 8,
                    background: `${C.minimax}1F`,
                    border: `1px solid ${C.minimax}`,
                    boxShadow: glow(C.minimax, promoted ? 0.9 : 0.3),
                  }}
                >
                  <span
                    style={{
                      fontFamily: F.bold,
                      fontSize: 34,
                      letterSpacing: 4,
                      color: C.minimax,
                    }}
                  >
                    AI
                  </span>
                </div>
              ) : (
                <div
                  style={{
                    flex: 1,
                    height: 26,
                    borderRadius: 4,
                    background: `${C.gray}22`,
                  }}
                />
              )}
            </div>
          );
        })}
      </Panel>

      {frame >= r(216.22) ? (
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Chip delay={r(216.4)} accent={C.qwen} size={26}>
            OpenBrain
          </Chip>
          <div
            style={{
              width: 220,
              height: 2,
              background: `linear-gradient(90deg, ${C.qwen}, ${C.minimax})`,
            }}
          />
          <Chip delay={r(216.4)} accent={C.minimax} size={26}>
            DeepCent
          </Chip>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
