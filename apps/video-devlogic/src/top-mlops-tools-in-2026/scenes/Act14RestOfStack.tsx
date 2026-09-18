import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ToolMark } from "../components/ToolMark";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/** Everything that was optional until something started answering requests. */
export const OnceSomethingIsLive: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(1069.99)}>The rest of the stack</Kicker>

      <div style={{ height: 44 }} />

      <Reveal delay={r(1073.29)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "26px 50px",
            borderRadius: 999,
            border: `1px solid ${C.neon}`,
            background: `${C.neon}14`,
            boxShadow: glow(C.neon, 0.8),
          }}
        >
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: "50%",
              background: C.neon,
              boxShadow: glow(C.neon, 1),
            }}
          />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 46,
              color: C.neon,
              letterSpacing: 3,
              textShadow: textGlow(C.neon, 0.8),
            }}
          >
            LIVE
          </div>
        </div>
      </Reveal>

      <Reveal delay={r(1071.57)} y={14} style={{ marginTop: 40 }}>
        <Mono size={24} color={C.gray} style={{ letterSpacing: 3 }}>
          urgent only after this point
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * Training-time features and serving-time features drawn as two separate
 * implementations of one idea, with the disagreement between them shown as a
 * gap rather than as an error. The narration says it is discovered late, so
 * the danger colour arrives late too — on "incident review", not on the split.
 */
export const FeatureStores: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const found = interpolate(frame, [r(1089.43), r(1090.1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <ToolMark tool="feast" delay={r(1076.61)} size={54} role="Feature store" />

      <div style={{ height: 50 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        {[
          { t: "computed during training", at: 1079.87 },
          { t: "served in production", at: 1082.25 },
        ].map((b, i) => (
          <React.Fragment key={b.t}>
            {i === 1 ? (
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 46,
                  color: found > 0.5 ? C.danger : C.gray,
                }}
              >
                {found > 0.5 ? "≠" : "="}
              </div>
            ) : null}
            <Reveal delay={r(b.at)} y={20}>
              <div
                style={{
                  width: 520,
                  padding: 34,
                  borderRadius: 18,
                  border: `1px solid ${C.neon}88`,
                  background: `${C.neon}0D`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                }}
              >
                <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{b.t}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  {[0, 1, 2, 3, 4].map((k) => (
                    <div
                      key={k}
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 8,
                        background: `${C.neon}22`,
                        border: `1px solid ${C.neon}55`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </Reveal>
          </React.Fragment>
        ))}
      </div>

      <div style={{ height: 54 }} />

      <Reveal delay={r(1085.31)} y={16}>
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 30,
            color: C.gray,
          }}
        >
          two implementations that quietly disagree
        </div>
      </Reveal>

      <div style={{ height: 34, opacity: found }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 3,
            color: C.danger,
          }}
        >
          <Icon name="alert" size={26} color={C.danger} />
          FOUND IN THE INCIDENT REVIEW, LATE
        </div>
      </div>
    </AbsoluteFill>
  );
};

const StackCard: React.FC<{
  tools: React.ReactNode;
  title: string;
  items: { t: string; at: number }[];
  delay: number;
}> = ({ tools, title, items, delay }) => (
  <Reveal delay={delay} y={20}>
    <div
      style={{
        width: 640,
        minHeight: 340,
        padding: 36,
        borderRadius: 20,
        border: `1px solid ${C.neon}55`,
        background: `${C.neon}0D`,
        display: "flex",
        flexDirection: "column",
        gap: 22,
      }}
    >
      <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{title}</div>
      <div style={{ display: "flex", gap: 12 }}>{tools}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {items.map((i) => (
          <Reveal key={i.t} delay={i.at} y={8}>
            <div
              style={{
                padding: "10px 20px",
                borderRadius: 999,
                border: `1px solid ${C.gray}33`,
                fontFamily: F.mono,
                fontSize: 21,
                color: C.gray,
              }}
            >
              {i.t}
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </Reveal>
);

/** Packaging and watching: two jobs, usually two different people. */
export const ServingAndMonitoring: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 40, alignItems: "flex-start" }}>
        <StackCard
          title="Serving frameworks"
          delay={r(1092.55)}
          tools={<ToolMark tool="bentoml" delay={r(1093.79)} size={34} role={null} />}
          items={[
            { t: "answers requests properly", at: r(1096.83) },
            { t: "a different job from training", at: r(1098.99) },
            { t: "usually a different person", at: r(1101.11) },
          ]}
        />

        <StackCard
          title="Monitoring"
          delay={r(1103.29)}
          tools={
            <>
              <ToolMark tool="evidently" delay={r(1104.65)} size={34} role={null} />
              <ToolMark tool="fiddler" delay={r(1105.79)} size={34} role={null} />
            </>
          }
          items={[
            { t: "drift", at: r(1107.91) },
            { t: "regressions", at: r(1108.45) },
            { t: "latency", at: r(1109.29) },
            { t: "cost anomalies", at: r(1110.47) },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/** What 2026 bolted on top of all of it. */
export const TheExtraLayer: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(1112.39)} y={18}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 92,
              color: C.neon,
              textShadow: textGlow(C.neon, 0.9),
            }}
          >
            2026
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 38, color: C.gray }}>
            adds a whole extra layer
          </div>
        </div>
      </Reveal>

      <div style={{ height: 62 }} />

      <Reveal delay={r(1115.19)} y={16}>
        <div
          style={{
            padding: "20px 40px",
            borderRadius: 14,
            border: `1px solid ${C.neon}88`,
            background: `${C.neon}12`,
            fontFamily: F.bold,
            fontSize: 34,
            color: C.white,
          }}
        >
          generative pipelines
        </div>
      </Reveal>

      <div style={{ height: 62 }} />

      <Reveal delay={r(1119.39)} y={20}>
        <div
          style={{
            width: 1100,
            padding: 34,
            borderRadius: 18,
            border: `1px solid ${C.neon}66`,
            background: `${C.neon}0D`,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
            Prompt and dataset versioning
          </div>
          <Reveal delay={r(1121.71)} y={8}>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 24,
                letterSpacing: 2,
                color: C.neon,
              }}
            >
              a prompt is code now
            </div>
          </Reveal>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Two more, and the reason a trace is not a luxury. */
