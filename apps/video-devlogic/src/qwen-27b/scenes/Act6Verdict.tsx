import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip, ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { RouteSplit } from "../../shared/RouteSplit";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";
import {
  CONTEXT_SHORT,
  FLAGSHIP,
  FLAGSHIP_PARAMS,
  LICENSE,
  MODEL,
  PARAMS,
  PRICE_IN,
  PRICE_OUT,
} from "../numbers";

const DIR = "yt-video-qwen-3.8";

/**
 * Act 6 · 27B vs Max, and the verdict.
 *
 * The colour argument set up in act 1 pays off here without a word of
 * explanation: the amber column is the one you rent, the neon column is the one
 * you own. `HybridSplit` is the only frame in the film where both colours are
 * correct at once, which is exactly what the narration concludes.
 */

export const TheElephant: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 50,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.gray}>
        The elephant in the room
      </Kicker>

      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Panel
          delay={R(2.4)}
          accent={C.neon}
          active
          width={560}
          padding={52}
          style={{ alignItems: "center", gap: 18 }}
        >
          <Logo name="qwen" dir={DIR} size={72} delay={R(2.5)} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 54,
              color: C.neon,
              textShadow: textGlow(C.neon),
              textAlign: "center",
              lineHeight: 1.1,
            }}
          >
            {MODEL}
          </div>
          <Mono size={24} color={C.gray}>
            {PARAMS} · self-hosted
          </Mono>
        </Panel>

        <div
          style={{
            fontFamily: F.bold,
            fontSize: 78,
            color: C.gray,
            opacity: interpolate(frame, [R(3.4), R(4.0)], [0, 0.6], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          vs
        </div>

        <Panel
          delay={R(5.4)}
          accent={C.qwen}
          active
          width={560}
          padding={52}
          style={{ alignItems: "center", gap: 18 }}
        >
          <Logo name="alibabadotcom" dir={DIR} size={72} delay={R(5.5)} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 54,
              color: C.qwen,
              textShadow: textGlow(C.qwen),
              textAlign: "center",
              lineHeight: 1.1,
            }}
          >
            {FLAGSHIP}
          </div>
          <Mono size={24} color={C.gray}>
            {FLAGSHIP_PARAMS} · API only
          </Mono>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/** Four seconds, one idea. Two arrows that cannot both be followed. */
export const TwoPhilosophies: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 40,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 130,
            color: C.neon,
            textShadow: textGlow(C.neon, 1.6),
          }}
        >
          <Reveal delay={R(0.3)} x={40} y={0}>
            ←
          </Reveal>
        </div>
        <Title delay={R(0.5)} size={72}>
          Opposite deployment philosophies
        </Title>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 130,
            color: C.qwen,
            textShadow: textGlow(C.qwen, 1.6),
          }}
        >
          <Reveal delay={R(0.3)} x={-40} y={0}>
            →
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const MaxLockedApi: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 48,
      }}
    >
      <Reveal delay={R(0.3)} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "20px 44px",
            borderRadius: 14,
            border: `1px solid ${C.qwen}`,
            background: `${C.qwen}12`,
            boxShadow: glow(C.qwen, 1.1),
          }}
        >
          <Icon name="lock" size={44} color={C.qwen} />
          <div style={{ fontFamily: F.bold, fontSize: 50, color: C.qwen }}>
            Strictly behind an API
          </div>
        </div>
      </Reveal>

      <div style={{ display: "flex", gap: 40 }}>
        {[
          { v: PRICE_IN, label: "per 1M input tokens", at: R(4.1) },
          { v: PRICE_OUT, label: "per 1M output tokens", at: R(5.6) },
        ].map((p) => (
          <Panel
            key={p.label}
            delay={p.at}
            accent={C.qwen}
            active
            width={520}
            padding={48}
            style={{ alignItems: "center", gap: 12 }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 128,
                lineHeight: 1,
                color: C.qwen,
                textShadow: textGlow(C.qwen, 1.6),
              }}
            >
              ${p.v}
            </div>
            <Mono size={24} color={C.gray} style={{ letterSpacing: 3 }}>
              {p.label}
            </Mono>
          </Panel>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** A ledger, not a verdict: what the API buys, and what it charges in control. */
export const MaxTradeoff: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 44,
      }}
    >
      <div style={{ display: "flex", gap: 44, alignItems: "flex-start" }}>
        <Panel
          delay={R(0.4)}
          accent={C.qwen}
          active
          width={620}
          padding={48}
          style={{ gap: 24 }}
        >
          <Mono size={22} color={C.qwen} style={{ letterSpacing: 6 }}>
            YOU GET
          </Mono>
          {["Flagship, world-class capability", "Zero infrastructure headaches"].map(
            (item, i) => (
              <div
                key={item}
                style={{ display: "flex", alignItems: "center", gap: 16 }}
              >
                <Icon name="check" size={30} color={C.qwen} />
                <Reveal delay={R(1.0) + i * 22} y={10} duration={10}>
                  <span
                    style={{
                      fontFamily: F.regular,
                      fontSize: 32,
                      color: C.white,
                      lineHeight: 1.25,
                    }}
                  >
                    {item}
                  </span>
                </Reveal>
              </div>
            ),
          )}
        </Panel>

        <Panel
          delay={R(5.2)}
          accent={C.gray}
          width={620}
          padding={48}
          style={{ gap: 24 }}
        >
          <Mono size={22} color={C.gray} style={{ letterSpacing: 6 }}>
            YOU GIVE UP
          </Mono>
          {["Data privacy", "Uptime", "The system prompts under the hood"].map(
            (item, i) => (
              <div
                key={item}
                style={{ display: "flex", alignItems: "center", gap: 16 }}
              >
                <Icon name="cross" size={30} color={C.gray} />
                <Reveal delay={R(5.9) + i * 20} y={10} duration={10}>
                  <span
                    style={{
                      fontFamily: F.regular,
                      fontSize: 32,
                      color: C.gray,
                      lineHeight: 1.25,
                    }}
                  >
                    {item}
                  </span>
                </Reveal>
              </div>
            ),
          )}
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/** Four short sentences in ten seconds. The cards land on the beat rather than
 * arriving as a list — the narration is already staccato here. */
