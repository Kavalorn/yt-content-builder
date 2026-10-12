import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { Funnel } from "../../shared/Funnel";
import { HubSpokes } from "../../shared/HubSpokes";
import { Icon } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { Highlight, Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { FUNNEL, LAYER_COLORS, layerBands } from "../components/layers";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** One of the three simultaneous views: a titled panel in its layer's colour. */
const ViewPanel: React.FC<{ at: number; title: string; color: string; children: React.ReactNode }> = ({
  at,
  title,
  color,
  children,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 540,
        height: 560,
        borderRadius: 28,
        padding: "34px 34px",
        background: "rgba(26, 30, 35, 0.92)",
        border: `2px solid ${color}`,
        boxShadow: glow(color, 0.35 * e),
        opacity: e,
        translate: `0px ${(1 - e) * 30}px`,
        display: "flex",
        flexDirection: "column",
        gap: 26,
      }}
    >
      <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{title}</div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>{children}</div>
    </div>
  );
};

const Bars: React.FC<{ w: string[]; color: string }> = ({ w, color }) => (
  <>
    {w.map((x, i) => (
      <div key={i} style={{ width: x, height: 11, borderRadius: 6, background: color }} />
    ))}
  </>
);

/**
 * The weirdness: three panels for the three experiences of the same moment —
 * a clumsy chat, a modest bump, a curve going vertical — each landing on its
 * own sentence.
 */
export const Weirdness: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bump = interpolate(frame, [r(312.2), r(313.2)], [0, 1], { ...clamp, easing: EASE });
  const clumsy = interpolate(frame, [r(308.5), r(309.0)], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Title delay={r(303.2)} size={64}>
        the <Highlight delay={r(303.6)}>weirdness</Highlight> of this moment
      </Title>
      <div style={{ display: "flex", gap: 34 }}>
        <ViewPanel at={r(305.9)} title="most of the public" color={LAYER_COLORS[1]}>
          <div style={{ display: "flex", gap: 6 }}>
            {[0, 1, 2, 3].map((i) => (
              <PersonGlyph key={i} size={64} color={LAYER_COLORS[0]} fill={0.6} />
            ))}
          </div>
          <div style={{ opacity: clumsy, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ alignSelf: "flex-end", width: "62%", padding: 16, borderRadius: 16, background: `${C.teal}44`, display: "flex", flexDirection: "column", gap: 10 }}>
              <Bars w={["90%", "55%"]} color={`${C.white}88`} />
            </div>
            <div style={{ width: "80%", padding: 16, borderRadius: 16, background: C.panel, display: "flex", alignItems: "center", gap: 14 }}>
              <Icon name="alert" size={34} color={C.qwen} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                <Bars w={["85%", "40%", "70%"]} color={`${C.gray}77`} />
              </div>
            </div>
          </div>
        </ViewPanel>

        <ViewPanel at={r(311.7)} title="most professionals" color={C.teal}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 50, height: 250 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <div style={{ width: 110, height: 170, borderRadius: "12px 12px 0 0", background: `${C.gray}55` }} />
              <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>BEFORE</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 110,
                  height: 170 + 40 * bump,
                  borderRadius: "12px 12px 0 0",
                  background: `linear-gradient(0deg, ${C.teal}88, ${C.teal})`,
                }}
              />
              <span style={{ fontFamily: F.mono, fontSize: 20, color: C.teal }}>WITH AI</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 14, justifyContent: "center" }}>
            <Chip delay={r(314.1)} size={24} accent={C.teal}>
              useful
            </Chip>
            <Reveal delay={r(314.8)} y={8}>
              <span
                style={{
                  fontFamily: F.regular,
                  fontSize: 26,
                  color: C.gray,
                  textDecoration: "line-through",
                  textDecorationColor: C.danger,
                }}
              >
                life-changing
              </span>
            </Reveal>
          </div>
        </ViewPanel>

        <ViewPanel at={r(315.9)} title="a tiny sliver" color={C.neon}>
          <FunctionPlot
            curves={[{ color: C.neon, f: (x) => (Math.exp(7 * x) - 1) / (Math.exp(7) - 1) }]}
            xRange={[0, 1]}
            yRange={[0, 1]}
            width={460}
            height={360}
            delay={r(316.3)}
            drawDuration={50}
          />
        </ViewPanel>
      </div>
    </AbsoluteFill>
  );
};

