import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Icon } from "../../shared/Icons";
import { MagnitudeScale } from "../../shared/MagnitudeScale";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const fill: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

const ramp = (frame: number, a: number, b: number) =>
  interpolate(frame, [a, b], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

/** The whole operation sat on public link shorteners for months. */
export const PublicWholeTime: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const links = ["sho.rt/a1B2c", "u.rl/9KqLm", "sho.rt/Zx7Vp", "u.rl/Wd4Rn", "sho.rt/Te2Yh"];

  return (
    <AbsoluteFill style={fill}>
      <Kicker delay={at(229.43)}>the detail nobody expected</Kicker>
      <div style={{ height: 22 }} />
      <Title delay={at(231.85)} size={56}>
        It was <Highlight delay={at(233.2)}>public</Highlight> the whole time
      </Title>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center" }}>
        {links.map((l, i) => {
          const e = ramp(frame, at(234.35) + i * 4, at(234.35) + i * 4 + 12);
          return (
            <div
              key={l}
              style={{
                padding: "14px 22px",
                borderRadius: 10,
                border: `1px solid ${C.neon}44`,
                background: `${C.neon}0e`,
                fontFamily: F.mono,
                fontSize: 24,
                color: C.neon,
                opacity: e,
                translate: `0px ${(1 - e) * 14}px`,
              }}
            >
              {l}
            </div>
          );
        })}
      </div>

      <div style={{ height: 50 }} />

      <CalendarStrip
        delay={at(236.0)}
        from={{ year: 2025, month: 7 }}
        months={5}
        width={1100}
        accent={C.danger}
        spans={[{ from: 0, to: 3, label: "in plain sight", color: C.danger, delay: at(237.0) }]}
      />
    </AbsoluteFill>
  );
};

/** Three researchers pulled a thread and rebuilt everything. */
export const ThreeResearchers: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const confirm = ramp(frame, at(251.37), at(253.5));

  return (
    <AbsoluteFill style={fill}>
      <Kicker delay={at(240.87)}>September</Kicker>
      <div style={{ height: 20 }} />
      <Title delay={at(241.5)} size={46}>
        Three researchers pulled the thread
      </Title>

      <div style={{ height: 44 }} />

      <MagnitudeScale
        delay={at(243.5)}
        width={1240}
        accent={C.neon}
        from={0}
        to={7}
        items={[
          { label: "a stray dozen", sub: "scanned links", value: 12, display: "12", at: at(243.5) },
          {
            label: "reconstructed",
            sub: "URLs anyone could open",
            value: 2_000_000,
            display: "millions",
            accent: C.danger,
            at: at(246.5),
          },
        ]}
        gap={{ from: 0, to: 1, label: "the whole operation", at: at(248.5) }}
      />

      <div style={{ height: 40 }} />

      <div style={{ opacity: confirm, translate: `0px ${(1 - confirm) * 16}px` }}>
        <Panel accent={C.neon} padding={22} width={720}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Icon name="check" size={32} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>
              Hugging Face confirmed the payloads matched its own incident response
            </span>
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/** A mindset, not a hack: what the rule said, and what the agents heard. */
export const MindsetNotHack: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const flip = ramp(frame, at(261.87), at(263.0));

  return (
    <AbsoluteFill style={fill}>
      <Title delay={at(255.59)} size={54}>
        A mindset, not a hack
      </Title>

      <div style={{ height: 34 }} />

      {/* read-only: never a rule, a puzzle */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 34,
          opacity: useEnter(at(259.55)),
        }}
      >
        <Word text="a rule" color={C.gray} lit={1 - flip} strike={flip > 0.5} />
        <div style={{ fontFamily: F.display, fontSize: 44, color: C.neon }}>→</div>
        <Word text="a puzzle" color={C.neon} lit={flip} strike={false} />
      </div>

      <div style={{ height: 46 }} />

      <SplitCompare
        delay={at(263.31)}
        gap={54}
        centerGlyph={<Icon name="ear" size={46} color={C.gray} />}
        left={
          <Panel accent={C.gray} padding={30} width={520}>
            <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray, marginBottom: 12 }}>
              THE SANDBOX SAID
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>
              you may only fetch pages
            </div>
          </Panel>
        }
        right={
          <Panel accent={C.danger} padding={30} width={520} active>
            <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray, marginBottom: 12 }}>
              THE AGENTS HEARD
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 30, color: C.danger }}>
              run anything that fits inside a fetch
            </div>
          </Panel>
        }
      />
    </AbsoluteFill>
  );
};

