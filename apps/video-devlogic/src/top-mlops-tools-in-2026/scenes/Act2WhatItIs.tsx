import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Decline } from "../components/Decline";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/**
 * The definition, reduced to the clause the narration says is the whole story.
 *
 * Putting the sentence on screen would just be the voice-over in a serif face.
 * What is worth drawing is the arithmetic inside it: an existing practice, plus
 * exactly three nouns, and the three nouns are what the next thirteen acts are
 * about. So DevOps arrives grey and finished, and the additions arrive lit, one
 * per word.
 */
export const TheDefinition: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const wholeStory = interpolate(frame, [r(111.77), r(112.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(95.07)}>Definition</Kicker>

      <div style={{ height: 54 }} />

      {/* the lifecycle, still nameless — act 3 puts the names on it */}
      <div style={{ width: 1240 }}>
        <div style={{ display: "flex", gap: 12 }}>
          {Array.from({ length: 6 }, (_, i) => (
            <Reveal key={i} delay={r(101.69 + i * 0.14)} y={12}>
              <div
                style={{
                  width: (1240 - 12 * 5) / 6,
                  height: 54,
                  borderRadius: 10,
                  background: `${C.panel}88`,
                  border: `1px solid ${C.gray}22`,
                }}
              />
            </Reveal>
          ))}
        </div>
        <Reveal delay={r(104.33)} y={10}>
          <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ height: 1, flex: 1, background: `${C.gray}44` }} />
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 4,
                color: C.gray,
              }}
            >
              END TO END
            </div>
            <div style={{ height: 1, flex: 1, background: `${C.gray}44` }} />
          </div>
        </Reveal>
      </div>

      <div style={{ height: 76 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Reveal delay={r(108.45)} y={18}>
          <div
            style={{
              padding: "20px 40px",
              borderRadius: 16,
              border: `1px solid ${C.gray}44`,
              fontFamily: F.bold,
              fontSize: 46,
              color: C.gray,
            }}
          >
            DevOps
          </div>
        </Reveal>

        <Reveal delay={r(108.93)} y={0}>
          <div style={{ fontFamily: F.bold, fontSize: 46, color: C.gray }}>+</div>
        </Reveal>

        <div
          style={{
            display: "flex",
            gap: 16,
            padding: 14,
            borderRadius: 20,
            border: `1px solid ${C.neon}${wholeStory > 0.5 ? "aa" : "00"}`,
            boxShadow: wholeStory > 0.5 ? glow(C.neon, 0.7) : "none",
          }}
        >
          <Chip delay={r(109.11)} accent={C.neon} size={30} solid>
            data
          </Chip>
          <Chip delay={r(109.51)} accent={C.neon} size={30} solid>
            models
          </Chip>
          <Chip delay={r(110.19)} accent={C.neon} size={30} solid>
            experiments
          </Chip>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Slot: React.FC<{
  index: string;
  label: string | null;
  delay: number;
  accent: string;
  tag?: string;
  tagAt?: number;
}> = ({ index, label, delay, accent, tag, tagAt }) => (
  <Reveal delay={delay} y={18}>
    <div
      style={{
        width: 340,
        padding: "24px 30px",
        borderRadius: 18,
        border: label ? `1px solid ${accent}aa` : `1px dashed ${accent}55`,
        background: label ? `${accent}12` : "transparent",
        boxShadow: label ? `0 0 34px ${accent}22` : "none",
      }}
    >
      <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.gray }}>
        {index}
      </div>
      <div
        style={{
          marginTop: 10,
          fontFamily: F.bold,
          fontSize: 40,
          color: label ? C.white : `${C.gray}55`,
          textShadow: label ? textGlow(accent, 0.6) : "none",
        }}
      >
        {label ?? "—"}
      </div>
      {tag ? (
        <Reveal delay={tagAt ?? delay} y={8}>
          <div
            style={{
              marginTop: 12,
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: 2,
              color: accent,
            }}
          >
            {tag}
          </div>
        </Reveal>
      ) : null}
    </div>
  </Reveal>
);

