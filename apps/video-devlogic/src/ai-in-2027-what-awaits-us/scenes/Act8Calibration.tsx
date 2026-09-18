import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono, Sub } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CAL_FROM, CAL_MONTHS, cal } from "../components/calendar";
import { Forecast } from "../components/Forecast";
import { PaceLanes } from "../components/PaceLanes";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** The strip, one last time, with the viewer standing on it. */
export const ShouldYouBelieve: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ ...centre, gap: 70 }}>
      <div style={{ width: 1480 }}>
        <CalendarStrip
          from={CAL_FROM}
          months={CAL_MONTHS}
          delay={r(540.5)}
          height={84}
          filled={cal(2026, 8)}
          fillFrom={r(540.7)}
          fillTo={r(542.6)}
          marks={[
            {
              at: cal(2026, 8),
              label: "you are here",
              sub: "2026",
              strong: true,
              color: C.neon,
              delay: r(542.6),
            },
          ]}
        />
      </div>

      {frame >= r(544.4) ? (
        <Reveal delay={r(544.5)} y={16}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "18px 34px",
              borderRadius: 12,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}0F`,
            }}
          >
            <Icon name="layers" size={34} color={C.neon} />
            <Mono size={24} color={C.neon} style={{ letterSpacing: 4 }}>
              ADDENDUM · ADDED BY THE AUTHORS
            </Mono>
          </div>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * The note, drawn as the distribution it describes. The tallest bar and the
 * halfway mark are not the same bar, which is the entire content of the
 * addendum and reads as an ordinary forecast rather than a retraction.
 */
export const TheNote: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 54 }}>
      <Reveal delay={r(547.6)} y={16}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "16px 32px",
            borderRadius: 10,
            border: `1px solid ${C.gray}66`,
          }}
        >
          <Mono size={22} color={C.gray} style={{ letterSpacing: 4 }}>
            AUTHORS' NOTE · NOVEMBER 2025
          </Mono>
        </div>
      </Reveal>

      <Forecast
        bars={[
          { label: "2027", mass: 1 },
          { label: "2028", mass: 0.88 },
          { label: "2029", mass: 0.66 },
          { label: "2030", mass: 0.46 },
          { label: "2031+", mass: 0.34 },
        ]}
        modeIndex={0}
        medianAt={1.35}
        delay={r(548.4)}
        medianAtFrame={r(554.6)}
        width={1120}
        height={280}
        accent={C.neon}
      />
    </AbsoluteFill>
  );
};

/**
 * What changed and what did not. The date is a chip that moves; the mechanism
 * is a block that does not, and the model names go under redaction because
 * the argument never needed them.
 */
export const MovedTheDate: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const moved = frame >= r(560.6);
  const redacted = frame >= r(565.4);

  return (
    <AbsoluteFill style={{ ...centre, gap: 60 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <Panel
          delay={r(558.9)}
          accent={C.neon}
          active
          padding={40}
          width={520}
          style={{ gap: 18, alignItems: "center" }}
        >
          <Icon name="lock" size={48} color={C.neon} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 46,
              letterSpacing: 4,
              color: C.neon,
              textShadow: textGlow(C.neon, 0.9),
            }}
          >
            THE MECHANISM
          </div>
          <Mono size={21} color={C.gray}>
            NOT WITHDRAWN
          </Mono>
        </Panel>

        <div style={{ width: 620 }}>
          <Mono size={21} color={C.gray} style={{ marginBottom: 22 }}>
            THE DATE
          </Mono>
          <div
            style={{
              position: "relative",
              height: 80,
              borderTop: `2px solid ${C.gray}55`,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 22,
                left: moved ? 340 : 0,
                padding: "14px 28px",
                borderRadius: 999,
                background: `${C.gray}22`,
                border: `1px solid ${C.gray}`,
                fontFamily: F.bold,
                fontSize: 30,
                color: C.white,
                whiteSpace: "nowrap",
              }}
            >
              2027
            </div>
            <div
              style={{
                position: "absolute",
                top: 34,
                right: 0,
                fontFamily: F.mono,
                fontSize: 22,
                color: moved ? C.neon : C.gray,
              }}
            >
              LATER
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Mono size={21} color={C.gray} style={{ marginRight: 12 }}>
          EVERY MODEL NAME IN THE DOCUMENT
        </Mono>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 150,
              height: 34,
              borderRadius: 5,
              background: redacted ? `${C.gray}55` : "transparent",
              border: `1px solid ${redacted ? "transparent" : `${C.gray}66`}`,
            }}
          />
        ))}
      </div>

      <Sub delay={r(566.2)} size={28} color={C.gray}>
        the argument does not need a single one of them to be real
      </Sub>
    </AbsoluteFill>
  );
};

/** The thesis, in three lanes on one clock. */
export const TheMechanism: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 56 }}>
      <Kicker delay={r(568.9)}>it says one thing</Kicker>

      <PaceLanes
        lanes={[
          {
            label: "the speed of human work",
            rate: 1,
            accent: C.gray,
            note: "the pace everything was built for",
          },
          {
            label: "the speed of compute",
            rate: 3.4,
            accent: C.qwen,
            note: "once the research is done by the models",
          },
          {
            label: "the institutions meant to respond",
            rate: 0.8,
            accent: C.neon,
            note: "calibrated for the old speed",
          },
        ]}
        from={r(573.4)}
        to={r(581.9)}
        delays={[r(570.3), r(576.4), r(578.4)]}
        width={1400}
      />
    </AbsoluteFill>
  );
};

const WatchCard: React.FC<{
  index: string;
  title: string;
  glyph: React.ReactNode;
  delay: number;
}> = ({ index, title, glyph, delay }) => (
  <Panel
    delay={delay}
    accent={C.neon}
    active
    padding={34}
    width={430}
    style={{ gap: 22, minHeight: 330 }}
  >
    <Mono size={20} color={`${C.neon}aa`}>
      {index}
    </Mono>
    <div
      style={{
        height: 120,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {glyph}
    </div>
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 32,
        lineHeight: 1.2,
        color: C.white,
      }}
    >
      {title}
    </div>
  </Panel>
);

/**
 * The recap, built out of pictures the film has already taught: the share
 * meter from act 4, the readable lines from act 6, the fork from act 7. Three
 * glyphs the viewer can now read without a caption.
 */
export const ThreeThings: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const share = interpolate(frame, [r(586), r(588.4)], [0.15, 0.82], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...centre, gap: 44 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Kicker delay={r(582.6)}>watch three things</Kicker>
        <Struck at={r(584.1)} color={C.gray} to={0.2}>
          <span
            style={{
              fontFamily: F.regular,
              fontSize: 30,
              letterSpacing: 2,
              color: C.gray,
            }}
          >
            the headlines
          </span>
        </Struck>
      </div>

      <div style={{ display: "flex", gap: 28 }}>
        <WatchCard
          index="01"
          title="how much of the frontier work the models are doing"
          delay={r(585.4)}
          glyph={
            <div style={{ width: 320 }}>
              <div
                style={{
                  height: 40,
                  borderRadius: 6,
                  background: "rgba(160,170,178,0.12)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${share * 100}%`,
                    background: `linear-gradient(90deg, ${C.qwen}88, ${C.qwen}33)`,
                    borderRight: `3px solid ${C.qwen}`,
                  }}
                />
              </div>
              <Mono size={19} color={C.gray} style={{ marginTop: 10 }}>
                MODELS · PEOPLE
              </Mono>
            </div>
          }
        />

        <WatchCard
          index="02"
          title="whether a person can still read what they are thinking"
          delay={r(589.7)}
          glyph={
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[1, 0.75, 0.9].map((w, i) => (
                  <div
                    key={i}
                    style={{
                      height: 10,
                      width: 170 * w,
                      borderRadius: 5,
                      background: `${C.neon}aa`,
                      boxShadow: `0 0 10px ${C.neon}55`,
                    }}
                  />
                ))}
              </div>
              <Icon name="ear" size={40} color={C.neon} />
            </div>
          }
        />

        <WatchCard
          index="03"
          title="who is in the room when someone has to choose"
          delay={r(595.9)}
          glyph={
            <svg width={220} height={110} viewBox="0 0 88 44" fill="none">
              <circle cx="10" cy="22" r="5" fill={C.neon} />
              <path
                d="M16 22 L52 8"
                stroke={C.danger}
                strokeWidth={2.4}
                strokeDasharray="6 6"
              />
              <path
                d="M16 22 L52 36"
                stroke={C.neon}
                strokeWidth={2.4}
                strokeDasharray="6 6"
              />
              <rect x="56" y="2" width="26" height="12" rx="3" stroke={C.danger} strokeWidth={1.6} />
              <rect x="56" y="30" width="26" height="12" rx="3" stroke={C.neon} strokeWidth={1.6} />
            </svg>
          }
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Last frame of the film: the three answers feeding the fork, and the calendar
 * going dark underneath them without being mentioned again.
 */
