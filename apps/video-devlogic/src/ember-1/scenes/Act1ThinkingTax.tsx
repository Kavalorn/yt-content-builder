import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip, ChipRow } from "../../shared/Chip";
import { CostSheet } from "../../shared/CostSheet";
import { Ledger } from "../../shared/Ledger";
import { ModelBadge } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { CountUp } from "../../shared/Stat";
import { Terminal } from "../../shared/Terminal";
import { TileField } from "../../shared/TileField";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import {
  C,
  EASE,
  F,
  glow,
  mixHex,
  textGlow,
} from "../../shared/theme";
import { Frame, Gap, note } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

/**
 * The hook. Everything the film argues is already in the first picture: a
 * field of marks where the bright few are the answer and the dark mass is the
 * thinking, so the number that lands over it is read as a proportion of the
 * screen before a word of it is explained.
 */
export const ThinkingTax: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  // "And that is the single request." — the whole field is bracketed as one
  // call to the model, which is what makes the price per call legible.
  const one = interpolate(frame, [t(19.72), t(20.7)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <div style={{ display: "flex", alignItems: "center", gap: 74 }}>
        <div style={{ width: 700 }}>
          <Kicker delay={t(0.7)} accent={C.neon}>
            The bill nobody asked for
          </Kicker>
          <Gap h={10} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 196,
              lineHeight: 1,
              color: C.white,
              textShadow: textGlow(C.neon, 1.2),
            }}
          >
            <CountUp to={92} delay={t(0.7)} duration={24} suffix="%" />
          </div>
          <Reveal delay={t(2.6)} y={16}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 52,
                color: C.teal,
                marginTop: 4,
              }}
            >
              spent thinking
            </div>
          </Reveal>
          <Gap h={26} />
          <Reveal delay={t(10.4)} y={14}>
            <ChipRow
              items={["never shown", "never asked for"]}
              delay={t(10.4)}
              stagger={16}
              accent={C.neon}
              size={24}
              justify="flex-start"
            />
            <Gap h={16} />
            <div style={{ ...note, color: C.gray }}>
              and billed at the output rate
            </div>
          </Reveal>
        </div>

        <div style={{ flex: 1 }}>
          <TileField
            cols={40}
            rows={17}
            ratio={0.92}
            from={t(3.18)}
            to={t(9.9)}
            failColor={C.teal}
            passColor={C.neon}
            gap={4}
            seed={11}
          />
          <Reveal delay={t(3.5)} y={10}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                marginTop: 16,
                justifyContent: "flex-end",
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 3,
                  background: C.teal,
                }}
              />
              <span style={note}>everything it writes</span>
              <span style={{ width: 18 }} />
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 3,
                  background: C.neon,
                  boxShadow: glow(C.neon, 0.6),
                }}
              />
              <span style={{ ...note, color: C.neon }}>the answer</span>
            </div>
          </Reveal>
        </div>
      </div>

      {/* the single request */}
      <div
        style={{
          position: "absolute",
          inset: "118px 74px",
          border: `2px dashed ${C.neon}`,
          borderRadius: 24,
          opacity: one * 0.55,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 74,
          left: "50%",
          padding: "10px 26px",
          borderRadius: 999,
          border: `1.5px solid ${C.neon}66`,
          background: `${C.bg}E6`,
          opacity: one,
          translate: "-50% 0",
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          color: C.neon,
          textTransform: "uppercase",
        }}
      >
        one request
      </div>
    </Frame>
  );
};

/**
 * The loop. The quadratic is drawn where it belongs — in the bar lengths —
 * rather than stated, and the return arc over them is the mechanism that
 * produces it: nothing new is added between turns, the old context is sent
 * again.
 */
