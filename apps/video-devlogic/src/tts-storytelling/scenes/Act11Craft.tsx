import { AbsoluteFill } from "remotion";
import { CodeBlock } from "../../shared/CodeBlock";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

export const BetterThanGPU: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Title delay={off(0.3)} size={60} align="center">
      Three things that beat a new{" "}
      <Highlight delay={off(2.4)} accent={C.qwen}>
        graphics card
      </Highlight>
      .
    </Title>
    <div style={{ height: 40 }} />
    <Reveal delay={off(5.4)}>
      <Sub size={40} color={C.white} align="center">
        People upgrade hardware to fix problems that live in their input.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** Reference audio: the part people get wrong is register, not quality. */
export const Reference: SceneComponent = () => {
  const rules = [
    { text: "clean audio only", ok: true, at: 1.6 },
    { text: "no music underneath", ok: false, at: 2.4 },
    { text: "no room echo", ok: false, at: 3.2 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)}>01 · your reference clip</Kicker>
      <div style={{ height: 44 }} />
      <div style={{ display: "flex", gap: 40, flexWrap: "wrap" }}>
        {rules.map((r) => (
          <Reveal
            key={r.text}
            delay={off(r.at)}
            y={16}
            style={{ display: "flex", alignItems: "center", gap: 14 }}
          >
            <Icon name={r.ok ? "check" : "cross"} size={32} color={r.ok ? C.neon : C.danger} />
            <span style={{ fontFamily: F.regular, fontSize: 34, color: C.white }}>{r.text}</span>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 58 }} />
      <Reveal delay={off(5.4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 32,
              color: C.gray,
              padding: "20px 26px",
              borderRadius: 10,
              border: `1px solid ${C.panel}`,
            }}
          >
            clone a calm read
          </div>
          <Icon name="bolt" size={30} color={C.danger} />
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 32,
              color: C.danger,
              padding: "20px 26px",
              borderRadius: 10,
              border: `1px solid ${C.danger}66`,
            }}
          >
            ask for a shout → a stranger shouting
          </div>
        </div>
        <div style={{ height: 34 }} />
        <Sub size={32} color={C.white}>
          The reference sets identity, and it quietly sets register too.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Text prep, demonstrated on the exact failure it prevents. */
export const TextPrep: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>02 · your text</Kicker>
    <div style={{ height: 40 }} />
    <CodeBlock
      delay={off(3.0)}
      width={1240}
      size={30}
      accent={C.neon}
      title="what the model actually reads"
      lines={[
        { text: "in 1996 the API returned 3 results", mark: "bad", note: "unpredictable" },
        { text: "in nineteen ninety-six the A P I returned three results", mark: "good" },
      ]}
    />
    <div style={{ height: 50 }} />
    <Reveal delay={off(12.4)}>
      <Sub size={40} color={C.white}>
        Speech models, not readers.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** Punctuation as timing, mapped to what each mark buys. */
export const Punctuation: SceneComponent = () => {
  const marks = [
    { sign: ",", what: "a short breath", at: 5.4 },
    { sign: ".", what: "a real pause", at: 6.6 },
    { sign: "—", what: "hesitation", at: 7.8 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)}>03 · your punctuation</Kicker>
      <div style={{ height: 44 }} />
      <Title delay={off(1.8)} size={52} align="left">
        Punctuation is timing, not decoration.
      </Title>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", gap: 46 }}>
        {marks.map((m) => (
          <Reveal key={m.what} delay={off(m.at)} y={20}>
            <div
              style={{
                width: 340,
                padding: 34,
                borderRadius: 14,
                background: C.panelSoft,
                border: `1px solid ${C.neon}44`,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 76,
                  color: C.neon,
                  textShadow: textGlow(C.neon, 0.8),
                  lineHeight: 1,
                }}
              >
                {m.sign}
              </div>
              <div style={{ height: 20 }} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>{m.what}</div>
            </div>
          </Reveal>
        ))}
      </div>
      <div style={{ height: 48 }} />
      <Reveal delay={off(12.2)}>
        <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>
          You are writing a performance score, not prose.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