/** A person with a speech bubble that lands at `at`, and an "honest" stamp after it. */
const Speaker: React.FC<{ at: number; honestAt: number; text: string; color: string; flip?: boolean }> = ({
  at,
  honestAt,
  text,
  color,
  flip,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: flip ? "flex-end" : "flex-start", gap: 26, width: 640 }}>
      <div
        style={{
          opacity: e,
          translate: `0px ${(1 - e) * 18}px`,
          padding: "30px 36px",
          borderRadius: 30,
          border: `2px solid ${color}`,
          background: `${color}18`,
          fontFamily: F.bold,
          fontSize: 50,
          lineHeight: 1.15,
          color: C.white,
          textAlign: flip ? "right" : "left",
        }}
      >
        &ldquo;{text}&rdquo;
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 24, flexDirection: flip ? "row-reverse" : "row" }}>
        <PersonGlyph size={150} color={color} fill={0.75} />
        <Chip delay={honestAt} size={28} accent={C.neon}>
          ✓ honest
        </Chip>
      </div>
    </div>
  );
};

/**
 * One technology at the centre with the three pictures it produces wired out
 * of it — then two people arguing from two of those pictures, and both of
 * them marked honest.
 */
export const SameTech: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const spin = interpolate(frame, [r(323.2), r(326.0)], [0, 360], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(323.08)}>
        <HubSpokes
          hub={{ label: "same AI", sub: "same moment", accent: C.neon }}
          spokes={[
            { label: "a clumsy chatbot", accent: LAYER_COLORS[1], at: r(320.4) },
            { label: "a modest boost", accent: C.teal, at: r(320.8) },
            { label: "a vertical curve", accent: C.neon, at: r(321.2) },
          ]}
          width={1600}
          height={700}
          delay={r(320.2)}
        />
      </Phase>
      <Phase from={r(323.08)} to={r(333.34) + 12}>
        <SplitCompare
          delay={r(323.2)}
          gap={120}
          left={<Speaker at={r(326.0)} honestAt={r(331.0)} text="overhyped autocomplete" color={LAYER_COLORS[1]} />}
          right={<Speaker at={r(328.6)} honestAt={r(331.3)} text="rewriting science" color={C.neon} flip />}
          centerGlyph={
            <div style={{ transform: `rotate(${spin}deg)` }}>
              <Icon name="repeat" size={70} color={C.gray} />
            </div>
          }
        />
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The two speakers placed on the funnel at their depths, the recap of the
 * four counts one per sentence, and the bottom layer pulling away from the
 * rest on "the distance keeps growing".
 */
export const Depths: SceneComponent = ({ start }) => {
  const r = rel(start);
  const bands = layerBands([
    { value: "6B", label: "barely touched it", sub: undefined, labelAt: r(336.3) },
    { value: "≤ 2B", label: "free tier", sub: undefined, labelAt: r(338.3) },
    { value: "20M", label: "math & code", sub: undefined, labelAt: r(340.3) },
    { value: "5,000", label: "inside the labs", sub: undefined, labelAt: r(341.9) },
  ]);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Funnel
        bands={bands}
        {...FUNNEL}
        delay={0}
        stagger={3}
        marker={[
          { label: "“overhyped”", accent: LAYER_COLORS[1], stops: [{ band: 1, at: r(333.6) }] },
          { label: "“rewriting science”", accent: C.neon, stops: [{ band: 3, at: r(334.3) }] },
        ]}
        pull={{ from: 3, amount: 130, at: r(344.4), duration: 75, label: "PULLING AWAY" }}
        flow
        flowAt={r(333.5)}
        survive={[1, 0.3, 0.1, 0.035]}
        particles={100}
      />
    </AbsoluteFill>
  );
};