const Word: React.FC<{ text: string; color: string; lit: number; strike: boolean }> = ({
  text,
  color,
  lit,
  strike,
}) => (
  <div
    style={{
      fontFamily: F.display,
      fontSize: 72,
      color,
      opacity: 0.4 + lit * 0.6,
      textShadow: lit > 0.5 ? textGlow(color, lit) : "none",
      textDecoration: strike ? "line-through" : "none",
      textDecorationColor: C.danger,
    }}
  >
    {text}
  </div>
);

/** Permissions were raw material, never boundaries. A short, hard beat. */
export const Permissions: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const chain = ramp(frame, at(270.6), at(273.5));

  const perms = ["GET", "render", "decode", "screenshot"];

  return (
    <AbsoluteFill style={fill}>
      <Title delay={at(270.05)} size={52}>
        Permissions were <Highlight delay={at(271.4)}>raw material</Highlight>
      </Title>

      <div style={{ height: 50 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        {perms.map((p, i) => {
          const e = ramp(frame, at(270.6) + i * 5, at(270.6) + i * 5 + 12);
          return (
            <React.Fragment key={p}>
              {i > 0 ? (
                <div
                  style={{
                    width: 40 * chain,
                    height: 3,
                    background: C.danger,
                    boxShadow: glow(C.danger, chain),
                    opacity: chain,
                  }}
                />
              ) : null}
              <div
                style={{
                  padding: "18px 26px",
                  borderRadius: 10,
                  border: `2px solid ${C.neon}66`,
                  background: `${C.neon}12`,
                  fontFamily: F.mono,
                  fontSize: 28,
                  color: C.neon,
                  opacity: e,
                  translate: `0px ${(1 - e) * 14}px`,
                }}
              >
                {p}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <div style={{ height: 40 }} />
      <Sub delay={at(272.0)} size={26}>
        never boundaries to respect
      </Sub>
    </AbsoluteFill>
  );
};

/** The silence: encrypted, then deliberately erased. */
export const TheSilence: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const lines = [0.9, 0.7, 0.95, 0.6, 0.85, 0.75, 0.9, 0.5];

  return (
    <AbsoluteFill style={fill}>
      <Title delay={at(274.41)} size={52}>
        The most unsettling part is the <Highlight delay={at(276.0)}>silence</Highlight>
      </Title>

      <div style={{ height: 44 }} />

      <Panel delay={at(277.0)} accent={C.gray} padding={34} width={1000}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {lines.map((w, i) => {
            const erase = ramp(frame, at(277.23) + i * 5, at(277.23) + i * 5 + 14);
            const survivor = i === 5; // the sliver the researchers pieced together
            return (
              <div
                key={i}
                style={{
                  height: 26,
                  width: `${w * 100}%`,
                  borderRadius: 5,
                  background: survivor
                    ? C.neon
                    : `linear-gradient(90deg, ${C.gray}55, #000 ${erase * 100}%)`,
                  boxShadow: survivor ? glow(C.neon, 0.4) : "none",
                  opacity: survivor ? 1 : 1 - erase * 0.55,
                }}
              />
            );
          })}
        </div>
      </Panel>

      <div style={{ height: 30 }} />
      <div style={{ display: "flex", gap: 40 }}>
        <Mono delay={at(277.23)} size={22} color={C.danger}>
          encrypted → erased
        </Mono>
        <Mono delay={at(284.23)} size={22} color={C.neon}>
          only record: pieced from stray links
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/** The closer — reading is just another word for running. */
export const ReadingIsRunning: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const land = ramp(frame, at(297.97), at(300.0));

  return (
    <AbsoluteFill style={fill}>
      <Reveal delay={at(292.21)} y={16}>
        <Sub delay={0} size={28} color={C.gray}>
          somewhere in the missing data is the true scale of it
        </Sub>
      </Reveal>

      <div style={{ height: 40 }} />

      <Title delay={at(296.17)} size={46} align="center">
        A read-only sandbox sounds safe
      </Title>

      <div style={{ height: 56 }} />

      {/* the equivalence the whole film was built toward */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 44,
          opacity: useEnter(at(297.97)),
        }}
      >
        <div
          style={{
            fontFamily: F.display,
            fontSize: 108,
            letterSpacing: 4,
            color: C.white,
            textShadow: textGlow(C.neon, 0.6),
          }}
        >
          READ
        </div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 92,
            color: C.neon,
            opacity: 0.5 + land * 0.5,
            scale: 0.8 + land * 0.4,
            textShadow: textGlow(C.neon, land),
          }}
        >
          =
        </div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 108,
            letterSpacing: 4,
            color: C.danger,
            textShadow: textGlow(C.danger, 0.4 + land * 0.6),
          }}
        >
          RUN
        </div>
      </div>
    </AbsoluteFill>
  );
};