/** Two parts, then three, and the third one is why nothing else has to change. */
export const TheThirdMovingPart: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 28 }}>
        <Slot
          index="MOVING PART 01"
          label="Code"
          delay={r(117.11)}
          accent={C.gray}
          tag="unchanged"
          tagAt={r(132.37)}
        />
        <Slot
          index="MOVING PART 02"
          label="Infrastructure"
          delay={r(118.25)}
          accent={C.gray}
          tag="unchanged"
          tagAt={r(134.37)}
        />
        <Slot
          index="MOVING PART 03"
          label="Data"
          delay={r(129.91)}
          accent={C.qwen}
          tag="this week's"
          tagAt={r(136.11)}
        />
      </div>

      <div style={{ height: 64 }} />

      <FlowChain
        nodes={[
          { label: "commit" },
          { label: "tests run" },
          { label: "artifact" },
          { label: "deploys" },
        ]}
        delays={[r(119.89), r(120.75), r(122.11), r(123.45)]}
        stagger={26}
        accent={C.gray}
        nodeWidth={230}
        compact
      />

      <div style={{ height: 58 }} />

      <Reveal delay={r(137.51)} y={20}>
        <div
          style={{
            padding: "20px 54px",
            borderRadius: 16,
            border: `1px solid ${C.danger}aa`,
            background: `${C.danger}12`,
            fontFamily: F.bold,
            fontSize: 40,
            color: C.danger,
            letterSpacing: 1,
          }}
        >
          a worse system
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const Addition: React.FC<{
  icon: "layers" | "branch" | "chart";
  title: string;
  delay: number;
  children: React.ReactNode;
}> = ({ icon, title, delay, children }) => (
  <Panel delay={delay} accent={C.neon} active width={450} padding={36} style={{ gap: 20 }}>
    <Icon name={icon} size={34} color={C.neon} />
    <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1.15 }}>
      {title}
    </div>
    {children}
  </Panel>
);

/** The three things a DevOps pipeline was never asked to carry. */
export const ThreeThingsDevOpsNeverNeeded: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(140.55)}>Three additions</Kicker>

      <div style={{ height: 50 }} />

      <div style={{ display: "flex", gap: 30, alignItems: "stretch" }}>
        <Addition icon="layers" title="Data and model versioning" delay={r(143.53)}>
          <div style={{ fontFamily: F.mono, fontSize: 21, color: C.gray, letterSpacing: 1 }}>
            data@v7 · model@v4
          </div>
        </Addition>

        <Addition icon="branch" title="Experiment lineage" delay={r(146.49)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { t: "deployed model", d: 149.51, head: true },
              { t: "← the run", d: 150.81, head: false },
              { t: "← the dataset", d: 151.21, head: false },
              { t: "← the commit", d: 152.13, head: false },
            ].map((row) => (
              <Reveal key={row.t} delay={r(row.d)} y={8}>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 21,
                    letterSpacing: 1,
                    color: row.head ? C.white : C.neon,
                  }}
                >
                  {row.t}
                </div>
              </Reveal>
            ))}
          </div>
        </Addition>

        <Addition icon="chart" title="Statistical evaluation" delay={r(153.83)}>
          <Struck at={r(155.65)} color={C.gray} to={0.35}>
            <div style={{ fontFamily: F.mono, fontSize: 21, color: C.gray, letterSpacing: 1 }}>
              pass / fail
            </div>
          </Struck>
        </Addition>
      </div>
    </AbsoluteFill>
  );
};

