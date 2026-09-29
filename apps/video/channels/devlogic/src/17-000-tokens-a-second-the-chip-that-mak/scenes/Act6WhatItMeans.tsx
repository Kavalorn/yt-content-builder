import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { GroupMap } from "../../shared/GroupMap";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The viewer's actual question, asked on the surface they would ask it on. */
export const WhereYouStand: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 120 }}
    >
      <AppWindow
        url="your cart · 1 item"
        title="Checkout"
        accent={C.qwen}
        width={1280}
        delay={off(0.4)}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 34,
            padding: "26px 10px",
          }}
        >
          <div
            style={{
              width: 130,
              height: 130,
              borderRadius: 16,
              border: `1px solid ${C.qwen}55`,
              background: `${C.qwen}12`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              opacity: interpolate(frame, [off(1.2), off(1.8)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <Icon name="gpu" size={70} color={C.qwen} />
          </div>
          <div style={{ flex: 1 }}>
            <Reveal delay={off(1.4)} y={16}>
              <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>
                RTX graphics card
              </div>
              <div
                style={{
                  marginTop: 10,
                  fontFamily: F.mono,
                  fontSize: 26,
                  color: C.gray,
                }}
              >
                arriving next week
              </div>
            </Reveal>
          </div>
          <Reveal delay={off(5.4)} y={0} x={30}>
            <div
              style={{
                padding: "22px 44px",
                borderRadius: 12,
                border: `1px solid ${C.danger}88`,
                background: `${C.danger}18`,
                boxShadow: glow(C.danger, 0.5),
                fontFamily: F.bold,
                fontSize: 36,
                color: C.danger,
                whiteSpace: "nowrap",
              }}
            >
              Cancel order?
            </div>
          </Reveal>
        </div>
      </AppWindow>
    </AbsoluteFill>
  );
};

/** The answer, before the reasons for it. */
export const AbsolutelyNot: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 120 }}
    >
      <div
        style={{
          opacity: interpolate(frame, [off(0.2), off(0.8)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
          filter: `drop-shadow(0 0 34px ${C.qwen}88)`,
        }}
      >
        <Icon name="gpu" size={170} color={C.qwen} />
      </div>
      <div style={{ height: 50 }} />
      <Title delay={off(0.9)} size={112} accent={C.qwen}>
        Keep the card.
      </Title>
      <div style={{ height: 34 }} />
      <Reveal delay={off(2.4)} y={20}>
        <div style={{ fontFamily: F.regular, fontSize: 38, color: C.gray }}>
          nothing on that die competes for your desk
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Three people who cannot use a frozen chip, and the one word that says why. */
export const YouNeedIt: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 90 }}
    >
      <Kicker delay={off(0.3)} accent={C.qwen}>
        who still needs a general-purpose chip
      </Kicker>
      <div style={{ height: 52 }} />
      <div style={{ display: "flex", gap: 38 }}>
        <FeatureCard
          icon={<Icon name="sliders" size={40} color={C.qwen} />}
          title="Developers"
          sub="a different model every week"
          accent={C.qwen}
          delay={off(1.0)}
          width={410}
          height={260}
        />
        <FeatureCard
          icon={<Icon name="target" size={40} color={C.qwen} />}
          title="Gamers"
          sub="workloads nobody etched"
          accent={C.qwen}
          delay={off(2.4)}
          width={410}
          height={260}
        />
        <FeatureCard
          icon={<Icon name="flask" size={40} color={C.qwen} />}
          title="Researchers"
          sub="training the thing that does not exist yet"
          accent={C.qwen}
          delay={off(3.8)}
          width={410}
          height={260}
        />
      </div>

      <div style={{ height: 56 }} />
      <ChipRow
        items={["swap models", "test architectures", "train locally"]}
        delay={off(7.2)}
        stagger={22}
        accent={C.qwen}
        size={30}
      />

      <div style={{ height: 52 }} />
      <Reveal delay={off(12.0)} y={22}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 72,
            letterSpacing: 2,
            color: C.qwen,
            textShadow: textGlow(C.qwen, 1.2),
          }}
        >
          flexibility
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Who the chip is for: the shape of a billion requests hitting fixed silicon. */
export const EnterprisePlay: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 100 }}
    >
      <Kicker delay={off(0.2)}>who this is actually for</Kicker>
      <div style={{ height: 50 }} />
      <GroupMap
        sources={24}
        targets={4}
        sourceLabel="a billion requests"
        targetLabel="one frozen model, in metal"
        sourceAccent={C.gray}
        targetAccent={C.neon}
        note="the same weights answer every one of them"
        noteAt={off(6.4)}
        width={1440}
        height={370}
        delay={off(0.8)}
      />
      <div style={{ height: 50 }} />
      <ChipRow
        items={["mature model", "frozen weights", "zero latency", "planet scale"]}
        delay={off(3.6)}
        stagger={18}
        accent={C.neon}
        size={29}
      />
    </AbsoluteFill>
  );
};

/** The verdict for the viewer, in three words that the voice does not say. */
export const StillTheKing: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 120 }}
    >
      <div
        style={{
          opacity: interpolate(frame, [off(0.2), off(0.8)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
          filter: `drop-shadow(0 0 40px ${C.qwen}99)`,
        }}
      >
        <Icon name="gpu" size={150} color={C.qwen} />
      </div>
      <div style={{ height: 46 }} />
      <Title delay={off(0.9)} size={124} accent={C.qwen}>
        Default, not obsolete.
      </Title>
    </AbsoluteFill>
  );
};