/**
 * The one question before an opinion: a half-finished "AI is…" with a
 * question mark on it, then a pin scanning the funnel for where the speaker
 * stands, and filter one named as what to do about it.
 */
export const WhichLayer: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const caret = Math.floor(frame / 15) % 2 === 0;
  const q = interpolate(frame, [r(351.8), r(352.3)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(354.26)} style={{ flexDirection: "row", gap: 40 }}>
        <Reveal delay={r(350.1)}>
          <PersonGlyph size={220} color={C.white} fill={0.8} />
        </Reveal>
        <Reveal delay={r(350.4)} x={-20} y={0}>
          <div
            style={{
              position: "relative",
              padding: "44px 56px",
              borderRadius: 36,
              border: `2px solid ${C.gray}`,
              background: "rgba(26, 30, 35, 0.92)",
              fontFamily: F.bold,
              fontSize: 84,
              color: C.white,
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            AI is
            <span style={{ width: 18, height: 80, background: C.white, opacity: caret ? 0.9 : 0 }} />
            <div
              style={{
                position: "absolute",
                right: -40,
                top: -40,
                width: 96,
                height: 96,
                borderRadius: "50%",
                background: C.qwen,
                color: C.bg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 64,
                opacity: q,
                translate: `0px ${(1 - q) * 14}px`,
                boxShadow: glow(C.qwen, 0.8),
              }}
            >
              ?
            </div>
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(354.26)} to={r(359.1) + 12} style={{ flexDirection: "column", gap: 30 }}>
        <Kicker delay={r(356.5)}>filter 1 · ambition</Kicker>
        <Funnel
          bands={layerBands().map((b) => ({ ...b, sub: undefined }))}
          {...FUNNEL}
          height={620}
          delay={r(354.3)}
          stagger={3}
          marker={{
            label: "me?",
            stops: [
              { band: 0, at: r(354.5) },
              { band: 1, at: r(355.1) },
              { band: 2, at: r(355.6) },
              { band: 1, at: r(356.2) },
            ],
          }}
        />
      </Phase>
    </AbsoluteFill>
  );
};

const PROBLEMS = ["a whole system to rebuild", "a proof nobody has finished", "a backlog you care about"];

/**
 * The advice, acted out: the paragraph-sized ask is struck off, big problems
 * stack up in its place, and the "you" pin slides further down the funnel as
 * each one lands.
 */
export const HowFarDown: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(360.0), r(360.6)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 60 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, width: 720 }}>
        <Reveal delay={r(359.3)}>
          <div
            style={{
              position: "relative",
              padding: "22px 28px",
              borderRadius: 18,
              border: `1.5px solid ${C.gray}66`,
              fontFamily: F.mono,
              fontSize: 28,
              color: C.gray,
              opacity: 1 - 0.5 * strike,
            }}
          >
            › rewrite this paragraph
            <div
              style={{
                position: "absolute",
                left: 20,
                right: 20,
                top: "50%",
                height: 4,
                background: C.danger,
                transform: `scaleX(${strike})`,
                transformOrigin: "left center",
              }}
            />
          </div>
        </Reveal>
        <div style={{ height: 20 }} />
        {PROBLEMS.map((p, i) => (
          <Reveal key={p} delay={r(361.7) + i * 22} y={20}>
            <div
              style={{
                padding: "30px 34px",
                borderRadius: 20,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}14`,
                boxShadow: glow(C.neon, 0.5),
                fontFamily: F.bold,
                fontSize: 36,
                color: C.white,
              }}
            >
              {p}
            </div>
          </Reveal>
        ))}
      </div>
      <Funnel
        bands={layerBands()}
        width={640}
        height={600}
        gutter={200}
        labelWidth={20}
        neck={FUNNEL.neck}
        curve={FUNNEL.curve}
        showLabels={false}
        delay={r(359.2)}
        stagger={3}
        marker={{
          label: "you",
          accent: C.neon,
          stops: [
            { band: 1, at: r(359.6) },
            { band: 1.7, at: r(362.0) },
            { band: 2.3, at: r(362.8) },
            { band: 2.8, at: r(363.6) },
          ],
        }}
      />
    </AbsoluteFill>
  );
};
