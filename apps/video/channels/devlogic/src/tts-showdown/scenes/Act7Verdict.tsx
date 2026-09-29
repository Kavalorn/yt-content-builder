import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { BulletList } from "../../shared/BulletList";
import { Chip, ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { ModelBadge } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Beat } from "../../shared/Scene";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { rel, type SceneComponent } from "../timeline";

/** 11:23 — the verdict opens. */
export const VerdictChapter: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
      <Kicker delay={at(683.8)}>The verdict</Kicker>
      <Title delay={at(684.2)} size={104} name="VerdictTitle">
        WHICH ONE IS BETTER?
      </Title>

      <div style={{ display: "flex", alignItems: "center", gap: 80, marginTop: 10 }}>
        <ModelBadge
          name="Qwen 3 TTS"
          accent={C.qwen}
          delay={at(686.0)}
          orbSize={150}
          glyph="Q"
          nameSize={38}
        />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 56,
            color: C.white,
            textShadow: textGlow(C.neon, 1.6),
            opacity: interpolate(frame, [at(686.6), at(687.6)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          VS
        </div>
        <ModelBadge
          name="Chatterbox"
          accent={C.neon}
          delay={at(686.6)}
          orbSize={150}
          glyph="C"
          nameSize={38}
        />
      </div>

      <Chip delay={at(690.4)} size={32} solid>
        IT DEPENDS ON WHAT YOU ARE BUILDING
      </Chip>
    </div>
  );
};

/** 11:36 — choose Qwen if... */
export const ChooseQwen: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <ModelBadge
          name="Qwen 3 TTS"
          sub="Choose it if"
          accent={C.qwen}
          delay={at(696.2)}
          orbSize={200}
          glyph="Q"
          nameSize={44}
        />
        <Waveform
          bars={20}
          width={300}
          height={60}
          color={C.qwen}
          seed="verdict-q"
          speed={1.1}
        />
      </div>

      <Panel delay={at(696.6)} accent={C.qwen} active width={1080} padding={50}>
        <BulletList
          items={[
            "Creative flexibility and high-end fidelity",
            "You have powerful hardware",
            "Video essays and long-form narration",
            "Unique character voices for animation",
            "Voices generated from text prompts",
            "Multi-speaker dialogue in a single pass",
            "Premium offline work, latency is no concern",
          ]}
          delays={[
            at(697.6),
            at(701.0),
            at(704.6),
            at(707.6),
            at(710.6),
            at(715.4),
            at(720.6),
          ]}
          accent={C.qwen}
          size={33}
          gap={20}
        />
      </Panel>
    </div>
  );
};

/** 12:08 — choose Chatterbox if... */
export const ChooseChatterbox: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
      <Panel delay={at(728.8)} accent={C.neon} active width={1080} padding={50}>
        <BulletList
          items={[
            "Interactive applications and AI agents",
            "Real-time conversation systems",
            "Sub-200 ms latency · Chatterbox Turbo",
            "Cheap cloud servers with no GPU · Nano",
            "Programmatic emotion and pacing control",
            "Cross-lingual cloning across 23 languages",
            "Built-in deepfake watermarking",
          ]}
          delays={[
            at(729.4),
            at(733.0),
            at(737.2),
            at(742.0),
            at(748.8),
            at(754.6),
            at(759.4),
          ]}
          size={33}
          gap={20}
        />
      </Panel>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <ModelBadge
          name="Chatterbox"
          sub="Choose it if"
          accent={C.neon}
          delay={at(728.6)}
          orbSize={200}
          glyph="C"
          nameSize={44}
        />
        <Waveform
          bars={20}
          width={300}
          height={60}
          color={C.neon}
          seed="verdict-c"
          speed={1.6}
        />
      </div>
    </div>
  );
};

/** 12:44 — outro. */
export const Outro: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(777.8)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
          <Title delay={at(764.9)} size={92}>
            OPEN SOURCE IS <Highlight delay={at(766.4)}>WINNING</Highlight>
          </Title>

          <div style={{ display: "flex", alignItems: "center", gap: 40, marginTop: 10 }}>
            <div style={{ position: "relative", opacity: 0.5 }}>
              <Chip delay={at(769.2)} accent={C.gray} size={26}>
                EXORBITANT MONTHLY FEES
              </Chip>
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: 0,
                  height: 3,
                  background: C.danger,
                  boxShadow: `0 0 16px ${C.danger}`,
                  width: `${interpolate(frame, [at(770.4), at(771.6)], [0, 100], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  })}%`,
                }}
              />
            </div>
            <div style={{ fontSize: 34, color: C.gray }}>→</div>
            <Chip delay={at(771.8)} size={26} solid>
              HUMAN-SOUNDING VOICES, FREE
            </Chip>
          </div>

          <div style={{ display: "flex", gap: 26, alignItems: "center", marginTop: 20 }}>
            <Icon name="download" size={44} color={C.neon} strokeWidth={1.3} />
            <Sub delay={at(773.8)} size={34} color={C.white}>
              Download both. Play with the parameters. Pick your workflow.
            </Sub>
          </div>
        </div>
      </Beat>

      <Beat from={at(777.8)} duration={at(791.02) - at(777.8)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          <Img
            src={staticFile("brand/ChannelLogo.png")}
            style={{
              width: 150,
              height: 150,
              objectFit: "contain",
              borderRadius: 32,
              border: `1px solid ${C.neon}44`,
              boxShadow: `0 0 36px ${C.neon}44`,
            }}
          />
          <Title delay={at(778.4) - at(777.8)} size={64}>
            THANKS FOR WATCHING
          </Title>
          <Mono delay={at(781.4) - at(777.8)} size={26}>
            WHICH MODEL DO YOU PREFER? DROP A COMMENT
          </Mono>
          <ChipRow
            items={["LIKE", "COMMENT", "SUBSCRIBE"]}
            delay={at(784.6) - at(777.8)}
            stagger={14}
            size={28}
          />
          <Waveform
            bars={44}
            width={900}
            height={80}
            color={C.neon}
            seed="outro"
            speed={1.4}
            amplitude={interpolate(
              frame,
              [at(788.0), at(791.02)],
              [1, 0.15],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            )}
          />
          <Sub delay={at(789.8) - at(777.8)} size={30}>
            See you in the next one.
          </Sub>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};
