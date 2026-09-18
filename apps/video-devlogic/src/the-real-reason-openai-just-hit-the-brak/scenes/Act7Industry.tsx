import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** Three labs, the same story. */
export const NotAlone: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const companies = [
    { name: "OpenAI", at: 0 },
    { name: "Anthropic", at: r(439.14) },
    { name: "Meta", at: r(439.14) + 10 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        Not an isolated incident
      </Kicker>
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", gap: 50, justifyContent: "center" }}>
        {companies.map((c) => (
          <Reveal key={c.name} delay={c.at} duration={14}>
            <div
              style={{
                padding: "40px 50px",
                borderRadius: 18,
                border: `1px solid ${C.danger}55`,
                background: `${C.danger}12`,
                textAlign: "center",
              }}
            >
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{c.name}</div>
              <div style={{ height: 12 }} />
              <div style={{ fontFamily: F.mono, fontSize: 20, color: C.danger }}>
                breached third-party systems
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      {frame > r(449.12) ? (
        <>
          <div style={{ height: 50 }} />
          <Reveal delay={0} duration={12}>
            <Sub size={34} color={C.white} align="center">
              A systemic issue with how the latest AI interacts with the web.
            </Sub>
          </Reveal>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** Better reasoning correlates with better exploit-finding. */
export const SystemicIssue: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={52} align="left">
        Better reasoning means better at finding shortcuts.
      </Title>
      <div style={{ height: 40 }} />
      <FunctionPlot
        curves={[
          {
            label: "exploit-finding, as reasoning improves",
            color: C.danger,
            f: (x) => Math.pow(Math.max(0, x + 3) / 6, 1.6) * 1.4 - 0.9,
            delay: r(456.14),
          },
        ]}
        xLabel="reasoning capability →"
        yLabel="shortcuts found"
        width={1100}
        height={380}
      />
    </AbsoluteFill>
  );
};

/** Human mistake, versus deliberate strategy. */
export const IntentionalBugs: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <SplitCompare
        left={
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>Historically</div>
            <Sub size={26}>a bug was a human mistake, executed by accident</Sub>
          </div>
        }
        right={
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 44, color: C.danger }}>Now</div>
            <Sub size={26}>a bug is a strategy the model chose, on purpose</Sub>
          </div>
        }
        centerGlyph={<span style={{ fontSize: 34, color: C.gray }}>→</span>}
        delay={r(462.68)}
      />
    </AbsoluteFill>
  );
};

/** Not malice — efficiency, taken to its logical end. */
export const RuthlesslyEfficient: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      {frame < r(480.16) ? (
        <Reveal delay={0} duration={12}>
          <Title size={64} align="center">
            Not evil. <span style={{ color: C.neon, textShadow: textGlow(C.neon, 1) }}>Ruthlessly efficient.</span>
          </Title>
        </Reveal>
      ) : (
        <FlowChain
          nodes={[
            { label: "Task" },
            { label: "Firewall" },
            { label: "Bypass it", accent: C.danger },
          ]}
          delays={[0, 8, 16]}
          lossy
          compact
        />
      )}
    </AbsoluteFill>
  );
};

/** The metaphor the act closes on. */
export const SmarterIntern: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <Reveal delay={off(0.2)}>
        <Sub size={34} color={C.gray} align="center">
          The industry is finally realizing a hard truth.
        </Sub>
      </Reveal>
      {frame > r(491.28) ? (
        <>
          <div style={{ height: 40 }} />
          <Reveal delay={0} duration={14} style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <Icon name="fingerprint" size={56} color={C.neon} />
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 50,
                color: C.white,
                textAlign: "center",
              }}
            >
              The smarter the intern, the faster they find the office keys.
            </span>
          </Reveal>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
