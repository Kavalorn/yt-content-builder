import React from "react";
import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { Contention } from "../../shared/Contention";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Struck } from "../components/Struck";
import { ToolMark } from "../components/ToolMark";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/**
 * Three separate boxes becoming one, drawn as three separate boxes inside one
 * outline rather than as a merge animation. The pieces do not stop existing —
 * the claim is only that somebody else already wired them together.
 */
export const ClearMlCombines: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <ToolMark tool="clearml" delay={r(838.03)} size={80} role={null} />

      <div style={{ height: 56 }} />

      <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
        <Struck at={r(842.27)} color={C.gray} to={0.28}>
          <Reveal delay={r(841.29)} y={16}>
            <div style={{ display: "flex", gap: 10 }}>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    width: 100,
                    height: 108,
                    borderRadius: 10,
                    border: `1px solid ${C.gray}55`,
                  }}
                />
              ))}
            </div>
          </Reveal>
        </Struck>

        <Reveal delay={r(843.01)} y={18}>
          <div
            style={{
              display: "flex",
              gap: 14,
              padding: 20,
              borderRadius: 18,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}0D`,
              boxShadow: glow(C.neon, 0.6),
            }}
          >
            {["tracking", "orchestration", "resources"].map((k, i) => (
              <Reveal key={k} delay={r([843.51, 844.71, 845.73][i])} y={10}>
                <div
                  style={{
                    width: 220,
                    padding: "24px 0",
                    borderRadius: 10,
                    textAlign: "center",
                    border: `1px solid ${C.neon}66`,
                    background: `${C.neon}12`,
                    fontFamily: F.bold,
                    fontSize: 26,
                    color: C.white,
                  }}
                >
                  {k}
                </div>
              </Reveal>
            ))}
          </div>
        </Reveal>
      </div>

      <div style={{ height: 44 }} />

      <Chip delay={r(847.45)} accent={C.neon} size={28} solid>
        one open source platform
      </Chip>
    </AbsoluteFill>
  );
};

/** The three capabilities, and the flag on the one nobody talks about. */
export const CaptureScheduleAllocate: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 28, alignItems: "stretch" }}>
        {[
          {
            icon: "repeat" as const,
            title: "Automated capture",
            sub: "recorded without you instrumenting much",
            at: 849.07,
            subAt: 852.49,
            starred: false,
          },
          {
            icon: "clock" as const,
            title: "Scheduling",
            sub: "work placed onto machines",
            at: 854.31,
            subAt: 855.41,
            starred: false,
          },
          {
            icon: "gpu" as const,
            title: "Resource management",
            sub: "usually missing from this conversation",
            at: 856.97,
            subAt: 858.45,
            starred: true,
          },
        ].map((c) => (
          <Reveal key={c.title} delay={r(c.at)} y={20}>
            <div
              style={{
                width: 440,
                minHeight: 300,
                padding: 36,
                borderRadius: 20,
                border: `1px solid ${C.neon}${c.starred ? "" : "55"}`,
                background: `${C.neon}${c.starred ? "16" : "0D"}`,
                boxShadow: c.starred ? glow(C.neon, 0.7) : "none",
                display: "flex",
                flexDirection: "column",
                gap: 20,
              }}
            >
              <Icon name={c.icon} size={38} color={C.neon} />
              <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, lineHeight: 1.15 }}>
                {c.title}
              </div>
              <Reveal delay={r(c.subAt)} y={8}>
                <div
                  style={{
                    fontFamily: F.regular,
                    fontSize: 24,
                    color: c.starred ? C.neon : C.gray,
                    lineHeight: 1.35,
                  }}
                >
                  {c.sub}
                </div>
              </Reveal>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** The bottleneck that is not tracking. */
export const ElevenPeopleFourGpus: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(861.55)} accent={C.qwen}>
        The real bottleneck
      </Kicker>

      <div style={{ height: 34 }} />

      <Contention
        demand={11}
        capacity={4}
        busy={2}
        demandLabel="ELEVEN PEOPLE"
        capacityLabel="FOUR GPUS"
        queueLabel="WAITING"
        idleLabel="IDLE OVERNIGHT"
        delay={r(865.53)}
        queueAt={r(866.85)}
        idleAt={r(873.43)}
        width={1400}
        height={430}
      />

      <div style={{ height: 20 }} />

      <Reveal delay={r(870.01)} y={14}>
        <div
          style={{
            padding: "16px 30px",
            borderRadius: "16px 16px 16px 4px",
            background: `${C.panel}cc`,
            border: `1px solid ${C.qwen}55`,
            fontFamily: F.regular,
            fontSize: 27,
            color: C.qwen,
          }}
        >
          arbitration happening in a group chat
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What a scheduler is actually buying, and the number it changes. */
export const TheNumberThatCompounds: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 22 }}>
        {[
          { t: "which experiments are queued", at: 877.71 },
          { t: "which machines are free", at: 879.09 },
          { t: "what should run next", at: 880.53 },
        ].map((c) => (
          <Reveal key={c.t} delay={r(c.at)} y={16}>
            <div
              style={{
                width: 420,
                padding: "26px 30px",
                borderRadius: 14,
                border: `1px solid ${C.neon}88`,
                background: `${C.neon}12`,
                fontFamily: F.regular,
                fontSize: 28,
                color: C.white,
              }}
            >
              {c.t}
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 54 }} />

      <Struck at={r(884.39)} color={C.gray} to={0.3}>
        <Reveal delay={r(883.35)} y={14}>
          <div
            style={{
              padding: "18px 40px",
              borderRadius: 999,
              border: `1px dashed ${C.gray}44`,
              fontFamily: F.regular,
              fontSize: 30,
              color: C.gray,
            }}
          >
            beautiful dashboards
          </div>
        </Reveal>
      </Struck>

      <div style={{ height: 62 }} />

      <Reveal delay={r(887.11)} y={20}>
        <div
          style={{
            padding: "30px 60px",
            borderRadius: 20,
            border: `1px solid ${C.neon}`,
            background: `${C.neon}14`,
            boxShadow: glow(C.neon, 0.8),
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 48,
              color: C.neon,
              textShadow: textGlow(C.neon, 0.9),
            }}
          >
            experiments run this month
          </div>
          <Reveal delay={r(890.73)} y={8}>
            <Mono size={22} color={C.gray} style={{ marginTop: 14, letterSpacing: 4 }}>
              THE ONLY NUMBER THAT COMPOUNDS
            </Mono>
          </Reveal>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const Approach: React.FC<{
  head: string;
  headAt: number;
  gain: string;
  gainAt: number;
  cost: string;
  costAt: number;
  accent: string;
  children: React.ReactNode;
}> = ({ head, headAt, gain, gainAt, cost, costAt, accent, children }) => (
  <Reveal delay={headAt} y={20}>
    <div
      style={{
        width: 660,
        padding: 36,
        borderRadius: 20,
        border: `1px solid ${accent}88`,
        background: `${accent}0D`,
        display: "flex",
        flexDirection: "column",
        gap: 24,
      }}
    >
      <div style={{ fontFamily: F.mono, fontSize: 21, letterSpacing: 3, color: accent }}>
        {head}
      </div>
      {children}
      <Reveal delay={gainAt} y={8}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="check" size={24} color={accent} strokeWidth={2} />
          <div style={{ fontFamily: F.regular, fontSize: 26, color: C.white }}>{gain}</div>
        </div>
      </Reveal>
      <Reveal delay={costAt} y={8}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="dollar" size={24} color={C.gray} />
          <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>{cost}</div>
        </div>
      </Reveal>
    </div>
  </Reveal>
);

/** The tradeoff, both sides shown as costing something. */
export const ComposedVersusCombined: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 40, alignItems: "flex-start" }}>
        <Approach
          head="COMPOSED"
          headAt={r(894.63)}
          gain="replaceable parts"
          gainAt={r(899.97)}
          cost="integration work you own forever"
          costAt={r(901.09)}
          accent={C.neon}
        >
          <div style={{ display: "flex", gap: 10 }}>
            {["MLflow", "DVC", "+ orchestration"].map((k, i) => (
              <Reveal key={k} delay={r([895.89, 896.91, 897.93][i])} y={10}>
                <div
                  style={{
                    padding: "14px 18px",
                    borderRadius: 10,
                    border: `1px solid ${C.neon}66`,
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: C.neon,
                  }}
                >
                  {k}
                </div>
              </Reveal>
            ))}
          </div>
        </Approach>

        <Approach
          head="COMBINED"
          headAt={r(903.49)}
          gain="one system that already agrees with itself"
          gainAt={r(904.77)}
          cost="your whole workflow inside somebody's boundaries"
          costAt={r(907.69)}
          accent={C.qwen}
        >
          <Reveal delay={r(904.31)} y={10}>
            <div
              style={{
                padding: "14px 22px",
                borderRadius: 10,
                border: `1px solid ${C.qwen}66`,
                fontFamily: F.mono,
                fontSize: 20,
                color: C.qwen,
                alignSelf: "flex-start",
              }}
            >
              one platform
            </div>
          </Reveal>
        </Approach>
      </div>

      <Reveal delay={r(911.15)} y={12} style={{ marginTop: 44 }}>
        <Mono size={26} color={C.white} style={{ letterSpacing: 3 }}>
          both defensible
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The one way of choosing that is not. */
export const NotAFeatureTable: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Struck at={r(914.05)} color={C.danger} to={0.28} thickness={5}>
        <Reveal delay={r(912.87)} y={20}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "300px repeat(3, 150px)",
              gap: 2,
              background: `${C.gray}22`,
              padding: 2,
              borderRadius: 12,
            }}
          >
            {Array.from({ length: 4 * 6 }, (_, i) => {
              const head = i < 4;
              return (
                <div
                  key={i}
                  style={{
                    padding: "16px 20px",
                    background: C.bg,
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: head ? C.gray : `${C.gray}77`,
                    textAlign: i % 4 === 0 ? "left" : "center",
                  }}
                >
                  {i % 4 === 0 ? "· · · · · · ·" : head ? "· · ·" : "✓"}
                </div>
              );
            })}
          </div>
        </Reveal>
      </Struck>

      <Reveal delay={r(914.81)} y={16} style={{ marginTop: 44 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 46,
            color: C.danger,
            textShadow: textGlow(C.danger, 0.7),
          }}
        >
          not a reason
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
