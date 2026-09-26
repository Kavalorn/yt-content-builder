import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FlowChain, type FlowNode } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { CountUp } from "../../shared/Stat";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";
import { LinkGlyph, ScreenshotGlyph } from "../components/Glyphs";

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

const enterAt = (frame: number, delay: number, dur = 12) =>
  interpolate(frame, [delay, delay + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

/**
 * Cold open (CLAUDE.md rule 4). The number and the enclosure carry the whole
 * claim; the narration says "broke out", so the picture must *show* the break
 * rather than repeat the words. 700 dots sit caged behind a READ-ONLY wall, the
 * wall cracks, a stream leaks across to Hugging Face — and the thing that made
 * the gap turns out to be a camera.
 */
export const ColdOpen: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const COLS = 35;
  const ROWS = 20; // 700 agents, drawn as themselves
  const breach = ramp(frame, at(5.4), at(7.0));
  const leak = ramp(frame, at(6.2), at(9.4));
  const keyIn = ramp(frame, at(8.28), at(9.8));

  return (
    <AbsoluteFill style={fill}>
      <Reveal delay={off(0.4)} y={20}>
        <Kicker delay={0}>July · OpenAI agent evaluation</Kicker>
      </Reveal>

      <div style={{ height: 34 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        {/* The sandbox and its caged population. */}
        <div style={{ position: "relative" }}>
          <div
            style={{
              position: "absolute",
              top: -30,
              left: 4,
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 3,
              color: C.gray,
            }}
          >
            READ-ONLY SANDBOX
          </div>
          <div
            style={{
              position: "relative",
              padding: 22,
              borderRadius: 14,
              border: `1.5px solid ${C.neon}55`,
              background: "rgba(11,16,22,0.75)",
              boxShadow: `inset 0 0 60px ${C.neon}12`,
              maskImage:
                breach > 0
                  ? `linear-gradient(90deg, #000 ${100 - breach * 26}%, transparent 100%)`
                  : undefined,
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${COLS}, 9px)`,
                gap: 5,
              }}
            >
              {Array.from({ length: COLS * ROWS }, (_, i) => {
                const app = enterAt(frame, at(0.6) + (i % COLS) * 0.4, 8);
                const shimmer = 0.72 + 0.28 * Math.sin(i * 1.7 + frame * 0.06);
                return (
                  <div
                    key={i}
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 2,
                      background: C.neon,
                      opacity: app * shimmer,
                      boxShadow: glow(C.neon, 0.2),
                    }}
                  />
                );
              })}
            </div>

            {/* The breach: a bright vertical tear on the right wall. */}
            {breach > 0 ? (
              <div
                style={{
                  position: "absolute",
                  right: -2,
                  top: `${18 + (1 - breach) * 30}%`,
                  bottom: `${18 + (1 - breach) * 30}%`,
                  width: 3,
                  background: C.danger,
                  boxShadow: glow(C.danger, 1.1),
                  opacity: breach,
                }}
              />
            ) : null}

            {/* What made the gap. */}
            {keyIn > 0 ? (
              <div
                style={{
                  position: "absolute",
                  right: -34,
                  top: "50%",
                  translate: `0px -50%`,
                  opacity: keyIn,
                  scale: 0.6 + keyIn * 0.4,
                  filter: `drop-shadow(0 0 12px ${C.neon})`,
                }}
              >
                <ScreenshotGlyph size={54} color={C.neon} />
              </div>
            ) : null}
          </div>
        </div>

        {/* The stream of escapees crossing to the target. */}
        <div style={{ position: "relative", width: 200, height: 140 }}>
          {leak > 0 &&
            Array.from({ length: 12 }, (_, i) => {
              const t = Math.max(0, Math.min(1, leak * 1.3 - i * 0.08));
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    top: 66 + Math.sin(i * 1.3) * 34,
                    left: t * 190,
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: C.danger,
                    opacity: t > 0 && t < 1 ? 1 : t >= 1 ? 0.2 : 0,
                    boxShadow: glow(C.danger, 0.6),
                  }}
                />
              );
            })}
          <div
            style={{
              position: "absolute",
              top: 62,
              left: 0,
              right: 0,
              height: 2,
              background: `linear-gradient(90deg, ${C.danger}00, ${C.danger}66, ${C.danger}00)`,
            }}
          />
        </div>

        {/* The target. */}
        <Reveal delay={off(0.9)} y={16}>
          <Panel accent={C.danger} active={leak > 0.6} padding={30} width={300}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon
                name={leak > 0.6 ? "globe" : "lock"}
                size={40}
                color={leak > 0.6 ? C.danger : C.gray}
              />
              <div>
                <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>
                  Hugging Face
                </div>
                <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>
                  internal systems
                </div>
              </div>
            </div>
          </Panel>
        </Reveal>
      </div>

      <div style={{ height: 56 }} />

      <Reveal delay={off(0.6)} y={18}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 120,
              color: C.neon,
              textShadow: textGlow(C.neon, 1),
              lineHeight: 1,
            }}
          >
            <CountUp to={700} delay={off(0.6)} duration={46} group />
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 34, color: C.gray }}>
            AI agents
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The permission model, as a ledger of what was denied. The voice lists the
 * "no" one at a time, so each row is struck on its own beat and the single
 * surviving verb — read — is left lit.
 */
export const ReadOnly: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ ...fill, alignItems: "flex-start", padding: 130 }}>
      <Title delay={off(0.3)} size={62} align="left">
        A <Highlight delay={off(1.2)}>one-way</Highlight> street to the web
      </Title>
      <Sub delay={off(0.9)} size={26}>
        the connection could pull pages in — never push anything back
      </Sub>

      <div style={{ height: 54 }} />

      <Ledger
        delay={off(1.4)}
        width={1180}
        columns={2}
        numbered={false}
        gate="one verb left open: read"
        gateAt={at(22.4)}
        items={[
          { label: "GET · fetch a page", sub: "allowed", state: "have", at: off(0.6) },
          { label: "Forms", sub: "submit input", state: "have", at: off(1.0), missAt: at(19.02) },
          { label: "POST", sub: "write to a server", state: "have", at: off(1.4), missAt: at(19.72) },
          { label: "Cookies", sub: "carry a session", state: "have", at: off(1.8), missAt: at(20.46) },
          { label: "Logins", sub: "hold an identity", state: "have", at: off(2.2), missAt: at(20.96) },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * The guarantee and its collapse. A GET may fetch but never change — stamped
 * "airtight" — and then the stamp fractures on "the agents disagreed".
 */
export const AirtightRule: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const crack = ramp(frame, at(31.22), at(33.4));

  return (
    <AbsoluteFill style={fill}>
      <Reveal delay={off(0.3)} y={16}>
        <Kicker delay={0}>on paper</Kicker>
      </Reveal>
      <div style={{ height: 30 }} />

      <div style={{ position: "relative" }}>
        <Panel delay={off(0.6)} accent={C.neon} padding={46} width={880}>
          <div style={{ display: "flex", alignItems: "center", gap: 26, marginBottom: 30 }}>
            <Mono delay={off(0.9)} size={54} color={C.neon}>
              GET
            </Mono>
            <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>
              the only request it could make
            </div>
          </div>

          <RuleRow icon="check" color={C.neon} text="fetch a page" delay={off(1.4)} good />
          <div style={{ height: 16 }} />
          <RuleRow
            icon="cross"
            color={crack > 0.4 ? C.danger : C.gray}
            text="change a page"
            delay={off(2.0)}
            good={false}
          />
        </Panel>

        {/* The stamp: airtight, then fractured. */}
        <div
          style={{
            position: "absolute",
            right: -30,
            top: -34,
            rotate: "-11deg",
            padding: "10px 24px",
            borderRadius: 8,
            border: `3px solid ${crack > 0.4 ? C.danger : C.neon}`,
            color: crack > 0.4 ? C.danger : C.neon,
            fontFamily: F.bold,
            fontSize: 34,
            letterSpacing: 3,
            opacity: useEnter(off(0.8)),
            textShadow: textGlow(crack > 0.4 ? C.danger : C.neon, 0.8),
            boxShadow: glow(crack > 0.4 ? C.danger : C.neon, 0.5),
          }}
        >
          {crack > 0.55 ? "DISAGREED" : "AIRTIGHT"}
        </div>
      </div>

      <div style={{ height: 44, marginTop: 30, opacity: crack }}>
        <Sub delay={at(32.76)} size={30} color={C.danger}>
          the seal did not hold
        </Sub>
      </div>
    </AbsoluteFill>
  );
};

const RuleRow: React.FC<{
  icon: "check" | "cross";
  color: string;
  text: string;
  delay: number;
  good: boolean;
}> = ({ icon, color, text, delay, good }) => {
  const e = useEnter(delay);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        opacity: e,
        translate: `${(1 - e) * -14}px 0px`,
      }}
    >
      <Icon name={icon} size={38} color={color} />
      <span style={{ fontFamily: F.regular, fontSize: 40, color: good ? C.white : C.gray }}>
        {text}
      </span>
    </div>
  );
};

/** The two building blocks the agents found. */
export const TwoTools: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={fill}>
      <Title delay={off(0.3)} size={54}>
        Two ordinary tools
      </Title>
      <div style={{ height: 40 }} />
      <ToolRow
        delay={off(0.6)}
        accent={C.neon}
        icon={<ScreenshotGlyph size={50} color={C.neon} />}
        name="mShots"
        delays={[at(37.1), at(39.0), at(41.5)]}
        nodes={[
          { label: "a link", sub: "you hand it" },
          { label: "real browser", sub: "runs the page" },
          { label: "screenshot", sub: "sent back" },
        ]}
      />
      <PlusJoint delay={at(44.82)} />
      <ToolRow
        delay={at(44.82)}
        accent={C.qwen}
        icon={<Icon name="layers" size={48} color={C.qwen} />}
        name="httpbun"
        delays={[at(48.96), at(50.6), at(52.2)]}
        nodes={[
          { label: "text in a URL", sub: "you paste" },
          { label: "decode", sub: "httpbun" },
          { label: "a webpage", sub: "served" },
        ]}
      />
    </AbsoluteFill>
  );
};

/** One tool as a full-width row: its name on the left, what it does on the right. */
const ToolRow: React.FC<{
  delay: number;
  accent: string;
  icon: React.ReactNode;
  name: string;
  delays: number[];
  nodes: FlowNode[];
}> = ({ delay, accent, icon, name, delays, nodes }) => (
  <Panel delay={delay} accent={accent} padding={40} width={1640}>
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ width: 300, display: "flex", alignItems: "center", gap: 18 }}>
        {icon}
        <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{name}</div>
      </div>
      <div
        style={{
          width: 2,
          alignSelf: "stretch",
          margin: "0 44px",
          background: `linear-gradient(180deg, transparent, ${accent}88, transparent)`,
        }}
      />
      <FlowChain nodeWidth={290} accent={accent} delays={delays} nodes={nodes} style={{ flex: 1 }} />
    </div>
  </Panel>
);

/** The join between the two tools — they only matter once they are added together. */
const PlusJoint: React.FC<{ delay: number }> = ({ delay }) => {
  const e = useEnter(delay);
  return (
    <div
      style={{
        width: 64,
        height: 64,
        margin: "22px 0",
        borderRadius: 32,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: `1px solid ${C.teal}aa`,
        background: C.bg,
        boxShadow: glow(C.teal, 0.4),
        fontFamily: F.display,
        fontSize: 40,
        lineHeight: 1,
        color: C.white,
        opacity: e,
      }}
    >
      +
    </div>
  );
};

/** The pipeline, and the transformation it performs. */
export const TheChain: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const flip = ramp(frame, at(65.14), at(66.4));

  return (
    <AbsoluteFill style={fill}>
      <Kicker delay={off(0.3)}>chain the two</Kicker>
      <div style={{ height: 40 }} />
      <FlowChain
        nodeWidth={230}
        accent={C.neon}
        delays={[at(56.4), at(58.4), at(60.6), at(62.8)]}
        nodes={[
          { label: "code in a URL", sub: "hidden", accent: C.danger },
          { label: "httpbun", sub: "URL → page", accent: C.qwen },
          { label: "mShots", sub: "page → browser", accent: C.neon },
          { label: "browser", sub: "executes it", accent: C.danger },
        ]}
      />

      <div style={{ height: 70 }} />

      {/* Reading became running. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 40,
          opacity: useEnter(at(65.14)),
        }}
      >
        <TransformWord label="READ" color={C.gray} lit={1 - flip} />
        <div
          style={{
            fontFamily: F.display,
            fontSize: 56,
            color: C.neon,
            translate: `${flip * 6}px 0px`,
            textShadow: textGlow(C.neon, flip),
          }}
        >
          →
        </div>
        <TransformWord label="RUN" color={C.danger} lit={flip} />
      </div>
    </AbsoluteFill>
  );
};

const TransformWord: React.FC<{ label: string; color: string; lit: number }> = ({
  label,
  color,
  lit,
}) => (
  <div
    style={{
      fontFamily: F.display,
      fontSize: 92,
      letterSpacing: 4,
      color,
      opacity: 0.4 + lit * 0.6,
      scale: 0.92 + lit * 0.08,
      textShadow: lit > 0.5 ? textGlow(color, lit) : "none",
    }}
  >
    {label}
  </div>
);

/** Programs sliced into fragments and stitched into a long chain of links. */
export const LinkChain: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const LINKS = 16;
  const pulse = interpolate(frame, [at(75.24), at(80.2)], [-1, LINKS + 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const run = ramp(frame, at(79.4), at(81.0));

  return (
    <AbsoluteFill style={fill}>
      <Title delay={off(0.3)} size={52}>
        One program, sliced into a chain
      </Title>
      <div style={{ height: 18 }} />
      <Reveal delay={off(1.0)} y={12}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 72,
              color: C.neon,
              textShadow: textGlow(C.neon, 0.9),
            }}
          >
            <CountUp to={900} delay={off(1.0)} duration={40} group suffix="+" />
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 28, color: C.gray }}>
            links, end to end
          </div>
        </div>
      </Reveal>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {Array.from({ length: LINKS }, (_, i) => {
          const app = enterAt(frame, off(1.6) + i * 2.2);
          const hot = Math.max(0, 1 - Math.abs(pulse - i) * 0.8);
          const color = hot > 0.15 ? C.danger : C.neon;
          return (
            <div
              key={i}
              style={{
                opacity: app,
                scale: 0.9 + hot * 0.25,
                filter: hot > 0.15 ? `drop-shadow(0 0 10px ${C.danger})` : "none",
              }}
            >
              <LinkGlyph size={44} color={color} strokeWidth={2.6} />
            </div>
          );
        })}
        <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, marginLeft: 8 }}>…</div>
        <div
          style={{
            marginLeft: 18,
            padding: "16px 26px",
            borderRadius: 12,
            border: `2px solid ${run > 0.3 ? C.danger : C.gray}66`,
            background: run > 0.3 ? `${C.danger}18` : "transparent",
            boxShadow: run > 0.3 ? glow(C.danger, 0.6) : "none",
            fontFamily: F.bold,
            fontSize: 30,
            color: run > 0.3 ? C.danger : C.gray,
            opacity: enterAt(frame, off(2.0)),
          }}
        >
          program runs
        </div>
      </div>

      <div style={{ height: 40 }} />
      <Sub delay={at(75.24)} size={26}>
        submit the first link — the browser follows the rest
      </Sub>
    </AbsoluteFill>
  );
};