export const EvalsAndTracing: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const bad = interpolate(frame, [r(1135.83), r(1136.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(1125.07)} y={18}>
        <div
          style={{
            width: 1100,
            padding: 30,
            borderRadius: 18,
            border: `1px solid ${C.neon}66`,
            background: `${C.neon}0D`,
            display: "flex",
            alignItems: "center",
            gap: 24,
          }}
        >
          <Icon name="target" size={32} color={C.neon} />
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
            Evaluation sets and judges
          </div>
          <Reveal delay={r(1127.71)} y={0}>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>
              no single correct output
            </div>
          </Reveal>
        </div>
      </Reveal>

      <div style={{ height: 54 }} />

      <Reveal delay={r(1130.67)} y={18}>
        <div style={{ display: "flex", flexDirection: "column", gap: 20, alignItems: "center" }}>
          <div style={{ display: "flex", gap: 10 }}>
            {Array.from({ length: 9 }, (_, i) => {
              const broken = i === 3 && bad > 0.5;
              const color = broken ? C.danger : C.neon;
              return (
                <Reveal key={i} delay={r(1131.23 + i * 0.05)} y={12}>
                  <div
                    style={{
                      width: 128,
                      height: 92,
                      borderRadius: 12,
                      border: `1px solid ${color}${broken ? "" : "66"}`,
                      background: `${color}${broken ? "20" : "10"}`,
                      boxShadow: broken ? glow(C.danger, 0.7) : "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.mono,
                      fontSize: 24,
                      color,
                    }}
                  >
                    {i + 1}
                  </div>
                </Reveal>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 18 }}>
            {["tool calls", "retrieval steps", "agent hops"].map((k, i) => (
              <Reveal key={k} delay={r([1131.47, 1132.45, 1133.37][i])} y={10}>
                <div
                  style={{
                    padding: "10px 22px",
                    borderRadius: 999,
                    border: `1px solid ${C.neon}55`,
                    fontFamily: F.mono,
                    fontSize: 21,
                    color: C.neon,
                  }}
                >
                  {k}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Reveal>

      <div style={{ height: 40, opacity: bad }}>
        <Mono size={24} color={C.danger} style={{ letterSpacing: 3 }}>
          fine at both ends
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/** The line the whole act has been walking towards. */
export const NotABugReport: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 16 }}>
        {[
          { t: "safety", at: 1139.19 },
          { t: "privacy", at: 1139.73 },
          { t: "cost monitoring", at: 1140.37 },
        ].map((c) => (
          <Reveal key={c.t} delay={r(c.at)} y={14}>
            <div
              style={{
                padding: "14px 30px",
                borderRadius: 999,
                border: `1px solid ${C.neon}88`,
                background: `${C.neon}12`,
                fontFamily: F.bold,
                fontSize: 30,
                color: C.white,
              }}
            >
              {c.t}
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 70 }} />

      <Reveal delay={r(1143.27)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontFamily: F.bold,
            fontSize: 44,
            color: C.gray,
          }}
        >
          <Icon name="repeat" size={38} color={C.gray} />
          an agent stuck in a loop
        </div>
      </Reveal>

      <div style={{ height: 44 }} />

      <Reveal delay={r(1146.09)} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "26px 52px",
            borderRadius: 16,
            border: `1px solid ${C.danger}`,
            background: `${C.danger}14`,
            boxShadow: glow(C.danger, 0.7),
          }}
        >
          <Icon name="dollar" size={40} color={C.danger} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              color: C.danger,
              textShadow: textGlow(C.danger, 0.9),
            }}
          >
            an invoice
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
