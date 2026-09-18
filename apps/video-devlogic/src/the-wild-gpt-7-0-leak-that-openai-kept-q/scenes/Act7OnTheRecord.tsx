import { AbsoluteFill } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Chip } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { FlowChain } from "../../shared/FlowChain";
import { LimitCurve } from "../../shared/LimitCurve";
import { Phase } from "../../shared/Scene";
import { StepLadder } from "../../shared/StepLadder";
import { Kicker, Sub } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * The act where the colour system pays off: everything from here has a name
 * and a date on it, so the three stamps are shown together once and the neon
 * one is the only one used for the rest of the act.
 */
export const OnTheRecord: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(446.6)} to={at(453.3)}>
        <Kicker delay={at(447.4)} accent={C.neon}>
          Said out loud, by the people spending the money
        </Kicker>
        <div style={{ height: 58 }} />
        <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
          <Chip delay={at(447.9)} accent={C.qwen} size={34}>
            unverified
          </Chip>
          <Chip delay={at(448.6)} accent={C.danger} size={34}>
            no evidence
          </Chip>
          <Chip delay={at(449.6)} accent={C.neon} size={34} solid>
            on the record
          </Chip>
        </div>
      </Phase>

      <Phase from={at(453.3)} to={at(461.05)}>
        <ClaimCard
          delay={at(453.7)}
          width={1360}
          size={66}
          headline="Working projects get stopped anyway"
          source="SAM ALTMAN · INTERVIEW · APRIL 2026"
          status="confirmed"
          statusAt={at(457.4)}
          lines={["asked why an internal effort would be halted"]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The trade, stated as a trade: one budget, and only one of these gets it. */
export const ComputeReallocated: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BranchFork
        delay={at(461.3)}
        width={1500}
        height={450}
        nodeWidth={480}
        active={1}
        activeAt={at(464.6)}
        trunk={{ label: "The compute budget", sub: "finite, and already full", accent: C.neon }}
        branches={[
          { label: "Robotics", sub: "paused, though it was working", accent: C.danger },
          {
            label: "Automated researchers",
            sub: "the next generation of them",
            accent: C.neon,
          },
        ]}
      />
      <div style={{ height: 54 }} />
      <Sub delay={at(469.4)} size={34} color={C.gray}>
        concentration, not breadth, is the stated strategy
      </Sub>
    </AbsoluteFill>
  );
};

/** The bar the same executive set for calling it discovery. */
export const QuantumGravityTest: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(476.9)} to={at(482.0)}>
        <ClaimCard
          delay={at(477.1)}
          width={1300}
          size={60}
          headline="A concrete test for the next model"
          source="AXEL SPRINGER AWARD · SEPTEMBER 2025"
          status="confirmed"
          statusAt={at(479.4)}
          lines={["in conversation with the physicist David Deutsch"]}
        />
      </Phase>

      <Phase from={at(482.0)} to={at(496.49)}>
        <Kicker delay={at(482.3)} accent={C.neon}>
          Where the bar was put
        </Kicker>
        <div style={{ height: 40 }} />
        <StepLadder
          width={1420}
          height={420}
          delay={at(482.7)}
          stagger={22}
          openTop
          accent={C.neon}
          steps={[
            { label: "Retrieve", sub: "what is already written down", accent: C.teal },
            { label: "Combine", sub: "existing results, correctly", accent: C.teal },
            { label: "Extend", sub: "one step past the literature", accent: C.neon },
            {
              label: "Quantum gravity, originally solved",
              sub: "the line he named",
              accent: C.qwen,
            },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The governance question, drawn rather than quoted: two curves and the point
 * where the top one leaves the reach of the person signing off on it.
 */
export const CanYouFollowIt: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(496.8)} accent={C.neon}>
        US Federal Reserve · July 2025
      </Kicker>
      <div style={{ height: 40 }} />
      <LimitCurve
        width={1320}
        height={470}
        delay={at(497.3)}
        drawDuration={60}
        ceiling={0.44}
        ceilingLabel="what the person deciding can still follow"
        ceilingColor={C.teal}
        xLabel="each generation →"
        yLabel="complexity of the advice"
        gapLabel="recommendations nobody in the room can audit"
        gapAt={at(504.4)}
        paths={[
          { label: "Human review", color: C.teal, capped: true, dashed: true },
          { label: "What the system proposes", color: C.neon, delay: at(499.6) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** What that changes about the category of the thing. */
export const Trajectory: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={at(509.9)} to={at(515.2)}>
        <FlowChain
          delay={at(510.2)}
          stagger={22}
          nodeWidth={480}
          accent={C.qwen}
          nodes={[
            { label: "A software utility", sub: "you ask, it answers", accent: C.teal },
            { label: "A decision engine", sub: "it proposes, you approve", accent: C.qwen },
          ]}
        />
      </Phase>

      <Phase from={at(515.2)} to={at(521.92)}>
        <div style={{ display: "flex", gap: 44, alignItems: "stretch" }}>
          <ClaimCard
            delay={at(515.6)}
            width={640}
            size={48}
            headline="The codename"
            source="THE LEAK"
            status="rumor"
            statusAt={at(517.0)}
            lines={["may be nothing at all"]}
          />
          <ClaimCard
            delay={at(517.4)}
            width={640}
            size={48}
            headline="The direction"
            source="SILICON · POWER · STATEMENTS"
            status="confirmed"
            statusAt={at(519.0)}
            lines={["is not in dispute"]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
