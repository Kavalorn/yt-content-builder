import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Icon } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { Ledger } from "../../shared/Ledger";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SiliconDie } from "../../shared/SiliconDie";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Act plate. The one moment in the film where a full stop is the point. */
export const RethinkHardware: SceneComponent = () => (
  <ChapterCard
    index="01"
    kicker="part one"
    title="Hardware, from scratch"
    subtitle="what everybody assumes a chip is"
    accent={C.neon}
  />
);

/**
 * The assumption, drawn as the gap it actually is: software on one side of a
 * line, silicon on the other, and nothing but the line holding them apart.
 */
export const TwoLayers: SceneComponent = () => {
  const frame = useCurrentFrame();

  const question = interpolate(frame, [off(7.2), off(7.7)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const line = interpolate(frame, [off(4.5), off(5.1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110 }}
    >
      <LayerStack
        layers={[
          { label: "model weights", sub: "a file you downloaded", accent: C.gray },
          { label: "runtime + driver", sub: "software", accent: C.gray },
        ]}
        width={1300}
        height={170}
        labelWidth={480}
        delay={off(0.3)}
        stagger={7}
      />

      <div
        style={{
          position: "relative",
          width: 1300,
          height: 120,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            height: 0,
            borderTop: `2px dashed ${question > 0.5 ? C.neon : C.danger}`,
            opacity: line * 0.8,
          }}
        />
        <div
          style={{
            position: "relative",
            padding: "12px 30px",
            borderRadius: 999,
            background: C.bg,
            border: `1px solid ${question > 0.5 ? C.neon : C.danger}66`,
            opacity: line,
            boxShadow: question > 0.5 ? glow(C.neon, 0.7) : "none",
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 30,
              color: C.gray,
              opacity: 1 - question,
            }}
          >
            two separate things
          </span>
          <span
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.bold,
              fontSize: 30,
              color: C.neon,
              whiteSpace: "nowrap",
              opacity: question,
            }}
          >
            what if there were no line?
          </span>
        </div>
      </div>

      <LayerStack
        layers={[
          {
            label: "general-purpose GPU",
            sub: "silicon that knows nothing about your model",
            accent: C.qwen,
          },
        ]}
        width={1300}
        height={92}
        labelWidth={480}
        delay={off(1.9)}
      />
    </AbsoluteFill>
  );
};

