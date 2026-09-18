import { AbsoluteFill } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Icon } from "../../shared/Icons";
import { LimitCurve } from "../../shared/LimitCurve";
import { LoadBalance } from "../../shared/LoadBalance";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { TopKGate } from "../../shared/TopKGate";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const N = 16;

const BUSY = Array.from({ length: N }, (_, i) =>
  i === 3 ? 2.6 : i === 9 ? 2.2 : i === 12 ? 0.22 : 0.8 + 0.12 * Math.sin(i * 1.9),
);
const SETTLED = Array.from({ length: N }, (_, i) => 1 + 0.06 * Math.sin(i * 2.7));
const BIAS = Array.from({ length: N }, (_, i) =>
  i === 3 ? -0.31 : i === 9 ? -0.24 : i === 12 ? 0.28 : 0,
);

/** The change is a subtraction: the penalty term leaves the loss, and a
 * separate knob appears that the loss never sees. */
export const LossFree: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(451.3)}>DeepSeek-V3</Kicker>

      <div style={{ height: 46 }} />

      <Reveal delay={t(451.9)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "26px 44px",
            borderRadius: 14,
            background: `${C.panel}66`,
            border: `1px solid ${C.neon}55`,
            fontFamily: F.mono,
            fontSize: 44,
            color: C.white,
          }}
        >
          <span>loss</span>
          <span style={{ color: C.gray }}>=</span>
          <span>prediction error</span>
          <span style={{ color: C.gray }}>+</span>
          <span
            style={{
              color: C.gray,
              opacity: 0.5,
              textDecoration: "line-through",
              textDecorationColor: C.danger,
              padding: "6px 14px",
            }}
          >
            α · imbalance
          </span>
        </div>
      </Reveal>

      <div style={{ height: 66 }} />

      <Reveal delay={t(458.3)} y={22}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 20,
            }}
          >
            a separate vector, one number per expert
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            {["0.00", "0.00", "−0.31", "0.00", "+0.28", "0.00", "0.00", "−0.24"].map(
              (b, i) => (
                <div
                  key={i}
                  style={{
                    width: 128,
                    padding: "18px 0",
                    borderRadius: 10,
                    textAlign: "center",
                    fontFamily: F.mono,
                    fontSize: 28,
                    color: b === "0.00" ? C.gray : C.neon,
                    background: `${C.panel}55`,
                    border: `1px solid ${b === "0.00" ? C.panel : `${C.neon}88`}`,
                    boxShadow: b === "0.00" ? "none" : glow(C.neon, 0.35),
                  }}
                >
                  {b}
                </div>
              ),
            )}
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The correction, on the bars it corrects. */
export const BiasDown: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(464.8)} size={48}>
        Too many tokens? The <Highlight delay={t(470.9)}>bias drops</Highlight>.
      </Title>

      <div style={{ height: 54 }} />

      <LoadBalance
        delay={t(465.2)}
        width={1320}
        height={400}
        loads={BUSY}
        to={SETTLED}
        shiftAt={t(473.2)}
        shiftDuration={64}
        bias={BIAS}
        biasAt={t(471.0)}
        evenLabel="even share"
        label="tokens this batch · bias underneath"
      />
    </AbsoluteFill>
  );
};

