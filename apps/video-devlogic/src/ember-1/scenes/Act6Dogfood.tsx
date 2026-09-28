import { interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Chip, ChipRow } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { LineChart } from "../../shared/LineChart";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { TileField } from "../../shared/TileField";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { TimeRuler } from "../../shared/TimeRuler";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow } from "../../shared/theme";
import { Frame, Gap, note } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

/**
 * The dogfood test. Nothing here is a score, so nothing here looks like one:
 * a fortnight of ordinary working days, then three counters that all read
 * zero. The zeroes are the finding, which is why each one arrives on its own
 * sentence rather than as a row of statistics.
 */
export const Dogfood: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const zero = (label: string, sub: string, at: number) => {
    const enter = interpolate(frame, [at, at + 16], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    return (
      <Panel delay={at} width={420} padding={28}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            opacity: enter,
          }}
        >
          <Icon name="check" size={26} color={C.neon} />
          <span style={{ ...note, letterSpacing: 3, color: C.neon }}>
            {label}
          </span>
        </div>
        <Gap h={12} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 88,
            lineHeight: 1,
            color: C.white,
            opacity: enter,
            translate: `0 ${(1 - enter) * 14}px`,
          }}
        >
          0
        </div>
        <Gap h={10} />
        <div style={{ ...note, fontSize: 20 }}>{sub}</div>
      </Panel>
    );
  };

  return (
    <Frame>
      <Kicker delay={t(417.32)} accent={C.neon}>
        The evidence that is not a number
      </Kicker>
      <Gap h={12} />
      <Reveal delay={t(422.74)} y={14}>
        <Title size={60} align="left">
          Before a single customer <Highlight delay={t(424.4)}>touched it</Highlight>
        </Title>
      </Reveal>
      <Gap h={14} />
      <Reveal delay={t(427.98)} y={12}>
        <Sub size={32} align="left">
          Real coding work, day after day, inside their own traffic.
        </Sub>
      </Reveal>
      <Gap h={44} />

      <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}>
        {Array.from({ length: 14 }).map((_, i) => {
          const at = t(428.2) + i * 4;
          const enter = interpolate(frame, [at, at + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div
                style={{
                  width: 96,
                  height: 74 * enter,
                  borderRadius: 6,
                  background:
                    i % 5 === 4
                      ? `linear-gradient(180deg, ${C.neon}cc, ${C.teal}55)`
                      : `linear-gradient(180deg, ${C.teal}cc, ${C.teal}33)`,
                  border: `1px solid ${C.teal}66`,
                }}
              />
              <span style={{ ...note, fontSize: 18 }}>
                {i === 0 ? "day 1" : i === 13 ? "day 14" : ""}
              </span>
            </div>
          );
        })}
      </div>

      <Gap h={40} />
      <div style={{ display: "flex", gap: 30, justifyContent: "center" }}>
        {zero("COMPLAINTS FILED", "nobody reported anything", t(431.58))}
        {zero("ROLLBACKS ASKED FOR", "nobody wanted the old model", t(432.92))}
        {zero("NOTICES RAISED", "nobody even asked what changed", t(434.38))}
      </div>
    </Frame>
  );
};

/**
 * Fewer tokens, invisibly. The chart is deliberately dull: one flat line for
 * the work that kept shipping and one falling line for what it cost to ship,
 * because the claim is that nobody could tell the difference.
 */
export const Invisible: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(436.48)}>The entire claim of the release</Kicker>
      <Gap h={40} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <LineChart
          width={1440}
          height={520}
          delay={t(438.4)}
          drawDuration={44}
          max={115}
          min={40}
          suffix="%"
          xLabels={["week 1", "week 2", "week 3", "week 4", "week 5", "week 6"]}
          series={[
            {
              label: "work shipped",
              color: C.teal,
              values: [100, 100, 101, 100, 100, 100],
            },
            {
              label: "tokens burned",
              color: C.neon,
              values: [100, 94, 87, 79, 71, 64],
            },
          ]}
        />
      </div>
      <Gap h={40} />
      <div
        style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 40 }}
      >
        <ChipRow
          items={["same answers", "less thinking"]}
          delay={t(442.6)}
          stagger={16}
          accent={C.neon}
          size={28}
        />
        <Reveal delay={t(443.8)} y={10}>
          <Mono size={23}>no flag set · no habit changed</Mono>
        </Reveal>
      </div>
    </Frame>
  );
};

/**
 * A release, a preview, and a decision that has not been made. The clock is
 * two weeks long and the fork at the end of it is still open — neither branch
 * is taken, which is the only honest way to draw "the community decides".
 */
export const Release: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const decision = interpolate(frame, [t(455.4), t(456.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <Kicker delay={t(446.02)} accent={C.neon}>
        Out now
      </Kicker>
      <Gap h={22} />
      <div style={{ display: "flex", gap: 26, justifyContent: "center" }}>
        <Chip delay={t(446.6)} accent={C.neon} size={27}>
          serving option · alongside base K3
        </Chip>
        <Chip delay={t(449.4)} accent={C.qwen} size={27}>
          research preview on Serverless
        </Chip>
      </div>
      <Gap h={40} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <TimeRuler
          seconds={14}
          width={1460}
          height={110}
          delay={t(452.0)}
          playhead={12}
          windows={[
            {
              from: 0,
              to: 14,
              label: "two weeks of access",
              delay: t(452.4),
            },
          ]}
        />
      </div>
      <Gap h={30} />
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          opacity: decision,
        }}
      >
        <BranchFork
          width={1240}
          height={280}
          delay={t(455.4)}
          active={null}
          trunk={{
            label: "the preview ends",
            sub: "and the community decides",
          }}
          branches={[
            { label: "it becomes permanent", accent: C.neon },
            { label: "it goes away", accent: C.gray },
          ]}
        />
      </div>
    </Frame>
  );
};

