import React from "react";
import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { Reveal } from "../../shared/Reveal";
import { Slider } from "../../shared/Slider";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Three builds under one name — the recommendation usually means Turbo. */
export const Family: SceneComponent = () => {
  const members = [
    { name: "Turbo", params: "350M", main: true, at: 4.6 },
    { name: "Nano", params: "110M", main: false, at: 6.0 },
    { name: "multilingual", params: "500M", main: false, at: 7.4 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Title delay={off(0.2)} size={64} align="left">
          Chatterbox
        </Title>
        <Chip accent={C.neon} solid size={28} delay={off(1.4)}>
          MIT
        </Chip>
      </div>
      <div style={{ height: 20 }} />
      <Sub size={42} color={C.white}>
        A family, not one model.
      </Sub>
      <div style={{ height: 46 }} />
      <div style={{ display: "flex", gap: 30 }}>
        {members.map((m) => (
          <Reveal key={m.name} delay={off(m.at)} y={22}>
            <div
              style={{
                width: 360,
                padding: 34,
                borderRadius: 14,
                background: m.main ? `${C.neon}12` : C.panelSoft,
                border: `1px solid ${m.main ? C.neon : C.panel}${m.main ? "77" : ""}`,
                boxShadow: m.main ? glow(C.neon, 0.5) : "none",
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 42,
                  color: m.main ? C.white : C.gray,
                }}
              >
                {m.name}
              </div>
              <div style={{ height: 12 }} />
              <div style={{ fontFamily: F.mono, fontSize: 32, color: m.main ? C.neon : C.gray }}>
                {m.params}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <div style={{ height: 40 }} />
      <Reveal delay={off(12.6)}>
        <Sub size={30} color={C.gray}>
          Turbo is the one people mean when they recommend it.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The dial itself, moving. */
export const Exaggeration: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>One parameter</Kicker>
    <div style={{ height: 34 }} />
    <Title delay={off(2.4)} size={64} align="left">
      exaggeration
    </Title>
    <div style={{ height: 50 }} />
    <Slider
      label="emotional intensity"
      fromValue={0.2}
      toValue={1.4}
      min={0}
      max={2}
      delay={off(3.4)}
      moveAt={off(6.4)}
      moveDuration={60}
      accent={C.neon}
      fromLabel="flat corporate"
      toLabel="theatrical"
      decimals={1}
      width={1180}
    />
    <div style={{ height: 50 }} />
    <Reveal delay={off(9.8)}>
      <Sub size={40} color={C.white}>
        Directing a performance, not re-recording one.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The defaults ship conservative, and the readme says so. */
export const Defaults: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <div style={{ display: "flex", gap: 60, alignItems: "center" }}>
      <Reveal delay={off(0.6)} y={22}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 40,
            color: C.white,
            padding: "28px 34px",
            borderRadius: 12,
            background: C.panelSoft,
            border: `1px solid ${C.panel}`,
            lineHeight: 1.8,
          }}
        >
          exaggeration = 0.5
          <br />
          cfg_weight = 0.5
        </div>
      </Reveal>
      <Reveal delay={off(5.4)} x={30} y={0}>
        <div style={{ maxWidth: 640 }}>
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.qwen }}>
            out of the box you are hearing the conservative setting
          </div>
          <div style={{ height: 22 }} />
          <span style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>
            The readme says to raise them for expressive speech. First thing to do after
            installing is move these numbers.
          </span>
        </div>
      </Reveal>
    </div>
    <div style={{ height: 56 }} />
    <Reveal delay={off(11.8)}>
      <Title delay={0} size={50} align="left">
        Most models give you a voice. This one gives you a{" "}
        <Highlight delay={off(13.6)}>dial</Highlight>.
      </Title>
    </Reveal>
  </AbsoluteFill>
);

/** The cost of chunked generation, shown as visible joins. */
export const Seams: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <div style={{ display: "flex", alignItems: "flex-end" }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <React.Fragment key={i}>
          <Waveform bars={15} width={210} height={100} color={C.neon} seed={`cb-${i}`} />
          {i < 4 ? (
            <div
              style={{
                width: 5,
                height: 124,
                background: C.danger,
                boxShadow: glow(C.danger, 0.6),
              }}
            />
          ) : null}
        </React.Fragment>
      ))}
    </div>
    <div style={{ height: 40 }} />
    <Reveal delay={off(2.0)}>
      <Sub size={38} color={C.white}>
        Superb on a paragraph. Seams on a chapter.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The one piece of advice that beats any setting. */
export const ChunkByScene: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Reveal delay={off(3.4)} y={20}>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 52,
            color: C.danger,
            textDecoration: "line-through",
            textDecorationColor: `${C.danger}aa`,
          }}
        >
          chunk by character count
        </span>
      </div>
    </Reveal>
    <div style={{ height: 34 }} />
    <Reveal delay={off(5.6)} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 66,
          color: C.white,
          textShadow: textGlow(C.neon, 1),
        }}
      >
        chunk by scene
      </div>
    </Reveal>
    <div style={{ height: 52 }} />
    <Reveal delay={off(6.8)}>
      <Sub size={40} color={C.white}>
        A human narrator would have paused there anyway.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);