export const SquareOfTurns: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const arc = interpolate(frame, [t(23.72), t(26.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <Kicker delay={t(21.86)}>Now put it in a loop</Kicker>
      <Gap h={12} />
      <Reveal delay={t(21.86)} y={14}>
        <div style={{ fontFamily: F.bold, fontSize: 58, color: C.white }}>
          Same request, six times
        </div>
      </Reveal>
      <Gap h={18} />

      <div style={{ position: "relative" }}>
        <svg width={1560} height={104} style={{ display: "block" }}>
          <path
            d="M 70 92 C 430 2, 1130 2, 1500 92"
            fill="none"
            stroke={C.qwen}
            strokeWidth={2.5}
            strokeDasharray="9 9"
            strokeDashoffset={(1 - arc) * 900}
            opacity={0.85}
          />
          <path
            d="M 1500 92 l -20 0 l 8 -17 z"
            fill={C.qwen}
            opacity={arc}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            top: 4,
            left: "50%",
            translate: "-50% 0",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            color: C.qwen,
            opacity: arc,
          }}
        >
          the whole trace is re-sent
        </div>
      </div>

      <BarCompare
        items={[1, 2, 3, 4, 5, 6].map((n) => ({
          label: `turn ${n}`,
          value: n * n,
          display: `${n * n}×`,
          accent: mixHex(C.teal, C.danger, (n - 1) / 5),
        }))}
        max={36}
        delay={t(23.72)}
        stagger={7}
        width={1560}
        barHeight={54}
      />
      <Gap h={16} />
      <Reveal delay={t(31.4)} y={10}>
        <Mono size={22}>
          context and bill grow with the square of the turns
        </Mono>
      </Reveal>
    </Frame>
  );
};

/**
 * A receipt that keeps re-printing the same line. `CostSheet` is built for a
 * price list, and this is one: what is charged, how often, and the size of the
 * charge as a bar — except every row is the same reasoning, so the growing
 * weight is the whole story.
 */
export const BilledEveryStep: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(34.36)} accent={C.qwen}>
        The thinking from turn one
      </Kicker>
      <Gap h={16} />
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {[1, 2, 3, 4].map((i) => (
          <Reveal key={i} delay={t(35.2) + i * 8} y={12}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "14px 22px",
                borderRadius: 12,
                border: `1px solid ${i === 1 ? C.teal : C.qwen}55`,
                background: `${i === 1 ? C.teal : C.qwen}14`,
              }}
            >
              <div
                style={{
                  width: 130,
                  height: 16,
                  borderRadius: 4,
                  background: i === 1 ? C.teal : C.qwen,
                  opacity: i === 1 ? 0.9 : 0.6,
                }}
              />
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 21,
                  color: i === 1 ? C.teal : C.qwen,
                }}
              >
                {i === 1 ? "generated" : "read back"}
              </span>
            </div>
          </Reveal>
        ))}
        <Reveal delay={t(39.4)} y={0}>
          <span style={{ ...note, fontSize: 30, color: C.qwen }}>…</span>
        </Reveal>
      </div>
      <Gap h={34} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <CostSheet
          width={1340}
          delay={t(35.6)}
          stagger={16}
          lines={[
            {
              label: "Turn 1 — the thinking",
              unit: "charged",
              price: "once",
              weight: 0.24,
              accent: C.teal,
              at: t(35.6),
            },
            {
              label: "Turn 2 — the same thinking",
              unit: "charged",
              price: "twice",
              weight: 0.46,
              accent: C.qwen,
              at: t(37.4),
            },
            {
              label: "Turn 3 — the same thinking",
              unit: "charged",
              price: "three times",
              weight: 0.68,
              accent: C.qwen,
              at: t(39.2),
            },
            {
              label: "Turn 20 — the same thinking",
              unit: "charged",
              price: "twenty times",
              weight: 1,
              accent: C.danger,
              at: t(42.5),
            },
          ]}
          totalLabel="You are billed for"
          total="the same idea"
          totalAt={t(40.36)}
          note="the charge follows the trace, not the answer"
          noteAt={t(44.6)}
        />
      </div>
    </Frame>
  );
};

/**
 * A question, nothing else. No chart answers "is any of that thinking
 * necessary" — the honest picture is the question itself, attributed, over the
 * ghost of the mass it is being asked about.
 */
