import { AbsoluteFill } from "remotion";
import { ClaimCard } from "../../shared/ClaimCard";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard, CountUp } from "../../shared/Stat";
import { StepLadder } from "../../shared/StepLadder";
import { Kicker, Sub } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * Cold open. The film opens on the redacted card itself — no title, no channel
 * name, nothing to read past. The black bar is the hook and it lifts exactly
 * on the word "Bel", thirteen seconds in.
 */
export const LeakOpen: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimCard
        delay={at(0.3)}
        width={1400}
        size={96}
        headline="Codename: Bel"
        source="OPENAI · INTERNAL PROJECT · UNATTRIBUTED"
        redacted
        revealAt={at(8.6)}
        status="rumor"
        statusAt={at(2.6)}
        lines={[
          "training run — reported complete",
          "no public announcement",
          "nothing confirmed by OpenAI",
        ]}
      />
    </AbsoluteFill>
  );
};

/** The number that makes the leak worth eleven minutes. Amber: still a rumour. */
export const TenTrillion: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(14.0)} accent={C.qwen}>
        The figure in the leak
      </Kicker>
      <div style={{ height: 40 }} />
      <StatCard
        delay={at(14.4)}
        size={210}
        accent={C.qwen}
        value={
          <span>
            <CountUp to={10} delay={at(14.6)} duration={26} />
            <span style={{ fontSize: 150 }}>T+</span>
          </span>
        }
        label="parameters — reported, not verified"
      />
    </AbsoluteFill>
  );
};

/** Where the leak places Bel: not a product, a floor under the next products. */
export const PostGpt6: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <StepLadder
        width={1380}
        height={430}
        delay={at(20.6)}
        stagger={9}
        openTop
        steps={[
          { label: "GPT-5", sub: "shipped", accent: C.teal },
          { label: "GPT-6", sub: "the current wait", accent: C.neon },
          { label: "Bel", sub: "the backbone under whatever comes after", accent: C.qwen },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The contract with the viewer: three questions, three acts' worth of answers. */
export const ThreeQuestions: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 34 }}>
        <FeatureCard
          delay={at(25.0)}
          width={430}
          height={430}
          accent={C.qwen}
          icon={<Icon name="fingerprint" size={54} color={C.qwen} />}
          title="The claim"
          value="what it says"
          sub="a codename, a parameter count, a finished run"
        />
        <FeatureCard
          delay={at(26.8)}
          width={430}
          height={430}
          accent={C.danger}
          icon={<Icon name="cross" size={54} color={C.danger} />}
          title="The hype"
          value="what breaks"
          sub="the part that falls apart the moment you check it"
        />
        <FeatureCard
          delay={at(28.6)}
          width={430}
          height={430}
          accent={C.neon}
          icon={<Icon name="server" size={54} color={C.neon} />}
          title="The roadmap"
          value="what is real"
          sub="silicon, power and concrete already under contract"
        />
      </div>
      <div style={{ height: 44 }} />
      <Reveal delay={at(30.2)} y={16}>
        <Sub size={27} color={C.gray}>
          <span style={{ fontFamily: F.mono }}>amber = unverified · red = checked and failed · neon = on the record</span>
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};