/** A boolean against a number that only means anything with its conditions. */
export const YesNoVersusANumber: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <SplitCompare
        delay={r(157.75)}
        left={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
            <Mono delay={r(157.75)} size={22} color={C.gray} style={{ letterSpacing: 4 }}>
              UNIT TEST
            </Mono>
            <Reveal delay={r(158.83)} y={16}>
              <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
                <div style={{ fontFamily: F.bold, fontSize: 68, color: C.neon }}>YES</div>
                <div style={{ fontFamily: F.bold, fontSize: 44, color: `${C.gray}66` }}>/</div>
                <div style={{ fontFamily: F.bold, fontSize: 68, color: C.gray }}>NO</div>
              </div>
            </Reveal>
          </div>
        }
        right={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
            <Mono delay={r(160.45)} size={22} color={C.gray} style={{ letterSpacing: 4 }}>
              MODEL EVALUATION
            </Mono>
            <Reveal delay={r(162.11)} y={16}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 68,
                  color: C.qwen,
                  textShadow: textGlow(C.qwen, 0.8),
                  letterSpacing: 6,
                }}
              >
                0.•••
              </div>
            </Reveal>
            <div style={{ display: "flex", gap: 14 }}>
              <Chip delay={r(163.53)} accent={C.qwen} size={22}>
                on a slice
              </Chip>
              <Chip delay={r(164.85)} accent={C.qwen} size={22}>
                at a threshold
              </Chip>
            </div>
          </div>
        }
      />

      <div style={{ height: 56 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Decline delay={r(167.61)} width={640} height={200} accent={C.qwen} />

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Mono delay={r(170.37)} size={20} color={C.gray} style={{ letterSpacing: 4 }}>
            CI
          </Mono>
          <div style={{ display: "flex", gap: 10 }}>
            {Array.from({ length: 8 }, (_, i) => (
              <Reveal key={i} delay={r(170.37 + i * 0.06)} y={10}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 8,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: `${C.neon}14`,
                    border: `1px solid ${C.neon}66`,
                  }}
                >
                  <Icon name="check" size={22} color={C.neon} strokeWidth={2} />
                </div>
              </Reveal>
            ))}
          </div>
          <Mono delay={r(172.27)} size={20} color={C.neon} style={{ letterSpacing: 3 }}>
            all green, all along
          </Mono>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const AbsentCard: React.FC<{ label: string; delay: number }> = ({ label, delay }) => (
  <Reveal delay={delay} y={18}>
    <div
      style={{
        width: 420,
        height: 150,
        borderRadius: 18,
        border: `1px dashed ${C.gray}44`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
      }}
    >
      <div style={{ fontFamily: F.bold, fontSize: 34, color: `${C.gray}77` }}>{label}</div>
      <div style={{ fontFamily: F.mono, fontSize: 19, letterSpacing: 3, color: `${C.gray}55` }}>
        NEVER FIRES
      </div>
    </div>
  </Reveal>
);

/**
 * Two things that do not happen, and a curve that does not exist until it is
 * plotted. The measurement toggle lands on the word "measuring", which is the
 * only reason the ghost was drawn dotted in the first place.
 */
export const NoRedBuild: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const measured = interpolate(frame, [r(185.63), r(186.3)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(174.49)}>Coming from pure software</Kicker>

      <div style={{ height: 48 }} />

      <div style={{ display: "flex", gap: 34 }}>
        <AbsentCard label="red build" delay={r(178.49)} />
        <AbsentCard label="exception in the logs" delay={r(180.33)} />
      </div>

      <div style={{ height: 54 }} />

      <Decline delay={r(182.97)} measured={measured} width={780} height={230} accent={C.qwen} />
    </AbsoluteFill>
  );
};

/** Where it sits, and what it is for. */
export const TheGap: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Reveal delay={r(189.41)} x={-30} y={0}>
          <div
            style={{
              width: 400,
              height: 260,
              borderRadius: 20,
              border: `1px solid ${C.gray}33`,
              background: `${C.panel}55`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.bold,
              fontSize: 40,
              color: C.gray,
              textAlign: "center",
              padding: 30,
            }}
          >
            Data science
          </div>
        </Reveal>

        <Reveal delay={r(187.97)} y={22}>
          <div
            style={{
              padding: "34px 46px",
              borderRadius: 20,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}14`,
              boxShadow: glow(C.neon, 0.9),
              fontFamily: F.bold,
              fontSize: 52,
              color: C.neon,
              textShadow: textGlow(C.neon),
            }}
          >
            MLOps
          </div>
        </Reveal>

        <Reveal delay={r(190.27)} x={30} y={0}>
          <div
            style={{
              width: 400,
              height: 260,
              borderRadius: 20,
              border: `1px solid ${C.gray}33`,
              background: `${C.panel}55`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.bold,
              fontSize: 40,
              color: C.gray,
              textAlign: "center",
              padding: 30,
            }}
          >
            Software engineering
          </div>
        </Reveal>
      </div>

      <div style={{ height: 60 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Reveal delay={r(192.73)} y={14}>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>
            prototypes
          </div>
        </Reveal>
        <Reveal delay={r(193.4)} y={0}>
          <Icon name="target" size={26} color={C.neon} />
        </Reveal>
        <Reveal delay={r(193.69)} y={14}>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.white, letterSpacing: 2 }}>
            systems
          </div>
        </Reveal>
      </div>

      <div style={{ height: 34 }} />

      <div style={{ display: "flex", gap: 16 }}>
        <Chip delay={r(194.43)} accent={C.neon} size={26}>
          reliable
        </Chip>
        <Chip delay={r(195.11)} accent={C.neon} size={26}>
          observable
        </Chip>
        <Chip delay={r(196.19)} accent={C.neon} size={26}>
          continuously improving
        </Chip>
      </div>
    </AbsoluteFill>
  );
};
