import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { DriftNeedle } from "../../shared/DriftNeedle";
import { Ledger } from "../../shared/Ledger";
import { ModelBadge } from "../../shared/ModelBadge";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** Safety used to be bolted on afterward. Now it is wired into the model itself. */
export const FoundationalShift: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)}>A foundational shift</Kicker>
      <div style={{ height: 46 }} />
      <SplitCompare
        left={
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 46, color: C.gray }}>Bolted on</div>
            <Sub size={24}>a filter on the output, after the fact</Sub>
          </div>
        }
        right={
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 46, color: C.neon }}>Built in</div>
            <Sub size={24}>part of the model's own heartbeat</Sub>
          </div>
        }
        centerGlyph={<span style={{ fontSize: 36, color: C.gray }}>→</span>}
        delay={r(307.3)}
      />
    </AbsoluteFill>
  );
};

/** A second trigger, dated. */
export const AugustSeventh: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)}>The second trigger</Kicker>
      <div style={{ height: 46 }} />
      <CalendarStrip
        from={{ year: 2026, month: 6 }}
        months={5}
        marks={[{ at: 2.23, label: "Aug 7", sub: "Astra", color: C.qwen, strong: true }]}
        delay={off(0.4)}
        width={1300}
      />
      {frame > r(318.38) ? (
        <>
          <div style={{ height: 60 }} />
          <Reveal delay={0} duration={12}>
            <ModelBadge name="Astra" sub="OpenAI's next frontier model" accent={C.qwen} orbSize={150} />
          </Reveal>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** A threshold, crossed. */
export const TooGood: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.2)} size={54} align="left">
        Too good at finding ways into systems it shouldn't reach.
      </Title>
      <div style={{ height: 90 }} />
      <DriftNeedle
        label="cyber capability threshold"
        offset={0.7}
        delay={off(0.4)}
        moveAt={r(323.54)}
        moveDuration={30}
        width={1100}
      />
    </AbsoluteFill>
  );
};

/** What Astra's development is frozen until it can prove. */
export const Frozen: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={off(0.2)} accent={C.danger}>
        A significant portion of Astra, frozen
      </Kicker>
      <div style={{ height: 44 }} />
      <Ledger
        items={[
          { label: "Fully isolated testing", sub: "no network access", at: r(345.36) },
          { label: "Continuous automated monitoring", at: r(345.36) + 30 },
        ]}
        gate="will not resume until both are met"
        gateAt={r(345.36) + 60}
        width={1400}
      />
    </AbsoluteFill>
  );
};

/** Willing to stop alone, even if rivals keep going. */
export const Unilateral: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <BranchFork
        trunk={{ label: "Unpredictable behavior detected", accent: C.white }}
        branches={[
          { label: "Keep pushing forward", sub: "what rivals might do", accent: C.gray },
          { label: "Stop, unilaterally", sub: "OpenAI's new policy", accent: C.neon },
        ]}
        active={frame > r(354.4) ? 1 : null}
        activeAt={r(354.4)}
        delay={off(0.4)}
        height={360}
      />
    </AbsoluteFill>
  );
};