/** The move itself: a downloadable file goes in, a die comes out. */
export const EtchTheModel: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 90 }}
    >
      <Kicker delay={off(0.2)}>the idea</Kicker>
      <div style={{ height: 56 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Panel delay={off(0.9)} accent={C.gray} width={380} padding={34}>
          <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>
            Llama 3.1
          </div>
          <div
            style={{
              marginTop: 12,
              fontFamily: F.mono,
              fontSize: 24,
              color: C.gray,
              lineHeight: 1.5,
            }}
          >
            8B parameters
            <br />
            open weights
          </div>
        </Panel>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            opacity: interpolate(frame, [off(2.4), off(3.0)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              color: C.neon,
              textTransform: "uppercase",
            }}
          >
            etched
          </span>
          <svg width={150} height={26} viewBox="0 0 150 26">
            <path
              d="M0 13h124"
              stroke={C.neon}
              strokeWidth={3}
              strokeLinecap="round"
              fill="none"
            />
            <path d="M124 4l20 9-20 9z" fill={C.neon} />
          </svg>
        </div>

        <SiliconDie
          blocks={[
            { label: "neural network", sub: "in the metal", span: 4, cells: true },
            { label: "logic", span: 1 },
          ]}
          label="one die"
          width={820}
          height={370}
          delay={off(3.3)}
          stagger={9}
        />
      </div>

      <div style={{ height: 46 }} />
      <Reveal delay={off(7.3)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "14px 36px",
            borderRadius: 999,
            border: `1px solid ${C.neon}88`,
            background: `${C.neon}14`,
            boxShadow: glow(C.neon, 0.5),
          }}
        >
          <Icon name="check" size={30} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
            Taalas already ships this
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The quote. One of the two places in this film where a whole sentence on
 * screen earns its keep, because it is somebody else's sentence.
 */
export const ModelIsComputer: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 140 }}
    >
      <Reveal delay={off(0.5)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "14px 32px",
            borderRadius: 10,
            border: `1px solid ${C.panel}`,
            background: `${C.panelSoft}`,
          }}
        >
          <Icon name="chart" size={26} color={C.teal} />
          <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>
            “The Last Chip” · Medium
          </span>
        </div>
      </Reveal>

      <div style={{ height: 70 }} />

      <div
        style={{
          fontFamily: F.display,
          fontSize: 210,
          lineHeight: 0.6,
          color: `${C.teal}88`,
          alignSelf: "flex-start",
          marginLeft: 30,
          opacity: interpolate(frame, [off(4.9), off(5.4)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        “
      </div>

      <Reveal delay={off(5.2)} y={24}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 110,
            lineHeight: 1.1,
            color: C.white,
            textAlign: "center",
            textShadow: textGlow(C.neon, 1.1),
          }}
        >
          The model is the computer
        </div>
      </Reveal>

      <div
        style={{
          marginTop: 34,
          height: 4,
          borderRadius: 2,
          background: C.neon,
          boxShadow: glow(C.neon, 1),
          width: interpolate(frame, [off(5.8), off(6.8)], [0, 640], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      />
    </AbsoluteFill>
  );
};

/** What replaces external memory, and exactly where on the die it sits. */
export const MaskRom: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(6.55)} style={{ padding: 110 }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Kicker delay={off(0.2)}>where the weights live</Kicker>
          <div style={{ height: 60 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <div style={{ position: "relative" }}>
              <Panel delay={off(0.6)} accent={C.qwen} width={520} padding={36}>
                <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
                  External HBM
                </div>
                <div
                  style={{
                    marginTop: 14,
                    fontFamily: F.regular,
                    fontSize: 27,
                    color: C.gray,
                    lineHeight: 1.45,
                  }}
                >
                  expensive · power-hungry
                  <br />
                  and a bus away from the cores
                </div>
              </Panel>
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: 0,
                  height: 4,
                  borderRadius: 2,
                  background: C.danger,
                  boxShadow: glow(C.danger, 0.8),
                  width: interpolate(frame, [off(2.8), off(3.6)], [0, 520], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  }),
                }}
              />
            </div>

            <Reveal delay={off(4.4)} y={0} x={-20}>
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>→</div>
            </Reveal>

            <Panel delay={off(4.6)} accent={C.neon} active width={520} padding={36}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 44,
                  color: C.neon,
                  textShadow: textGlow(C.neon, 1),
                }}
              >
                Mask-ROM
              </div>
              <div
                style={{
                  marginTop: 14,
                  fontFamily: F.regular,
                  fontSize: 27,
                  color: C.gray,
                  lineHeight: 1.45,
                }}
              >
                written once, at the factory
                <br />
                inside the die itself
              </div>
            </Panel>
          </div>
        </div>
      </Phase>

      <Phase from={off(6.45)} to={off(13.0)} style={{ padding: 100 }}>
        <LayerStack
          label="one die, in cross-section"
          layers={[
            {
              label: "M8 – M6",
              sub: "weight ROM",
              thickness: 1.3,
              accent: C.neon,
              hatched: true,
            },
            {
              label: "M5 – M1",
              sub: "signal routing",
              thickness: 1.4,
              accent: C.gray,
              hatched: true,
            },
            { label: "transistors", sub: "the arithmetic", thickness: 1.0 },
            { label: "silicon substrate", thickness: 0.8, accent: C.gray },
          ]}
          highlight={[0]}
          highlightAt={off(7.6)}
          note="the parameters, up here"
          noteAt={off(7.9)}
          width={1500}
          height={400}
          labelWidth={330}
          delay={off(6.7)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** Two things stop existing, and then the chip is simply already loaded. */
export const NoFetch: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(3.15)} style={{ padding: 130 }}>
        <Ledger
          items={[
            { label: "memory fetch", state: "missing", at: off(0.1), missAt: off(0.5) },
            {
              label: "bandwidth bottleneck",
              state: "missing",
              at: off(1.3),
              missAt: off(1.7),
            },
          ]}
          numbered={false}
          size={54}
          width={900}
          missColor={C.danger}
        />
      </Phase>

      <Phase from={off(3.05)} to={off(8.5)} style={{ padding: 100 }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <div
            style={{
              opacity: interpolate(frame, [off(3.1), off(3.6)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
              filter: `drop-shadow(0 0 22px ${C.neon}88)`,
            }}
          >
            <Icon name="bolt" size={62} color={C.neon} />
          </div>
          <div style={{ height: 34 }} />
          <SiliconDie
            label="power on"
            blocks={[
              { label: "weights", sub: "already resident", span: 3, cells: true },
              { label: "compute", sub: "reads them in place", span: 1 },
            ]}
            note="nothing has to travel"
            noteAt={off(6.1)}
            width={1360}
            height={370}
            delay={off(3.4)}
            stagger={8}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