export const WhichEnding: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const fade = interpolate(frame, [r(603.4), r(605.2)], [0.55, 0.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...centre, gap: 60 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        {["01", "02", "03"].map((n, i) => (
          <Chip key={n} delay={r(600.6) + i * 6} accent={C.neon} size={30}>
            {n}
          </Chip>
        ))}
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.gray }}>→</span>
        <div style={{ display: "flex", gap: 20 }}>
          <div
            style={{
              padding: "18px 30px",
              borderRadius: 10,
              border: `1px solid ${C.danger}`,
              background: `${C.danger}12`,
              fontFamily: F.bold,
              fontSize: 30,
              letterSpacing: 2,
              color: C.danger,
              boxShadow: glow(C.danger, 0.4),
            }}
          >
            ENDING A
          </div>
          <div
            style={{
              padding: "18px 30px",
              borderRadius: 10,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}12`,
              fontFamily: F.bold,
              fontSize: 30,
              letterSpacing: 2,
              color: C.neon,
              boxShadow: glow(C.neon, 0.4),
            }}
          >
            ENDING B
          </div>
        </div>
      </div>

      <div style={{ width: 1440, opacity: fade }}>
        <CalendarStrip
          from={CAL_FROM}
          months={CAL_MONTHS}
          delay={r(600.7)}
          height={70}
          filled={cal(2026, 8)}
        />
      </div>
    </AbsoluteFill>
  );
};
