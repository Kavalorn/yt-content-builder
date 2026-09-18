import React from "react";
import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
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

/** Who it is for, stated as a precondition rather than a feature. */
export const KubernetesFirst: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <ToolMark tool="kubeflow" delay={r(995.16)} size={82} role={null} />

      <div style={{ height: 54 }} />

      <div style={{ display: "flex", gap: 18 }}>
        <Chip delay={r(998.84)} accent={C.minimax} size={28} solid>
          Kubernetes first
        </Chip>
        <Chip delay={r(1000.18)} accent={C.neon} size={28}>
          powerful pipelines
        </Chip>
      </div>

      <div style={{ height: 56 }} />

      <Reveal delay={r(1003.2)} y={18}>
        <div
          style={{
            padding: "24px 46px",
            borderRadius: 16,
            border: `1px solid ${C.neon}88`,
            background: `${C.neon}0D`,
            fontFamily: F.regular,
            fontSize: 34,
            color: C.white,
          }}
        >
          for teams already managing their own infrastructure
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The good case: nothing new for the platform team to learn. */
export const IfKubernetesIsAlreadyYours: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(1006.26)} accent={C.minimax}>
        If Kubernetes runs everything
      </Kicker>

      <div style={{ height: 54 }} />

      {/* one cluster, and the ML workload joining it as another tenant */}
      <Reveal delay={r(1009.26)} y={20}>
        <div
          style={{
            width: 1240,
            padding: 34,
            borderRadius: 22,
            border: `1px solid ${C.minimax}88`,
            background: `${C.minimax}0D`,
          }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 4,
              color: C.minimax,
              marginBottom: 24,
            }}
          >
            ONE CLUSTER
          </div>

          <div style={{ display: "flex", gap: 16 }}>
            {["web", "jobs", "data", "ml workloads"].map((w, i) => {
              const ml = w === "ml workloads";
              return (
                <Reveal key={w} delay={r(ml ? 1010.14 : 1009.4 + i * 0.08)} y={12}>
                  <div
                    style={{
                      width: 280,
                      padding: "28px 0",
                      borderRadius: 12,
                      textAlign: "center",
                      border: `1px solid ${ml ? C.neon : C.gray}${ml ? "aa" : "33"}`,
                      background: ml ? `${C.neon}12` : `${C.panel}88`,
                      fontFamily: F.bold,
                      fontSize: 28,
                      color: ml ? C.neon : C.gray,
                    }}
                  >
                    {w}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </Reveal>

      <div style={{ height: 44 }} />

      <div style={{ display: "flex", gap: 16 }}>
        {[
          { t: "same scheduling", at: 1012.42 },
          { t: "same networking", at: 1013.42 },
          { t: "same operational habits", at: 1014.88 },
        ].map((c) => (
          <Chip key={c.t} delay={r(c.at)} accent={C.minimax} size={26}>
            {c.t}
          </Chip>
        ))}
      </div>

      <Reveal delay={r(1018.12)} y={12} style={{ marginTop: 40 }}>
        <Mono size={26} color={C.neon} style={{ letterSpacing: 3 }}>
          no second playbook
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The bad case, and who pays for it. */
export const IfItIsNot: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(1020.96)} accent={C.danger}>
        If it is not already yours
      </Kicker>

      <div style={{ height: 58 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <Reveal delay={r(1023.3)} y={20}>
          <div
            style={{
              width: 520,
              padding: 36,
              borderRadius: 18,
              border: `1px solid ${C.danger}88`,
              background: `${C.danger}10`,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <Icon name="server" size={36} color={C.danger} />
            <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>
              adopt Kubernetes
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.danger, letterSpacing: 2 }}>
              a platform, a team, a year
            </div>
          </div>
        </Reveal>

        <div style={{ fontFamily: F.bold, fontSize: 40, color: `${C.gray}66` }}>→</div>

        <Reveal delay={r(1026.7)} y={20}>
          <div
            style={{
              width: 380,
              padding: 36,
              borderRadius: 18,
              border: `1px solid ${C.gray}44`,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <Icon name="branch" size={36} color={C.gray} />
            <div style={{ fontFamily: F.bold, fontSize: 36, color: C.gray }}>pipelines</div>
          </div>
        </Reveal>
      </div>

      <Reveal delay={r(1029.14)} y={14} style={{ marginTop: 50 }}>
        <div
          style={{
            padding: "18px 36px",
            borderRadius: 999,
            border: `1px solid ${C.danger}88`,
            background: `${C.danger}12`,
            fontFamily: F.regular,
            fontSize: 30,
            color: C.danger,
          }}
        >
          the cost lands on people who never asked for it
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The question, and a one-word answer that gets a whole scene. */
export const IsDockerAnMlopsTool: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(1034.66)} y={18}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <ToolMark tool="docker" delay={r(1034.66)} size={54} role={null} />
          <div style={{ fontFamily: F.bold, fontSize: 54, color: C.gray }}>?</div>
        </div>
      </Reveal>

      <div style={{ height: 50 }} />

      <Reveal delay={r(1036.56)} y={22}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 150,
            lineHeight: 1,
            color: C.danger,
            textShadow: textGlow(C.danger, 0.9),
          }}
        >
          No
        </div>
      </Reveal>

      <div style={{ height: 60 }} />

      <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
        <Reveal delay={r(1042.74)} y={16}>
          <div
            style={{
              padding: "18px 36px",
              borderRadius: 14,
              border: `1px solid ${C.minimax}aa`,
              background: `${C.minimax}14`,
              fontFamily: F.bold,
              fontSize: 32,
              color: C.minimax,
            }}
          >
            infrastructure foundations
          </div>
        </Reveal>

        <Struck at={r(1045.42)} color={C.gray} to={0.3}>
          <Reveal delay={r(1044.78)} y={16}>
            <div
              style={{
                padding: "18px 36px",
                borderRadius: 14,
                border: `1px dashed ${C.gray}44`,
                fontFamily: F.regular,
                fontSize: 32,
                color: C.gray,
              }}
            >
              application-layer MLOps tools
            </div>
          </Reveal>
        </Struck>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The layer diagram, with the foundation drawn wider than what sits on it.
 * Violet rather than danger throughout: nothing here is broken, and the act
 * spends its whole length insisting on exactly that.
 */
export const HoldingItUp: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(1050.02)} y={18}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
          <div style={{ display: "flex", gap: 14 }}>
            {["tracking", "registry", "pipelines", "serving", "monitoring"].map((k, i) => (
              <Reveal key={k} delay={r(1050.34 + i * 0.08)} y={12}>
                <div
                  style={{
                    width: 230,
                    padding: "24px 0",
                    borderRadius: 12,
                    textAlign: "center",
                    border: `1px solid ${C.neon}66`,
                    background: `${C.neon}0D`,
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

          <Reveal delay={r(1051.54)} y={10}>
            <div
              style={{
                width: 1320,
                padding: "34px 0",
                borderRadius: 14,
                textAlign: "center",
                border: `1px solid ${C.minimax}`,
                background: `${C.minimax}14`,
                boxShadow: glow(C.minimax, 0.7),
                fontFamily: F.bold,
                fontSize: 36,
                color: C.minimax,
                letterSpacing: 2,
              }}
            >
              Docker · Kubernetes
              <div
                style={{
                  marginTop: 10,
                  fontFamily: F.mono,
                  fontSize: 21,
                  letterSpacing: 3,
                  color: C.gray,
                }}
              >
                ENVIRONMENT AND EXECUTION
              </div>
            </div>
          </Reveal>
        </div>
      </Reveal>

      <Reveal delay={r(1053.04)} y={12} style={{ marginTop: 40 }}>
        <Mono size={25} color={C.minimax} style={{ letterSpacing: 3 }}>
          nothing above works without them
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** And the three sentences they cannot say. */
export const PortableNotObservable: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, width: 1240 }}>
        {[
          { t: "what an experiment is", at: 1055.92 },
          { t: "which run produced the live model", at: 1058.06 },
          { t: "that predictions started drifting", at: 1061.1 },
        ].map((c) => (
          <Reveal key={c.t} delay={r(c.at)} y={14}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "22px 30px",
                borderRadius: 14,
                border: `1px solid ${C.gray}33`,
                background: `${C.panel}66`,
              }}
            >
              <Icon name="cross" size={26} color={C.gray} strokeWidth={2} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>{c.t}</div>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 62 }} />

      <div style={{ display: "flex", gap: 20 }}>
        <Chip delay={r(1063.44)} accent={C.minimax} size={30} solid>
          portable
        </Chip>
        <Reveal delay={r(1066.22)} y={12}>
          <div
            style={{
              padding: "14px 30px",
              borderRadius: 999,
              border: `1px dashed ${C.gray}44`,
              fontFamily: F.regular,
              fontSize: 30,
              color: `${C.gray}88`,
            }}
          >
            observable
          </div>
        </Reveal>
        <Reveal delay={r(1067.64)} y={12}>
          <div
            style={{
              padding: "14px 30px",
              borderRadius: 999,
              border: `1px dashed ${C.gray}44`,
              fontFamily: F.regular,
              fontSize: 30,
              color: `${C.gray}88`,
            }}
          >
            reproducible
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