export const UncomfortableQuestion: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const draw = interpolate(frame, [t(46.56), t(48.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame style={{ alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          translate: "-50% -50%",
          fontFamily: F.bold,
          fontSize: 700,
          lineHeight: 1,
          color: "transparent",
          WebkitTextStroke: `2px ${C.teal}`,
          opacity: draw * 0.45,
        }}
      >
        ?
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
          zIndex: 1,
        }}
      >
        <Kicker delay={t(46.56)}>Fireworks Research asked</Kicker>
        <Title delay={t(47.2)} size={86} align="center">
          Is any of that thinking <Highlight delay={t(49.4)}>necessary</Highlight>?
        </Title>
        <Reveal delay={t(50.6)} y={12}>
          <Sub size={27}>the question the whole release answers</Sub>
        </Reveal>
        <Reveal delay={t(51.6)} y={0}>
          <div
            style={{
              width: 620,
              height: 1.5,
              background: `linear-gradient(90deg, transparent, ${C.neon}, transparent)`,
              opacity: draw,
            }}
          />
        </Reveal>
      </div>
    </Frame>
  );
};

/** One contender's token budget on a shared scale: the mass it thinks with,
 * and the answer it hands back. The answer segment is the same width in both
 * rows — that identity is the claim, so it is drawn, not stated. */
const TokenRow: React.FC<{
  name: string;
  sub: string;
  thinking: number;
  accent: string;
  enter: number;
  answer: number;
  value: string;
  tag?: React.ReactNode;
}> = ({ name, sub, thinking, accent, enter, answer, value, tag }) => {
  // 940 px of track, a 70 px answer in both rows, and the thinking in front of
  // it. At 0.90 and 0.51 the two rows total 922 px and 555 px — 0.60×, which is
  // the "about forty percent fewer tokens" the narration states.
  const trackW = 940;
  const answerW = 70;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 26,
        opacity: enter,
        translate: `0 ${(1 - enter) * 16}px`,
      }}
    >
      <div style={{ width: 270 }}>
        <div style={{ fontFamily: F.bold, fontSize: 34, color: accent }}>
          {name}
        </div>
        <div style={{ ...note, fontSize: 19 }}>{sub}</div>
      </div>
      <div
        style={{
          width: trackW,
          height: 58,
          borderRadius: 8,
          background: "#232B33",
          display: "flex",
          justifyContent: "flex-start",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: trackW * thinking * enter,
            height: "100%",
            background: `linear-gradient(90deg, ${C.teal}66, ${C.teal})`,
          }}
        />
        <div style={{ width: 6 }} />
        <div
          style={{
            width: answerW,
            height: "100%",
            background: C.neon,
            boxShadow: glow(C.neon, 0.7),
            opacity: answer,
          }}
        />
      </div>
      <div
        style={{
          width: 190,
          fontFamily: F.bold,
          fontSize: 34,
          color: accent,
        }}
      >
        {value}
      </div>
      <div style={{ width: 200 }}>{tag}</div>
    </div>
  );
};

/**
 * The answer to the question, and the reason it is not a distillation: the
 * output segment does not move. A diet model gives you less of everything; the
 * picture has to show the thinking shrinking while the answer holds its
 * ground, or the claim is just a percentage.
 */
