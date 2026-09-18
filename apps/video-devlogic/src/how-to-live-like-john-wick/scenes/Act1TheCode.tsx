import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BulletList } from "../../shared/BulletList";
import { Chip } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Title, Sub } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * Scene 1: Never raises his voice (0–12.84s)
 * "John Wick never raises his voice. He irons his own suits, keeps a coin
 * for every favor he owes, and trains with a gun the way other people brush
 * their teeth, daily, without thinking about it."
 * Words used for timing: "voice." 2.26 · "irons" 3.3 · "keeps" 5.0 ·
 * "trains" 7.52 (scene starts at 0, so these are already scene-local).
 */
export const NeverRaisesVoice: SceneComponent = () => {
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Kicker delay={off(0.1)}>The code</Kicker>
      <Title delay={off(1.7)} size={72} style={{ marginTop: 20, marginBottom: 70 }}>
        Never raises his voice.
      </Title>
      <BulletList
        items={[
          { text: "Irons his own suits", icon: <Icon name="check" size={20} color={C.neon} /> },
          {
            text: "A coin for every favor he owes",
            icon: <Icon name="fingerprint" size={20} color={C.neon} />,
          },
          {
            text: "Trains with a gun, daily, without thinking",
            icon: <Icon name="target" size={20} color={C.neon} />,
          },
        ]}
        delays={[off(3.3), off(5.0), off(7.52)]}
        size={30}
      />
    </AbsoluteFill>
  );
};

/**
 * Scene 2: Discipline is boring (12.84–19.4s)
 * "That is the real lesson inside all the gunfights, discipline is boring,
 * and boring is what keeps you alive."
 * Scene starts at 12.84. Word offsets from scene start: "discipline" 3.06 ·
 * "boring," 3.72 · "boring" (2nd) 4.58 · "alive." 5.82.
 */
export const DisciplineIsBoring: SceneComponent = () => {
  const frame = useCurrentFrame();

  const dangerFade = interpolate(frame, [off(4.58), off(5.82)], [1, 0.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Kicker delay={off(0)} accent={C.qwen}>
        Rule two
      </Kicker>
      <Title delay={off(3.06)} style={{ marginTop: 20, marginBottom: 90 }}>
        Discipline is boring.
      </Title>

      <div style={{ display: "flex", gap: 90, justifyContent: "center", marginBottom: 50 }}>
        <div style={{ textAlign: "center" }}>
          <Waveform
            bars={16}
            width={280}
            height={100}
            color={C.neon}
            seed="steady"
            robotic
            amplitude={0.55}
          />
          <div style={{ height: 20 }} />
          <Chip delay={off(3.06)} accent={C.neon}>
            STEADY
          </Chip>
        </div>
        <div style={{ textAlign: "center", opacity: dangerFade }}>
          <Waveform
            bars={16}
            width={280}
            height={100}
            color={C.danger}
            seed="chaos"
            amplitude={1.3}
            speed={2.4}
          />
          <div style={{ height: 20 }} />
          <Chip delay={off(3.06)} accent={C.danger}>
            AVOIDED
          </Chip>
        </div>
      </div>

      <Sub delay={off(5.82)} color={C.gray} size={30}>
        That's what keeps you alive.
      </Sub>
    </AbsoluteFill>
  );
};

/**
 * Scene 3: Eat, sleep, loyalty (19.4–30.98s)
 * "He eats before the fight, not after. He sleeps when he can, not when he
 * wants. He treats his dog better than most people treat their friends,
 * because loyalty that costs nothing is not loyalty at all."
 * Scene starts at 19.4. Word offsets: "eats" 0.2 · "sleeps" 2.34 ·
 * "treats" 5.08.
 */
export const EatSleepLoyalty: SceneComponent = () => {
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <div style={{ display: "flex", gap: 40, justifyContent: "center" }}>
        <FeatureCard
          icon={<Icon name="bolt" size={40} color={C.neon} />}
          title="Eat first"
          sub="Before the fight, not after."
          delay={off(0.2)}
          width={380}
        />
        <FeatureCard
          icon={<Icon name="clock" size={40} color={C.neon} />}
          title="Sleep when you can"
          sub="Not when you want to."
          delay={off(2.34)}
          width={380}
        />
        <FeatureCard
          icon={<Icon name="users" size={40} color={C.neon} />}
          title="Loyalty isn't free"
          sub="Free loyalty isn't loyalty."
          delay={off(5.08)}
          width={380}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Scene 4: Subscribe (30.98–37.16s)
 * "If you want more of that, subscribe, the next video breaks down how he
 * trains for a knife fight in under a minute."
 * Scene starts at 30.98. Word offsets: "subscribe," 1.06 · "next" 2.24 ·
 * "knife" 4.38 · "minute." 5.46.
 */
export const SubscribeCTA: SceneComponent = () => {
  const frame = useCurrentFrame();

  const pulse = 1 + Math.sin(frame / 6) * 0.03;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: 100,
        gap: 50,
      }}
    >
      <Title
        delay={off(1.06)}
        size={90}
        accent={C.neon}
        style={{ transform: `scale(${pulse})` }}
      >
        SUBSCRIBE
      </Title>

      <Panel delay={off(2.24)} accent={C.neon} width={760} style={{ alignItems: "center" }}>
        <Kicker delay={0}>Next video</Kicker>
        <Sub delay={0} size={30} style={{ margin: "16px 0 24px" }}>
          How he trains for a knife fight.
        </Sub>
        <div style={{ display: "flex", gap: 16 }}>
          <Chip delay={off(4.38)} accent={C.neon}>
            KNIFE FIGHT
          </Chip>
          <Chip delay={off(5.46)} accent={C.qwen}>
            UNDER 1 MIN
          </Chip>
        </div>
      </Panel>
    </AbsoluteFill>
  );
};

