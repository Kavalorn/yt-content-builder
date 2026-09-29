import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * Shared frame for the three criteria. The index is a ghost numeral rather than
 * a small label: it anchors the eye without competing with the headline, and it
 * makes the "one of three" structure readable across scenes at a glance.
 */
const Criterion: React.FC<{
  index: string;
  title: string;
  children: React.ReactNode;
}> = ({ index, title, children }) => (
  <AbsoluteFill style={{ justifyContent: "center", padding: "0 130px" }}>
    <div
      style={{
        position: "absolute",
        right: 60,
        top: "50%",
        transform: "translateY(-50%)",
        fontFamily: F.bold,
        fontSize: 620,
        lineHeight: 1,
        color: C.neon,
        opacity: 0.05,
      }}
    >
      {index}
    </div>

    <Reveal delay={off(0.2)} y={16}>
      <Kicker delay={0}>{title}</Kicker>
    </Reveal>
    <div style={{ height: 54 }} />
    {children}
  </AbsoluteFill>
);

/** A single hard statement, sized to carry the frame on its own. */
const Verdict: React.FC<{
  delay: number;
  icon?: "cross" | "check";
  tone?: string;
  children: React.ReactNode;
}> = ({ delay, icon, tone = C.white, children }) => (
  <Reveal delay={delay} y={18} style={{ display: "flex", alignItems: "center", gap: 22 }}>
    {icon ? <Icon name={icon} size={44} color={tone === C.white ? C.danger : tone} /> : null}
    <span
      style={{
        fontFamily: F.bold,
        fontSize: 52,
        color: tone,
        lineHeight: 1.15,
        textShadow: tone === C.white ? "none" : textGlow(tone, 0.8),
      }}
    >
      {children}
    </span>
  </Reveal>
);

/** What the two standard metrics actually ask, side by side. */
export const WrongBenchmarks: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: "0 130px" }}>
    <Reveal delay={off(0.3)} y={16}>
      <Kicker delay={0}>Every TTS benchmark</Kicker>
    </Reveal>
    <div style={{ height: 54 }} />
    <div style={{ display: "flex", gap: 44 }}>
      <Panel delay={off(2.0)} width={780} padding={48}>
        <div style={{ fontFamily: F.mono, fontSize: 28, color: C.neon }}>word error rate</div>
        <div style={{ height: 22 }} />
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, lineHeight: 1.25 }}>
          Can a machine read it back?
        </div>
      </Panel>
      <Panel delay={off(6.4)} width={780} padding={48}>
        <div style={{ fontFamily: F.mono, fontSize: 28, color: C.neon }}>speaker similarity</div>
        <div style={{ height: 22 }} />
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, lineHeight: 1.25 }}>
          Does the clone match the reference?
        </div>
      </Panel>
    </div>
    <div style={{ height: 60 }} />
    <Verdict delay={off(13.2)} icon="cross">
      No listener in either question
    </Verdict>
  </AbsoluteFill>
);

/** The gap between "correct" and "worth listening to". */
export const NeitherLands: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 130 }}>
    <Title delay={off(0.4)} size={96} align="center">
      Neither tells you whether a story{" "}
      <Highlight delay={off(2.2)} accent={C.danger}>
        lands
      </Highlight>
      .
    </Title>
  </AbsoluteFill>
);

/** Criterion one: one identity, moving emotion. */
export const Range: SceneComponent = () => {
  const frame = useCurrentFrame();
  const heat = interpolate(frame, [off(3.4), off(8.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Criterion index="1" title="Emotional range">
      <Waveform
        width="100%"
        height={240}
        bars={78}
        color={C.neon}
        amplitude={0.32 + heat * 0.66}
        speed={1 + heat}
        seed="range"
      />
      <div style={{ height: 30 }} />
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>calm</span>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 34,
            color: heat > 0.5 ? C.danger : C.gray,
            textShadow: heat > 0.5 ? textGlow(C.danger, 0.9) : "none",
          }}
        >
          rattled
        </span>
      </div>
      <div style={{ height: 56 }} />
      <Verdict delay={off(7.2)} tone={C.neon}>
        one narrator, the whole way
      </Verdict>
    </Criterion>
  );
};

/** Criterion two: the seam. Chunks look fine; the joins are where it dies. */
export const Consistency: SceneComponent = () => {
  const frame = useCurrentFrame();
  const chunks = [0, 1, 2, 3, 4, 5];
  const shown = interpolate(frame, [off(4.2), off(11)], [0, chunks.length], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Criterion index="2" title="Long-form consistency">
      <div style={{ display: "flex", alignItems: "center" }}>
        {chunks.map((i) => (
          <React.Fragment key={i}>
            <div style={{ flex: 1, opacity: shown > i ? 1 : 0.1 }}>
              <Waveform
                bars={17}
                width="100%"
                height={190}
                color={C.neon}
                seed={`chunk-${i}`}
                speed={0.8}
              />
            </div>
            {i < chunks.length - 1 ? (
              <div
                style={{
                  width: 6,
                  height: 230,
                  borderRadius: 3,
                  background: shown > i + 0.5 ? C.danger : C.panel,
                  boxShadow: shown > i + 0.5 ? glow(C.danger, 0.8) : "none",
                }}
              />
            ) : null}
          </React.Fragment>
        ))}
      </div>
      <div style={{ height: 56 }} />
      <Verdict delay={off(10.2)} icon="cross">
        every stitch resets intonation to neutral
      </Verdict>
    </Criterion>
  );
};

/** Criterion three, and the surprise: everyone advertises it, nobody ships it. */
export const Duration: SceneComponent = () => {
  const frame = useCurrentFrame();
  const struck = frame > off(14.5);

  return (
    <Criterion index="3" title="Duration control">
      <Reveal delay={off(1.6)} y={18}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 64,
            color: struck ? C.gray : C.white,
            padding: "40px 48px",
            borderRadius: 16,
            background: C.panelSoft,
            border: `1px solid ${struck ? C.danger : C.neon}66`,
            boxShadow: struck ? glow(C.danger, 0.5) : glow(C.neon, 0.5),
            display: "inline-block",
            textDecoration: struck ? "line-through" : "none",
            textDecorationColor: C.danger,
          }}
        >
          make this line 4.2 seconds
        </div>
      </Reveal>
      <div style={{ height: 70 }} />
      <Verdict delay={off(13.8)} tone={C.danger}>
        every model advertises it — none of them ship it
      </Verdict>
    </Criterion>
  );
};