export const YouHoldWeights: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 54,
      }}
    >
      <Title delay={R(0.2)} size={72} accent={C.neon}>
        The exact opposite
      </Title>

      <div style={{ display: "flex", gap: 32 }}>
        <FeatureCard
          icon={<Icon name="fingerprint" size={54} />}
          title="You hold the weights"
          accent={C.neon}
          delay={R(3.0)}
          width={420}
          align="center"
        />
        <FeatureCard
          icon={<Icon name="gpu" size={54} />}
          title="You choose the hardware"
          accent={C.neon}
          delay={R(4.6)}
          width={420}
          align="center"
        />
        <FeatureCard
          icon={<Icon name="lock" size={54} />}
          title="Your data never leaves"
          accent={C.neon}
          delay={R(5.9)}
          width={420}
          align="center"
        />
      </div>

      <Reveal delay={R(7.2)} y={18}>
        <Chip delay={R(7.2)} accent={C.neon} size={28} solid>
          absolute right to fine-tune
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The architecture the act has been building towards, and the only frame where
 * both colours are right at the same time. The lane thicknesses carry the split;
 * neither lane carries a percentage, because the narration gives none — it says
 * "highest-complexity" and "massive volume", and those are what the labels say.
 */
export const HybridSplit: SceneComponent = () => {
  const R = off;
  const CUT = R(5.42);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={CUT}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 30,
          }}
        >
          <Kicker delay={4} accent={C.neon}>
            What teams are actually landing on
          </Kicker>
          <Title delay={12} size={104} accent={C.neon}>
            The hybrid split
          </Title>
        </div>
      </Beat>

      <Beat from={CUT} duration={off(19.37) - CUT}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 30,
            padding: "0 60px",
          }}
        >
          <RouteSplit
            delay={6}
            width={1560}
            height={460}
            source={{ label: "Your workload", sub: "everything the team runs" }}
            branches={[
              {
                label: "Flagship API",
                sub: `${FLAGSHIP} · rented`,
                items: ["highest-complexity reasoning"],
                accent: C.qwen,
                share: 0.18,
                shareLabel: "the hard part",
              },
              {
                label: MODEL,
                sub: "local · your hardware, your network",
                items: [
                  "routine volume",
                  "log parsing",
                  "code autocomplete",
                  "agentic workflows",
                ],
                accent: C.neon,
                share: 0.82,
                shareLabel: "the volume",
              },
            ]}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

