import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Terminal } from "../../shared/Terminal";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

export const SkippedModel: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>The one most lists skipped</Kicker>
    <div style={{ height: 34 }} />
    <Title delay={off(1.0)} size={78} align="left">
      Qwen 3 TTS
    </Title>
    <div style={{ height: 30 }} />
    <Reveal delay={off(5.2)} y={18}>
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <Chip accent={C.neon} solid size={30}>
          Apache 2.0
        </Chip>
        <span style={{ fontFamily: F.regular, fontSize: 32, color: C.gray }}>
          Alibaba · open weights · two sizes
        </span>
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** Two sizes mapped onto the cards people actually own. */
export const QwenSpecs: SceneComponent = () => {
  const sizes = [
    { name: "0.6B", weights: "< 2 GB weights", vram: "4 GB", at: 0.6 },
    { name: "1.7B", weights: "< 4 GB weights", vram: "8 GB", at: 6.2 },
  ];
  const facts = [
    { icon: "users" as const, text: "9 preset timbres" },
    { icon: "globe" as const, text: "10 languages" },
    { icon: "mic" as const, text: "3-second clone" },
    { icon: "bolt" as const, text: "97 ms latency" },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <div style={{ display: "flex", gap: 40 }}>
        {sizes.map((s) => (
          <Reveal key={s.name} delay={off(s.at)} y={24}>
            <Panel padding={38} width={520} accent={C.neon}>
              <div style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>{s.name}</div>
              <div style={{ height: 14 }} />
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>{s.weights}</div>
              <div style={{ height: 22 }} />
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 40,
                  color: C.neon,
                  textShadow: textGlow(C.neon, 0.7),
                }}
              >
                runs on {s.vram}
              </div>
            </Panel>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 54 }} />
      <div style={{ display: "flex", gap: 44, flexWrap: "wrap" }}>
        {facts.map((f, i) => (
          <Reveal
            key={f.text}
            delay={off(11.2 + i * 0.9)}
            y={16}
            style={{ display: "flex", alignItems: "center", gap: 14 }}
          >
            <Icon name={f.icon} size={32} color={C.neon} />
            <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white }}>{f.text}</span>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Voice design: you describe a narrator instead of finding one. */
export const VoiceDesign: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Title delay={off(0.3)} size={56} align="left">
      Voice design
    </Title>
    <div style={{ height: 36 }} />
    <Terminal
      title="describe the narrator"
      delay={off(3.4)}
      typeAt={off(4.0)}
      cps={26}
      width={1180}
      fontSize={30}
      accent={C.neon}
      lines={[
        "a tired night-shift archivist, low and dry,",
        "speaks slowly, never raises his voice",
      ]}
    />
    <div style={{ height: 46 }} />
    <Reveal delay={off(15.4)}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 48,
          color: C.white,
          textShadow: textGlow(C.neon, 0.8),
        }}
      >
        You are casting, not sampling.
      </div>
    </Reveal>
    <div style={{ height: 30 }} />
    <Reveal delay={off(20.6)}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Icon name="target" size={30} color={C.qwen} />
        <span style={{ fontFamily: F.mono, fontSize: 30, color: C.qwen }}>
          it is a separate checkpoint — look for VoiceDesign in the name
        </span>
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** Two products, almost the same name, opposite deals. */
export const NamingTrap: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)} accent={C.danger}>
      The trap
    </Kicker>
    <div style={{ height: 40 }} />
    <div style={{ display: "flex", gap: 36 }}>
      <Reveal delay={off(3.2)} y={22}>
        <div
          style={{
            width: 620,
            padding: 38,
            borderRadius: 16,
            background: `${C.neon}10`,
            border: `1px solid ${C.neon}66`,
            boxShadow: glow(C.neon, 0.5),
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Qwen3-TTS</div>
          <div style={{ height: 18 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Icon name="download" size={28} color={C.neon} />
            <span style={{ fontFamily: F.regular, fontSize: 30, color: C.neon }}>
              open weights, you download it
            </span>
          </div>
        </div>
      </Reveal>

      <Reveal delay={off(6.4)} y={22}>
        <div
          style={{
            width: 620,
            padding: 38,
            borderRadius: 16,
            background: `${C.danger}10`,
            border: `1px solid ${C.danger}66`,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
            Qwen-Audio-3.0-TTS
          </div>
          <div style={{ height: 18 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Icon name="server" size={28} color={C.danger} />
            <span style={{ fontFamily: F.regular, fontSize: 30, color: C.danger }}>
              hosted only, through Alibaba Cloud
            </span>
          </div>
        </div>
      </Reveal>
    </div>
    <div style={{ height: 48 }} />
    <Reveal delay={off(11.2)}>
      <Sub size={40} color={C.white}>
        End up with an API key instead of a folder of weights, and you took the wrong one.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

export const FourGigWinner: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Title delay={off(0.3)} size={62} align="center">
      On a 4 GB card, the 0.6B is the most capable thing you can{" "}
      <Highlight delay={off(2.6)}>run</Highlight>.
    </Title>
  </AbsoluteFill>
);
