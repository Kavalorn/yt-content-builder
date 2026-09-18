import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F } from "../../shared/theme";
import { Kicker, Sub, Title } from "../../shared/Type";
import { off, rel, type SceneComponent } from "../timeline";

const DIR = "yt-video-14";

const MODELS = [
  { logo: "meta", name: "Llama", owner: "Meta", at: 42.98 },
  { logo: "alibabadotcom", name: "Qwen", owner: "Alibaba", at: 44.48 },
  { logo: "mistralai", name: "Mistral", owner: "Mistral AI", at: 45.86 },
  { logo: "deepseek", name: "DeepSeek", owner: "DeepSeek", at: 46.38 },
] as const;

/**
 * "And the models keep closing the gap — Meta's Llama family, Alibaba's
 * Qwen, Mistral, and DeepSeek now rival paid APIs, running fully offline,
 * with nothing you type ever leaving your machine." (40.48 – 53.4s)
 *
 * One sentence, one scene — timeline.csv has no boundary inside it — so the
 * two beats (who the models are, then what running them locally buys you)
 * are staggered inside this single component rather than split into
 * separate SceneDef entries.
 */
export const ClosingTheGap: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const claimAt = r(47.1);
  const offlineAt = r(49.1);
  const privateAt = r(50.32);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 56 }}>
      <div style={{ textAlign: "center" }}>
        <Kicker delay={off(0)} accent={C.neon}>
          The gap is closing
        </Kicker>
        <div style={{ height: 20 }} />
        <Title delay={off(0.3)} size={64}>
          Free, open models
        </Title>
      </div>

      <div style={{ display: "flex", gap: 70 }}>
        {MODELS.map((m) => (
          <Logo
            key={m.logo}
            name={m.logo}
            dir={DIR}
            size={84}
            delay={r(m.at)}
            label={m.name}
          />
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            opacity: interpolate(frame, [claimAt, claimAt + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <span style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>
            Now rival
          </span>
          <span
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              fontFamily: F.bold,
              fontSize: 24,
              color: C.qwen,
              background: `${C.qwen}18`,
              border: `1px solid ${C.qwen}66`,
            }}
          >
            paid APIs
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            opacity: interpolate(frame, [offlineAt, offlineAt + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <span style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>
            while running
          </span>
          <span
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              fontFamily: F.bold,
              fontSize: 24,
              color: C.neon,
              background: `${C.neon}18`,
              border: `1px solid ${C.neon}88`,
              boxShadow: `0 0 24px ${C.neon}44`,
            }}
          >
            fully offline
          </span>
        </div>

        <Sub delay={privateAt} size={26} style={{ marginTop: 6 }}>
          Nothing you type ever leaves your machine
        </Sub>
      </div>
    </AbsoluteFill>
  );
};