export const MostImportant: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 34,
      }}
    >
      <Logo name="qwen" dir={DIR} size={124} delay={R(0.3)} />
      <Title delay={R(0.8)} size={104} accent={C.neon}>
        {MODEL}
      </Title>
      <Reveal delay={R(2.6)} y={20}>
        <Sub size={40} color={C.white} style={{ maxWidth: 1400 }}>
          Arguably the most important release of this generation for the
          open-source community
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const WhatItDelivers: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 90px",
        gap: 46,
      }}
    >
      <div style={{ display: "flex", gap: 26, alignItems: "stretch" }}>
        <FeatureCard
          icon={<Icon name="layers" size={44} />}
          title="Dense architecture"
          value={PARAMS}
          accent={C.neon}
          delay={R(1.6)}
          width={370}
        />
        <FeatureCard
          icon={<Icon name="target" size={44} />}
          title="Vision encoder"
          value="BUILT IN"
          accent={C.neon}
          delay={R(4.3)}
          width={370}
        />
        <FeatureCard
          icon={<Icon name="clock" size={44} />}
          title="Context window"
          value={CONTEXT_SHORT}
          accent={C.neon}
          delay={R(6.6)}
          width={370}
        />
        <FeatureCard
          icon={<Icon name="unlock" size={44} />}
          title="Commercial-friendly"
          value={LICENSE}
          accent={C.neon}
          delay={R(8.6)}
          width={370}
        />
      </div>

      <Reveal delay={R(11.2)} y={20}>
        <ChipRow
          items={["a single rented GPU", "or a high-end local workstation"]}
          accent={C.neon}
          delay={R(11.2)}
          size={28}
        />
      </Reveal>
      <Mono delay={R(12.6)} size={26} color={C.gray} style={{ letterSpacing: 5 }}>
        THIS AFTERNOON
      </Mono>
    </AbsoluteFill>
  );
};

/** The span, with the model standing on it. Both piers keep their own colour —
 * the bridge does not resolve the two philosophies, it connects them. */
export const BridgesTheGap: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
      }}
    >
      <div
        style={{
          position: "relative",
          width: 1520,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <Panel
          delay={R(0.4)}
          accent={C.qwen}
          width={430}
          padding={44}
          style={{ alignItems: "center", gap: 12 }}
        >
          <Icon name="globe" size={54} color={C.qwen} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 36,
              color: C.qwen,
              textAlign: "center",
              lineHeight: 1.2,
            }}
          >
            Frontier API performance
          </div>
        </Panel>

        {/* the span */}
        <div
          style={{
            position: "absolute",
            left: 430,
            right: 430,
            bottom: 84,
            height: 6,
            borderRadius: 3,
            background: `linear-gradient(90deg, ${C.qwen}, ${C.neon})`,
            boxShadow: `0 0 24px ${C.neon}77`,
            scale: `${interpolate(frame, [R(1.4), R(2.4)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            })} 1`,
          }}
        />

        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 108,
            translate: "-50% 0px",
            opacity: interpolate(frame, [R(2.6), R(3.2)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div
            style={{
              padding: "18px 40px",
              borderRadius: 14,
              border: `1px solid ${C.neon}`,
              background: `${C.bg}ee`,
              boxShadow: glow(C.neon, 1.2),
              fontFamily: F.bold,
              fontSize: 40,
              color: C.neon,
              whiteSpace: "nowrap",
            }}
          >
            {MODEL}
          </div>
        </div>

        <Panel
          delay={R(3.6)}
          accent={C.neon}
          active
          width={430}
          padding={44}
          style={{ alignItems: "center", gap: 12 }}
        >
          <Icon name="server" size={54} color={C.neon} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 36,
              color: C.neon,
              textAlign: "center",
              lineHeight: 1.2,
            }}
          >
            Local, private, cost-effective
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

export const FinalCta: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 54, [0, 27, 54], [0.6, 1, 0.6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 46,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        More deep dives on running modern AI models
      </Kicker>

      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Reveal delay={R(5.2)} y={20}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "24px 46px",
              borderRadius: 14,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}14`,
              fontFamily: F.bold,
              fontSize: 42,
              color: C.neon,
            }}
          >
            <Icon name="bolt" size={36} color={C.neon} />
            Like
          </div>
        </Reveal>
        <Reveal delay={R(6.4)} y={20}>
          <div
            style={{
              padding: "24px 58px",
              borderRadius: 14,
              background: C.neon,
              color: C.bg,
              fontFamily: F.bold,
              fontSize: 46,
              letterSpacing: 3,
              boxShadow: `0 0 ${32 * pulse}px ${C.neon}bb`,
            }}
          >
            SUBSCRIBE
          </div>
        </Reveal>
      </div>

      <Reveal delay={R(8.6)} y={22}>
        <Panel
          delay={R(8.6)}
          accent={C.neon}
          active
          width={1180}
          padding={44}
          style={{ alignItems: "center", gap: 22 }}
        >
          <Mono size={22} color={C.gray} style={{ letterSpacing: 5 }}>
            DROP A COMMENT
          </Mono>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 50,
              color: C.white,
              textAlign: "center",
            }}
          >
            What hardware are you running this on?
          </div>
          <ChipRow
            items={["RTX 3090", "RTX 4090", "RTX 5090", "L40S", "H100"]}
            accent={C.neon}
            delay={R(11.0)}
            stagger={6}
            size={24}
          />
        </Panel>
      </Reveal>
    </AbsoluteFill>
  );
};