export const EmberAnswer: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const ramp = (at: number) =>
    interpolate(frame, [at, at + 22], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });

  const k3 = ramp(t(54.62));
  const ember = ramp(t(57.6));
  const answer = ramp(t(63.02));
  const tag = ramp(t(62.0));
  const ledger = ramp(t(65.58));

  return (
    <Frame>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <ModelBadge
          name="Ember-1"
          sub="Fireworks Research · built on Kimi K3"
          delay={t(54.62)}
          nameSize={54}
        />
        <Reveal delay={t(54.62)} y={0}>
          <Chip delay={t(55.6)} accent={C.neon} size={23}>
            same quality, fewer tokens
          </Chip>
        </Reveal>
      </div>
      <Gap h={46} />
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <TokenRow
          name="Kimi K3"
          sub="the baseline it was trained from"
          thinking={0.9}
          accent={C.gray}
          enter={k3}
          answer={answer}
          value="1.00×"
        />
        <TokenRow
          name="Ember-1"
          sub="the same model, retrained"
          thinking={0.51}
          accent={C.neon}
          enter={ember}
          answer={answer}
          value="0.60×"
          tag={
            <div
              style={{
                padding: "8px 20px",
                borderRadius: 999,
                border: `1.5px solid ${C.neon}`,
                background: `${C.neon}18`,
                fontFamily: F.bold,
                fontSize: 26,
                color: C.neon,
                opacity: tag,
                whiteSpace: "nowrap",
              }}
            >
              −40% tokens
            </div>
          }
        />
      </div>
      <Gap h={30} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 44,
          opacity: ledger,
          translate: `0 ${(1 - ledger) * 16}px`,
        }}
      >
        <Ledger
          width={620}
          delay={t(65.58)}
          stagger={9}
          items={[
            { label: "a smaller model", state: "missing" },
            { label: "a dumber model", state: "missing" },
            { label: "the same model, retrained", state: "have" },
          ]}
        />
        <Panel delay={t(68.2)} width={620} padding={30}>
          <div style={{ ...note, letterSpacing: 3, color: C.neon }}>
            WHAT CHANGED
          </div>
          <Gap h={14} />
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 30,
              color: C.white,
              lineHeight: 1.35,
            }}
          >
            not the weights it learned — the habit of writing the same thought
            twice
          </div>
        </Panel>
      </div>
    </Frame>
  );
};

/**
 * The dogfood test, teased. A real session types itself out on the left while
 * the badge on the right changes underneath it — the narration says the swap
 * happened on live work, so the swap is the only thing that moves.
 */
export const SwappedIn: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const swap = interpolate(frame, [t(74.78), t(75.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <Kicker delay={t(71.2)} accent={C.neon}>
        The strangest evidence in the report
      </Kicker>
      <Gap h={12} />
      <Reveal delay={t(71.2)} y={14}>
        <div style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>
          Not a benchmark score
        </div>
      </Reveal>
      <Gap h={34} />

      <div style={{ display: "flex", alignItems: "flex-start", gap: 46 }}>
        <Terminal
          title="daily coding work"
          width={1000}
          fontSize={25}
          delay={t(72.6)}
          typeAt={t(72.6)}
          cps={110}
          lines={[
            "fix the flaky test in checkout.spec.ts",
            "read 6 files · edited retry.ts",
            "all tests passing · 12 files changed",
            "committed 4b21c0e",
          ]}
        />
        <div style={{ flex: 1 }}>
          <Panel delay={t(73.4)} padding={30}>
            <div style={{ ...note, letterSpacing: 3 }}>MODEL IN USE</div>
            <Gap h={22} />
            <div style={{ position: "relative", height: 110 }}>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  opacity: 1 - swap,
                }}
              >
                <ModelBadge
                  name="Kimi K3"
                  sub="base model"
                  accent={C.gray}
                  delay={t(73.4)}
                  nameSize={40}
                  orbSize={64}
                />
              </div>
              <div style={{ position: "absolute", inset: 0, opacity: swap }}>
                <ModelBadge
                  name="Ember-1"
                  sub="swapped in, unannounced"
                  delay={0}
                  nameSize={40}
                  orbSize={64}
                />
              </div>
            </div>
            <Gap h={18} />
            <Reveal delay={t(78.2)} y={10}>
              <ChipRow
                items={["no announcement", "no flag", "no ticket"]}
                delay={t(78.2)}
                stagger={10}
                accent={C.teal}
                size={21}
                justify="flex-start"
              />
            </Reveal>
          </Panel>
          <Gap h={20} />
          <Reveal delay={t(76.4)} y={8}>
            <div style={{ ...note, fontSize: 23 }}>
              real coding work · day after day · their own traffic
            </div>
          </Reveal>
        </div>
      </div>
    </Frame>
  );
};