/**
 * The same trick, handed to everyone else. A short chain, because the sentence
 * is short: your work goes in, and something trained on it comes out — which
 * is only possible because the method is being opened too.
 */
export const BuildYourOwn: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(458.84)}>And training support is opening</Kicker>
      <Gap h={56} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <FlowChain
          nodes={[
            { label: "The work you do", sub: "your own data, your own tasks" },
            { label: "Training support", sub: "opening now" },
            { label: "Your own Ember", sub: "token-efficient, on your traffic" },
          ]}
          delay={t(459.6)}
          stagger={28}
          accent={C.neon}
          nodeWidth={400}
        />
      </div>
      <Gap h={54} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <Reveal delay={t(463.4)} y={12}>
          <Mono size={25}>
            the version of this that gets built on your traces, not theirs
          </Mono>
        </Reveal>
      </div>
    </Frame>
  );
};

/**
 * The industry's mistake, as a meter: everything billed as depth, and only a
 * sliver of it that was. The label is struck out and corrected on the sentence
 * that corrects it — the one moment in the film where type is the argument.
 */
export const RealStory: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const fill = interpolate(frame, [t(469.2), t(474.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const split = interpolate(frame, [t(475.54), t(476.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const trackW = 1480;

  return (
    <Frame>
      <Kicker delay={t(466.42)}>And that points at the real story</Kicker>
      <Gap h={26} />
      <Reveal delay={t(468.68)} y={14}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 58,
            color: C.white,
            textAlign: "center",
          }}
        >
          The reasoning era paid by the token
        </div>
      </Reveal>
      <Gap h={48} />

      <div style={{ width: trackW, margin: "0 auto" }}>
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "baseline",
            gap: 26,
            marginBottom: 18,
            height: 76,
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 68,
              letterSpacing: 4,
              color: C.qwen,
              textDecoration: "line-through",
              textDecorationColor: C.danger,
              textDecorationThickness: 6,
              opacity: 1 - split,
              position: "absolute",
            }}
          >
            DEPTH
          </span>
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 68,
              letterSpacing: 4,
              color: C.neon,
              opacity: split,
              position: "absolute",
            }}
          >
            LENGTH
          </span>
        </div>
        <div
          style={{
            position: "relative",
            width: trackW,
            height: 108,
            borderRadius: 10,
            background: "#232B33",
            overflow: "hidden",
            border: `1px solid ${C.panel}`,
          }}
        >
          <div
            style={{
              width: `${fill * 100}%`,
              height: "100%",
              background: `linear-gradient(90deg, ${C.qwen}55, ${C.qwen})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `${C.bg}${split > 0.02 ? "CC" : "00"}`,
              opacity: split,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: `${fill * 0.55 * 100}%`,
              background: `linear-gradient(90deg, ${C.neon}, ${C.neon}AA)`,
              boxShadow: glow(C.neon, 0.8),
              opacity: split,
            }}
          />
        </div>
        <Gap h={20} />
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span
            style={{
              ...note,
              color: C.neon,
              opacity: split,
            }}
          >
            the part that was actually depth
          </span>
          <span style={{ ...note, color: C.qwen, opacity: split }}>
            the part that was only long
          </span>
        </div>
      </div>

      <Gap h={52} />
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          opacity: interpolate(frame, [t(476.4), t(477.4)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "18px 36px",
            borderRadius: 999,
            border: `2px solid ${C.neon}`,
            background: `${C.neon}14`,
            boxShadow: glow(C.neon, 0.7),
          }}
        >
          <Icon name="sparkle" size={30} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>
            Ember-1 bets most of it was never depth
          </span>
        </div>
      </div>
    </Frame>
  );
};

/**
 * The callback: the field from the first shot, half of it gone. Same seed, so
 * the cells that survive are literally a subset of the cells that were lit in
 * act one — and the wave that closes the film runs down to nothing.
 */
export const HalfTheThinking: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const quiet = interpolate(frame, [t(485.76), t(487.4)], [1, 0.12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <Kicker delay={t(478.76)} accent={C.neon}>
        Half the thinking
      </Kicker>
      <Gap h={30} />
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <div style={{ width: 520 }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 54,
              color: C.white,
              lineHeight: 1.2,
            }}
          >
            what it kept,
            <br />
            and what it stopped
          </div>
          <Gap h={26} />
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 4,
                  background: C.teal,
                }}
              />
              <span style={note}>thinking that earned its place</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 4,
                  background: "#20262D",
                  border: `1px solid ${C.panel}`,
                }}
              />
              <span style={note}>thinking that was only length</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 4,
                  background: C.neon,
                  boxShadow: glow(C.neon, 0.7),
                }}
              />
              <span style={{ ...note, color: C.neon }}>the answer: unchanged</span>
            </div>
          </div>
          <Gap h={36} />
          <Waveform
            bars={44}
            width={480}
            height={92}
            color={C.neon}
            amplitude={quiet}
            speed={0.7}
            robotic
            seed="ember-close"
          />
        </div>

        <div style={{ flex: 1 }}>
          <TileField
            cols={34}
            rows={14}
            ratio={0.5}
            from={t(479.6)}
            to={t(483.4)}
            failColor={C.teal}
            passColor="#20262D"
            gap={5}
            seed={11}
          />
        </div>
      </div>
      <Gap h={44} />
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          opacity: interpolate(frame, [t(485.76), t(486.6)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <Sub size={34}>
          A bill that was never about how smart the model was.
        </Sub>
      </div>
    </Frame>
  );
};