/**
 * Scene 5: Calm, not angry (37.16–47.54s)
 * "Wick never fights angry, anger burns fuel you need for the fourth guy in
 * the hallway. He fights calm, precise, economical, one bullet, one
 * problem, nothing wasted."
 * Scene starts at 37.16. Word offsets: "angry," 1.02 · "hallway." 4.28 ·
 * "calm," 5.68 · "precise," 6.1 · "economical," 6.7 · "one" (bullet) 7.52 ·
 * "nothing" 9.2.
 */
export const CalmNotAngry: SceneComponent = () => {
  const frame = useCurrentFrame();

  const angryOpacity = interpolate(frame, [off(1.02), off(4.28)], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <div
        style={{
          opacity: angryOpacity,
          display: "flex",
          alignItems: "center",
          gap: 16,
          justifyContent: "center",
          marginBottom: 50,
        }}
      >
        <Icon name="cross" size={30} color={C.danger} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 34,
            color: C.danger,
            letterSpacing: 2,
          }}
        >
          ANGRY BURNS FUEL
        </div>
      </div>

      <div style={{ display: "flex", gap: 20, justifyContent: "center", marginBottom: 60 }}>
        <Chip delay={off(5.68)} accent={C.neon} size={28}>
          CALM
        </Chip>
        <Chip delay={off(6.1)} accent={C.neon} size={28}>
          PRECISE
        </Chip>
        <Chip delay={off(6.7)} accent={C.neon} size={28}>
          ECONOMICAL
        </Chip>
      </div>

      <Reveal delay={off(7.52)} style={{ textAlign: "center" }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 60,
            color: C.white,
            textShadow: `0 0 30px ${C.neon}55`,
          }}
        >
          1 BULLET <span style={{ color: C.neon }}>=</span> 1 PROBLEM
        </div>
      </Reveal>

      <Sub delay={off(9.2)} size={28} style={{ marginTop: 24 }}>
        Nothing wasted.
      </Sub>
    </AbsoluteFill>
  );
};

/**
 * Scene 6: The code (47.54–60.68s)
 * "His wardrobe is three suits, not thirty, because decisions are a tax and
 * he refuses to pay it on clothes. His world runs on a code, marker owed,
 * marker paid, no exceptions, not even for the man who saved his life."
 * Scene starts at 47.54. Word offsets: "wardrobe" 0.2 · "three" 0.88 ·
 * "decisions" 2.84 · sentence 11 starts ("His world...") 6.24 · "code," 7.36
 * · "marker" (owed) 8.04 · "marker" (paid) 8.92 · "exceptions," 10.16.
 */
export const TheCode: SceneComponent = () => {
  const frame = useCurrentFrame();

  const beatB = interpolate(frame, [off(6.24), off(7.36)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const beatA = 1 - beatB;

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <div style={{ position: "absolute", inset: 100, opacity: beatA }}>
        <AbsoluteFill style={{ justifyContent: "center" }}>
          <Title delay={off(0.2)} size={62} style={{ marginBottom: 60 }}>
            Fewer things, better trained.
          </Title>
          <BarCompare
            items={[
              { label: "WICK", value: 3, display: "3 SUITS", accent: C.neon },
              { label: "MOST PEOPLE", value: 30, display: "30 SUITS", accent: C.qwen },
            ]}
            max={30}
            delay={off(0.88)}
            width={860}
          />
          <Sub delay={off(2.84)} size={28} style={{ marginTop: 40 }}>
            Decisions are a tax.
          </Sub>
        </AbsoluteFill>
      </div>

      <div style={{ position: "absolute", inset: 100, opacity: beatB }}>
        <AbsoluteFill style={{ justifyContent: "center" }}>
          <Kicker delay={0} accent={C.neon}>
            The code
          </Kicker>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 40,
              marginTop: 50,
              marginBottom: 50,
            }}
          >
            <Panel accent={C.qwen} delay={0} width={340} style={{ alignItems: "center" }}>
              <Icon name="dollar" size={36} color={C.qwen} />
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, marginTop: 14 }}>
                MARKER OWED
              </div>
            </Panel>
            <div style={{ fontSize: 44, color: C.neon }}>→</div>
            <Panel accent={C.neon} delay={0} width={340} style={{ alignItems: "center" }}>
              <Icon name="check" size={36} color={C.neon} />
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, marginTop: 14 }}>
                MARKER PAID
              </div>
            </Panel>
          </div>
          <Chip delay={0} accent={C.neon}>
            NO EXCEPTIONS
          </Chip>
        </AbsoluteFill>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Scene 7: Verdict (60.68–66.61s)
 * "Fewer things, better trained, always paid for. Live like that, and you
 * will not need the Continental to survive your week."
 * Scene starts at 60.68. Word offsets: "Fewer" 0 · "better" 0.76 ·
 * "always" 1.5 · "Continental" 4.44 · "week." 5.72.
 */
export const Verdict: SceneComponent = () => {
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <div style={{ display: "flex", gap: 20, justifyContent: "center", marginBottom: 70 }}>
        <Chip delay={off(0)} accent={C.neon}>
          FEWER THINGS
        </Chip>
        <Chip delay={off(0.76)} accent={C.neon}>
          BETTER TRAINED
        </Chip>
        <Chip delay={off(1.5)} accent={C.neon}>
          ALWAYS PAID FOR
        </Chip>
      </div>

      <Title delay={off(4.44)} size={58}>
        You won't need the Continental.
      </Title>
      <Sub delay={off(5.2)} size={28} style={{ marginTop: 20 }}>
        Live like that, to survive your week.
      </Sub>
    </AbsoluteFill>
  );
};
