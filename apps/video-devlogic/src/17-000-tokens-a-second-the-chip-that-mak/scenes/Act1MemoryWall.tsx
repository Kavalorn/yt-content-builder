import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { MemoryWall } from "../../shared/MemoryWall";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { ServerRack } from "../../shared/ServerRack";
import { SiliconDie } from "../../shared/SiliconDie";
import { StageRail } from "../../shared/StageRail";
import { CountUp } from "../../shared/Stat";
import { TileField } from "../../shared/TileField";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { PowerSplit } from "../components/PowerSplit";
import { off, type SceneComponent } from "../timeline";

/**
 * The gate. The number is the hook and it lands before anything else exists on
 * screen; then the rack it is *not* running on arrives beside it; then the
 * four costs that rack drags along are replaced — in the same box, so the
 * substitution is the motion — by one die.
 */
export const Hook17k: SceneComponent = () => {
  const frame = useCurrentFrame();

  const drag = [
    { icon: "bolt" as const, label: "power draw" },
    { icon: "repeat" as const, label: "cooling loop" },
    { icon: "box" as const, label: "floor space" },
    { icon: "dollar" as const, label: "capital cost" },
  ];

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div
          style={{
            textAlign: "center",
            translate: `0px ${interpolate(frame, [off(5.0), off(6.1)], [0, -238], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            })}px`,
          }}
        >
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 210,
              lineHeight: 1,
              color: C.white,
              textShadow: textGlow(C.neon, 1.6),
              opacity: interpolate(frame, [off(0.3), off(0.9)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <CountUp to={17000} delay={off(0.4)} duration={62} group />
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: F.mono,
              fontSize: 32,
              letterSpacing: 10,
              textTransform: "uppercase",
              color: C.neon,
              opacity: interpolate(frame, [off(2.4), off(3.0)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            tokens / second
          </div>
        </div>
      </AbsoluteFill>

      <div
        style={{
          position: "absolute",
          left: 150,
          right: 150,
          bottom: 84,
          height: 450,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 110,
        }}
      >
        <ServerRack
          units={[
            { label: "coolant manifold", u: 1, accent: C.teal },
            { label: "GPU node", sub: "8 × accelerator", u: 2, accent: C.qwen },
            { label: "GPU node", sub: "8 × accelerator", u: 2, accent: C.qwen },
            { label: "GPU node", sub: "8 × accelerator", u: 2, accent: C.qwen },
            { label: "power shelf", sub: "3 × 15 kW", u: 1, accent: C.qwen },
          ]}
          width={370}
          height={400}
          accent={C.qwen}
          liquid
          liquidAt={off(6.6)}
          delay={off(5.4)}
        />

        <div style={{ position: "relative", width: 700, height: 340 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 26,
              opacity: interpolate(
                frame,
                [off(6.4), off(7.0), off(9.7), off(10.3)],
                [0, 1, 1, 0],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
              ),
            }}
          >
            {drag.map((d, i) => (
              <Reveal
                key={d.label}
                delay={off(6.5 + i * 0.35)}
                duration={10}
                x={-26}
                y={0}
                style={{ display: "flex", alignItems: "center", gap: 22 }}
              >
                <Icon name={d.icon} size={38} color={C.danger} />
                <span style={{ fontFamily: F.regular, fontSize: 40, color: C.gray }}>
                  {d.label}
                </span>
              </Reveal>
            ))}
          </div>

          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              opacity: interpolate(frame, [off(9.9), off(10.7)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <SiliconDie
              blocks={[{ label: "a single die", sub: "same workload", cells: true }]}
              label="one package"
              width={700}
              height={300}
              delay={off(9.9)}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Who owns the market, then the first crack in it: a sliver of the power
 * budget does the work and the rest of the bar refuses to say what it is for.
 */
export const NvidiaThrone: SceneComponent = () => {
  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(5.2)} style={{ padding: 130 }}>
        <div style={{ width: 1440 }}>
          <Kicker delay={off(0.3)} accent={C.qwen}>
            the AI hardware race
          </Kicker>
          <div style={{ height: 52 }} />
          <TileField
            cols={30}
            rows={6}
            ratio={0.88}
            from={off(0.9)}
            to={off(3.4)}
            failColor={C.qwen}
            passColor="#39434C"
            gap={7}
            seed={11}
          />
          <div style={{ height: 56 }} />
          <Reveal delay={off(2.9)} y={22}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 96,
                letterSpacing: 14,
                color: C.qwen,
                textShadow: textGlow(C.qwen, 1.2),
                textAlign: "center",
              }}
            >
              NVIDIA
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={off(5.1)} to={off(11.2)} style={{ padding: 130 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <PowerSplit
            title="one GPU · energy budget"
            computeShare={0.15}
            computeLabel="compute"
            delay={off(5.6)}
            width={1440}
          />
          <div style={{ height: 60 }} />
          <Reveal delay={off(8.6)} y={20}>
            <div style={{ fontFamily: F.regular, fontSize: 40, color: C.gray }}>
              so what is the rest of it doing?
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The answer, then the name for it. Three and a half seconds, two hits. */
export const TheWall: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 130 }}
    >
      <PowerSplit
        computeShare={0.15}
        computeLabel="compute"
        revealLabel="moving data"
        revealAt={off(0.35)}
        delay={0}
        growDuration={1}
        width={1440}
      />
      <div style={{ height: 78 }} />
      <Title delay={off(1.6)} size={104} accent={C.danger}>
        The Memory Wall
      </Title>
    </AbsoluteFill>
  );
};

/** The mechanism behind the name: the weights have to travel before they work. */
export const EightyPercent: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 90 }}
    >
      <div style={{ alignSelf: "flex-start", marginLeft: 70 }}>
        <Kicker delay={off(0.3)} accent={C.qwen}>
          every single token
        </Kicker>
      </div>
      <div style={{ height: 40 }} />
      <MemoryWall
        computeLabel="compute cores"
        computeSub="the arithmetic"
        memoryLabel="HBM"
        memorySub="high-bandwidth memory"
        payload="model weights"
        trafficAt={off(1.8)}
        travel={44}
        moveCost={0.86}
        computeCost={0.14}
        moveLabel="fetching the weights"
        computeCostLabel="using them"
        costsAt={off(6.2)}
        accent={C.qwen}
        costColor={C.danger}
        width={1400}
        delay={off(0.6)}
      />
      <div style={{ height: 34 }} />
      <Reveal delay={off(11.0)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "16px 34px",
            borderRadius: 999,
            border: `1px solid ${C.danger}66`,
            background: `${C.danger}14`,
          }}
        >
          <Icon name="alert" size={32} color={C.danger} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
            ~6× more energy to move a weight than to use it
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The same diagram with the expensive part deleted — then the channel mark. */
export const AmdMove: SceneComponent = () => {
  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(4.35)} style={{ padding: 110 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={off(0.2)}>the bypass</Kicker>
          <div style={{ height: 50 }} />
          <MemoryWall
            computeLabel="compute cores"
            memoryLabel="HBM"
            payload="model weights"
            fused
            fusedAt={off(0.9)}
            fusedNote="nothing left to fetch"
            accent={C.neon}
            width={1360}
            delay={0}
          />
        </div>
      </Phase>

      <Phase from={off(4.25)} to={off(6.4)} fade={6} style={{ padding: 110 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 26,
          }}
        >
          <Img
            src={staticFile("brand/ChannelLogo.png")}
            style={{
              width: 140,
              height: 140,
              objectFit: "contain",
              filter: `drop-shadow(0 0 30px ${C.neon}66)`,
            }}
          />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 76,
              letterSpacing: 6,
              color: C.white,
              textShadow: textGlow(C.neon, 1.1),
            }}
          >
            DevLogic
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The deal, and a promise of what the next five minutes contain. */
export const TaalasCard: SceneComponent = () => {
  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(6.05)} style={{ padding: 120 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={off(0.2)}>the deal</Kicker>
          <div style={{ height: 58 }} />
          <FlowChain
            nodes={[
              { label: "Taalas", sub: "Toronto · startup", accent: C.neon },
              { label: "AMD", sub: "acquirer", accent: C.qwen },
            ]}
            nodeWidth={430}
            delays={[off(0.9), off(2.4)]}
            accent={C.neon}
          />
          <div style={{ height: 54 }} />
          <ChipRow
            items={["AI inference", "custom silicon"]}
            delay={off(3.6)}
            stagger={7}
            accent={C.neon}
            size={30}
          />
        </div>
      </Phase>

      <Phase from={off(5.95)} to={off(11.8)} style={{ padding: 120 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={off(6.2)}>coming up</Kicker>
          <div style={{ height: 62 }} />
          <StageRail
            stages={[
              { label: "The trick", sub: "a model with no memory" },
              { label: "The numbers", sub: "speed, watts, dollars" },
              { label: "The catch", sub: "silicon that cannot change" },
            ]}
            delays={[off(6.6), off(7.7), off(8.8)]}
            width={1320}
            accent={C.neon}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