/** The other half of the same thermostat. */
export const BiasUp: SceneComponent = ({ start }) => {
  const t = rel(start);

  const cards = [
    {
      state: "overloaded",
      move: "bias −",
      result: "fewer tokens next step",
      tone: C.qwen,
      icon: "alert" as const,
      at: 477.1,
    },
    {
      state: "starved",
      move: "bias +",
      result: "more tokens next step",
      tone: C.neon,
      icon: "download" as const,
      at: 484.3,
    },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      {cards.map((c) => (
        <Reveal key={c.state} delay={t(c.at)} duration={14} y={22}>
          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                width: 420,
                padding: "26px 32px",
                borderRadius: 14,
                background: `${C.panel}66`,
                border: `1px solid ${c.tone}66`,
              }}
            >
              <Icon name={c.icon} size={38} color={c.tone} />
              <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>
                {c.state}
              </span>
            </div>
            <span style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>▸</span>
            <div
              style={{
                width: 230,
                padding: "26px 0",
                borderRadius: 14,
                textAlign: "center",
                fontFamily: F.mono,
                fontSize: 38,
                color: c.tone,
                border: `1px solid ${c.tone}aa`,
                background: `${c.tone}14`,
                boxShadow: glow(c.tone, 0.4),
              }}
            >
              {c.move}
            </div>
            <span style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>▸</span>
            <div
              style={{
                width: 480,
                fontFamily: F.regular,
                fontSize: 34,
                color: C.white,
              }}
            >
              {c.result}
            </div>
          </div>
        </Reveal>
      ))}

      <Reveal delay={t(488.0)} y={18}>
        <Sub delay={0} size={32} color={C.gray}>
          Nothing in the loss function changed. Only the queue did.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The distinction the whole fix rests on: the bias moves the door, never the
 * arithmetic behind it. */
export const SelectionOnly: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TopKGate
        delay={t(490.9)}
        width={1420}
        rowHeight={58}
        input="one token"
        k={2}
        label="score + bias decides who · the raw score decides how much"
        scoreAt={t(491.4)}
        biasAt={t(493.4)}
        pickAt={t(494.2)}
        weightAt={t(497.2)}
        note="the weights in the sum never saw the bias"
        noteAt={t(503.5)}
        candidates={[
          { label: "E1", score: 0.88, bias: -0.34 },
          { label: "E2", score: 0.62, bias: 0.09 },
          { label: "E3", score: 0.24, bias: 0.21 },
          { label: "E4", score: 0.57, bias: 0.16 },
          { label: "E5", score: 0.41, bias: 0.0 },
          { label: "E6", score: 0.13, bias: 0.26 },
          { label: "E7", score: 0.35, bias: -0.05 },
          { label: "E8", score: 0.29, bias: 0.04 },
        ]}
      />
    </AbsoluteFill>
  );
};

/** One more term, for a reason that has nothing to do with balance. */
export const ZLoss: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(510.0)}>Router z-loss</Kicker>

      <div style={{ height: 34 }} />

      <LimitCurve
        delay={t(510.6)}
        drawDuration={52}
        ceiling={0.62}
        ceilingLabel="the largest number fp16 can hold"
        xLabel="training steps"
        yLabel="softmax denominator"
        width={1180}
        height={470}
        paths={[
          { label: "raw router scores", color: C.danger, delay: 4 },
          { label: "with z-loss", color: C.neon, capped: true, delay: 162 },
        ]}
      />

      <div style={{ height: 34 }} />

      <Reveal delay={t(523.0)} y={16}>
        <Sub delay={0} size={34} color={C.gray}>
          Low precision is cheap right up until a number stops fitting.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The result, and the turn into the physical world. */
export const Balanced: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(528.62)} to={t(535.3)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <LoadBalance
            delay={t(528.9)}
            width={1300}
            height={340}
            loads={SETTLED}
            evenLabel="even share"
            label="tokens per expert · with the bias running"
          />
          <div style={{ height: 40 }} />
          <div style={{ display: "flex", gap: 54 }}>
            {["balanced by scheduling", "loss function untouched"].map((s, i) => (
              <Reveal key={s} delay={t(531.0 + i * 0.9)} duration={12} y={16}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <Icon name="check" size={34} color={C.neon} />
                  <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
                    {s}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={t(535.3)} to={t(541.0)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Icon name="server" size={78} color={C.qwen} />
          <div style={{ height: 30 }} />
          <Title delay={t(535.8)} size={52} accent={C.qwen}>
            None of this is one machine
          </Title>
          <div style={{ height: 26 }} />
          <Sub delay={t(537.4)} size={34} color={C.gray}>
            The experts are scattered across a building.
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const ActSevenCard: SceneComponent = () => (
  <ChapterCard
    index="07"
    showKicker={false}
    title="The interconnect"
    subtitle="the bill nobody puts on the slide"
  />
);
