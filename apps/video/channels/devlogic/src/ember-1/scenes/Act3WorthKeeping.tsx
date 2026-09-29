import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { ControlLoop } from "../../shared/ControlLoop";
import { ForwardBackward } from "../../shared/ForwardBackward";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Waveform } from "../../shared/Waveform";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Frame, Gap, Rule, note } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

/**
 * Act 3 opens on its thesis line, so it opens on a chapter card — the one
 * place in the film with room for it. It then cuts to the strip the rest of
 * the act works on: a reasoning trace where four segments stay lit, because
 * "not all of that reasoning is waste" is the whole argument.
 */
export const MoreThanDiet: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const card = interpolate(frame, [t(167.4), t(168.4)], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const KEEP = [3, 7, 10, 14];

  return (
    <Frame>
      <div style={{ position: "absolute", inset: 0, opacity: card }}>
        <ChapterCard
          index="03"
          title="What is worth keeping"
          kicker="Act"
          subtitle="the same model, trained to tell its own thinking apart"
        />
      </div>

      <div
        style={{
          opacity: 1 - card,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <Kicker delay={t(168.92)}>Not a diet model</Kicker>
        <Gap h={34} />
        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "flex-end",
          }}
        >
          {Array.from({ length: 18 }).map((_, i) => {
            const lit = KEEP.includes(i);
            const enter = interpolate(
              frame,
              [t(168.92) + i * 2, t(168.92) + i * 2 + 14],
              [0, 1],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              },
            );
            const height = 90 + ((i * 37) % 5) * 26;
            return (
              <div
                key={i}
                style={{
                  width: 54,
                  height: height * enter,
                  borderRadius: 6,
                  background: lit ? C.neon : `${C.teal}77`,
                  boxShadow: lit ? glow(C.neon, 0.8) : undefined,
                  opacity: lit ? 1 : 0.75,
                }}
              />
            );
          })}
        </div>
        <Gap h={26} />
        <Rule delay={t(169.4)} width={1180} color={C.teal} />
        <Gap h={26} />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
          }}
        >
          <span
            style={{
              width: 24,
              height: 24,
              borderRadius: 4,
              background: C.neon,
              boxShadow: glow(C.neon, 0.7),
            }}
          />
          <span style={{ ...note, color: C.neon }}>worth keeping</span>
          <span style={{ width: 22 }} />
          <span
            style={{
              width: 24,
              height: 24,
              borderRadius: 4,
              background: `${C.teal}77`,
            }}
          />
          <span style={note}>the rest</span>
        </div>
      </div>
    </Frame>
  );
};

/**
 * Self-reflection drawn as the one thing it actually is: a return path along
 * the bottom of the same stages, allowed to take a different route back to the
 * decision that caused the outcome.
 */
export const WorthKeeping: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(171.2)}>Some of it is self-reflection</Kicker>
      <Gap h={26} />
      <ChipRow
        items={[
          "revisiting an assumption",
          "answering feedback",
          "tracing a bad outcome to its cause",
        ]}
        delay={t(172.0)}
        stagger={16}
        accent={C.neon}
        size={25}
        justify="center"
      />
      <Gap h={44} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <ForwardBackward
          stages={[
            { label: "Assumption", sub: "what it took for granted" },
            { label: "Decision", sub: "what it chose to do" },
            { label: "Outcome", sub: "what came back", blocks: true },
          ]}
          width={1520}
          delay={t(171.9)}
          stagger={22}
          forwardLabel="work"
          backwardLabel="reflection"
          forwardAt={t(172.6)}
          backwardAt={t(174.6)}
          travel={44}
          detour
          detourAt={t(176.8)}
          detourLabel="traced back to the cause"
          blockLabel="a bad result"
          accent={C.neon}
          backColor={C.teal}
          blockColor={C.danger}
        />
      </div>
      <Gap h={40} />
      <Reveal delay={t(180.02)} y={14}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "18px 34px",
              borderRadius: 999,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}14`,
              boxShadow: glow(C.neon, 0.7),
            }}
          >
            <Icon name="check" size={32} color={C.neon} />
            <span
              style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}
            >
              this is the machinery that catches its own mistakes
            </span>
          </div>
        </div>
      </Reveal>
    </Frame>
  );
};

/** A loop that never closes, and a path that walks over itself: two of the
 * three wastes, drawn rather than named. */
const WasteGlyph: React.FC<{ kind: "loop" | "repeat" | "elaborate" }> = ({
  kind,
}) => {
  const frame = useCurrentFrame();
  const spin = interpolate(frame % 90, [0, 90], [0, 360]);
  const stroke = `${C.danger}`;
  return (
    <svg width={210} height={120} style={{ display: "block" }}>
      {kind === "loop" ? (
        <g transform={`rotate(${spin} 105 60)`}>
          <circle
            cx={105}
            cy={60}
            r={40}
            fill="none"
            stroke={stroke}
            strokeWidth={3}
            strokeDasharray="10 12"
            opacity={0.9}
          />
          <path d={`M 98 18 l 16 4 l -8 15 z`} fill={stroke} />
        </g>
      ) : null}
      {kind === "repeat" ? (
        <>
          <path
            d="M 20 92 C 70 20, 140 20, 190 92"
            fill="none"
            stroke={stroke}
            strokeWidth={3}
            opacity={0.9}
          />
          <path
            d="M 20 34 C 70 106, 140 106, 190 34"
            fill="none"
            stroke={stroke}
            strokeWidth={3}
            opacity={0.45}
          />
        </>
      ) : null}
      {kind === "elaborate" ? (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect
              key={i}
              x={20}
              y={22 + i * 18}
              width={170 - i * 26}
              height={8}
              rx={4}
              fill={stroke}
              opacity={0.8 - i * 0.13}
            />
          ))}
        </>
      ) : null}
    </svg>
  );
};

/**
 * The waste, then the sorting. `Ledger` would have said "required or missing";
 * what happens here is a classification — two piles, one task — so the second
 * half draws the whole shape of a task and the two things that get separated
 * inside it.
 */
export const NotWorthKeeping: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const swap = interpolate(frame, [t(193.5), t(194.3)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const waste = [
    { kind: "repeat" as const, title: "the same ground, twice", sub: "one thought, written out again in other words" },
    { kind: "loop" as const, title: "loops that never resolve", sub: "circling a decision that was already made" },
    { kind: "elaborate" as const, title: "elaboration nobody asked for", sub: "a simple task treated as a hard one" },
  ];

  const bin = (
    title: string,
    items: string[],
    color: string,
    at: number,
    icon: "check" | "cross",
  ) => (
    <Panel delay={at} width={700} padding={30}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Icon name={icon} size={28} color={color} />
        <span style={{ ...note, letterSpacing: 3, color }}>{title}</span>
      </div>
      <Gap h={22} />
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {items.map((it, i) => (
          <Reveal key={it} delay={at + 8 + i * 10} y={10}>
            <div
              style={{
                fontFamily: F.regular,
                fontSize: 29,
                color: i === 0 && color === C.neon ? C.white : C.gray,
              }}
            >
              {it}
            </div>
          </Reveal>
        ))}
      </div>
    </Panel>
  );

  return (
    <Frame>
      <div style={{ position: "relative", minHeight: 660 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 1 - swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(185.26)} accent={C.danger}>
            What is not worth keeping
          </Kicker>
          <Gap h={34} />
          <div style={{ display: "flex", gap: 30, justifyContent: "center" }}>
            {waste.map((w, i) => (
              <Panel key={w.title} delay={t(185.9) + i * 14} width={510} padding={28}>
                <WasteGlyph kind={w.kind} />
                <Gap h={18} />
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 32,
                    color: C.white,
                    lineHeight: 1.2,
                  }}
                >
                  {w.title}
                </div>
                <Gap h={12} />
                <div style={{ ...note, fontSize: 20 }}>{w.sub}</div>
              </Panel>
            ))}
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(193.5)}>Trained to tell them apart</Kicker>
          <Gap h={30} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              width: 1460,
              margin: "0 auto",
            }}
          >
            <span style={{ ...note, whiteSpace: "nowrap" }}>first prompt</span>
            <div
              style={{
                flex: 1,
                height: 26,
                borderRadius: 6,
                background: "#232B33",
                overflow: "hidden",
                display: "flex",
              }}
            >
              <div style={{ width: 150, background: `${C.teal}AA` }} />
              <div
                style={{
                  flex: 1,
                  background: `linear-gradient(90deg, ${C.neon}55, ${C.neon}22)`,
                }}
              />
            </div>
            <span style={{ ...note, color: C.neon, whiteSpace: "nowrap" }}>
              the whole shape of the task
            </span>
          </div>
          <Gap h={44} />
          <div style={{ display: "flex", gap: 34, justifyContent: "center" }}>
            {bin(
              "KEPT",
              [
                "the reflection that found the mistake",
                "the response to what the tool sent back",
                "the check it wrote for itself",
              ],
              C.neon,
              t(195.2),
              "check",
            )}
            {bin(
              "CUT",
              [
                "the second pass over the same ground",
                "the loop that was never going to close",
                "the elaboration the task never asked for",
              ],
              C.teal,
              t(197.0),
              "cross",
            )}
          </div>
        </div>
      </div>
    </Frame>
  );
};

/**
 * What the training material was made of, and where the signal came from. The
 * two halves of the sentence are a contrast — a final score against what the
 * environment said back — so it is drawn as a comparison, not a list.
 */
export const TaskShape: SceneComponent = ({ start }) => {
  const t = rel(start);

  const stack = (
    rows: number,
    width: number,
    color: string,
    seed: number,
  ) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{
            width: width - ((seed + i * 29) % 4) * 34,
            height: 16,
            borderRadius: 4,
            background: `${color}${i % 3 === 0 ? "FF" : "88"}`,
          }}
        />
      ))}
    </div>
  );

  return (
    <Frame>
      <Kicker delay={t(200.14)}>What they trained it on</Kicker>
      <Gap h={40} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 40,
        }}
      >
        <Panel delay={t(200.9)} width={560} padding={30}>
          <div style={{ ...note, letterSpacing: 3, color: C.white }}>
            STANDALONE PROBLEMS
          </div>
          <Gap h={22} />
          {stack(4, 460, C.teal, 2)}
        </Panel>
        <Reveal delay={t(203.2)} y={0}>
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>
            +
          </div>
        </Reveal>
        <Panel delay={t(203.2)} width={560} padding={30}>
          <div style={{ ...note, letterSpacing: 3, color: C.neon }}>
            LONG INTERACTIONS
          </div>
          <Gap h={22} />
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "flex-end",
              height: 116,
            }}
          >
            {Array.from({ length: 16 }).map((_, i) => (
              <Reveal key={i} delay={t(203.6) + i * 3} y={8}>
                <div
                  style={{
                    width: 22,
                    height: 30 + ((i * 53) % 5) * 18,
                    borderRadius: 4,
                    background: i % 4 === 0 ? C.neon : `${C.teal}88`,
                  }}
                />
              </Reveal>
            ))}
          </div>
        </Panel>
      </div>
      <Gap h={52} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <SplitCompare
          delay={t(208.0)}
          gap={70}
          centerGlyph={
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>
                →
              </div>
              <div style={{ ...note, letterSpacing: 2 }}>not only</div>
            </div>
          }
          left={
            <div style={{ width: 470, textAlign: "right" }}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 34,
                  color: C.gray,
                  textDecoration: "line-through",
                  textDecorationColor: `${C.gray}88`,
                }}
              >
                the final score
              </div>
              <Gap h={12} />
              <div style={{ ...note }}>right answer, wrong path — no signal</div>
            </div>
          }
          right={
            <div style={{ width: 470 }}>
              <div
                style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}
              >
                what the environment sent back
              </div>
              <Gap h={12} />
              <div style={{ ...note }}>
                which paths were worth walking, and which were not
              </div>
            </div>
          }
        />
      </div>
    </Frame>
  );
};

/**
 * On-policy, as the loop it is named after: the attempt goes out, the outcome
 * comes back, and the update is what the model did — not somebody else's
 * examples.
 */
export const OnPolicy: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(216.22)}>They call it on-policy</Kicker>
      <Gap h={44} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <ControlLoop
          width={1480}
          height={470}
          delay={t(216.6)}
          stagger={20}
          runAt={t(217.2)}
          runEvery={38}
          active={2}
          returnLabel="learn from what actually happened"
          rateLabel="every turn"
          note="the model plans, then learns from the run it just had"
          noteAt={t(219.2)}
          stages={[
            { label: "Plan", sub: "what it means to do" },
            { label: "Act", sub: "the move it makes" },
            { label: "Outcome", sub: "what came back" },
          ]}
        />
      </div>
    </Frame>
  );
};

/** One benchmark row: the reasoning it used to spend, and where the same work
 * now lands. Seven of them end inside the same band, which is the claim. */
const CutRow: React.FC<{
  name: string;
  remaining: number;
  enter: number;
  band: { from: number; to: number };
}> = ({ name, remaining, enter, band }) => {
  const trackW = 1080;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 24,
        width: 1460,
        opacity: enter,
        translate: `0 ${(1 - enter) * 12}px`,
      }}
    >
      <div
        style={{
          width: 340,
          textAlign: "right",
          fontFamily: F.mono,
          fontSize: 25,
          color: C.white,
        }}
      >
        {name}
      </div>
      <div
        style={{
          position: "relative",
          width: trackW,
          height: 34,
          borderRadius: 6,
          background: "#232B33",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: `${band.from * 100}%`,
            width: `${(band.to - band.from) * 100}%`,
            top: -6,
            bottom: -6,
            borderRadius: 4,
            border: `1.5px solid ${C.neon}88`,
            background: `${C.neon}12`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            width: `${100 * enter}%`,
            height: "100%",
            borderRadius: 6,
            background: `${C.danger}44`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            width: `${remaining * 100 * enter}%`,
            height: "100%",
            borderRadius: 6,
            background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
            boxShadow: glow(C.neon, 0.4),
          }}
        />
      </div>
      <div
        style={{
          width: 200,
          fontFamily: F.bold,
          fontSize: 26,
          color: C.neon,
        }}
      >
        −{Math.round((1 - remaining) * 100)}%
      </div>
    </div>
  );
};

/**
 * The headline result, and the behaviour underneath it. The seven rows are the
 * benchmarks and the two live customer streams; the band is the only thing on
 * screen with a number in it, and every row has to end inside it.
 */
export const ThirtyFiveFifty: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const swap = interpolate(frame, [t(229.38), t(230.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const rows = [
    { name: "benchmark 1", remaining: 0.62 },
    { name: "benchmark 2", remaining: 0.58 },
    { name: "benchmark 3", remaining: 0.52 },
    { name: "benchmark 4", remaining: 0.65 },
    { name: "benchmark 5", remaining: 0.55 },
    { name: "benchmark 6", remaining: 0.6 },
    { name: "benchmark 7", remaining: 0.5 },
    { name: "customer A · live", remaining: 0.64 },
    { name: "customer B · live", remaining: 0.61 },
  ];

  return (
    <Frame>
      <div style={{ position: "relative", minHeight: 700 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 1 - swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(221.1)}>Reasoning spent, per task</Kicker>
          <Gap h={26} />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              alignItems: "center",
            }}
          >
            {rows.map((r, i) => {
              const at = t(221.9) + i * 7;
              const enter = interpolate(frame, [at, at + 16], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              });
              return (
                <CutRow
                  key={r.name}
                  name={r.name}
                  remaining={r.remaining}
                  enter={enter}
                  band={{ from: 0.5, to: 0.65 }}
                />
              );
            })}
          </div>
          <Gap h={30} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 30,
              opacity: interpolate(frame, [t(225.6), t(226.6)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <Chip delay={t(225.6)} accent={C.neon} size={27} solid>
              35–50% less reasoning
            </Chip>
            <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>
              accuracy: unchanged
            </span>
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(229.38)}>On attempts that were going nowhere</Kicker>
          <Gap h={40} />
          <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
            {[
              { label: "before", pct: 1, color: C.danger, tag: "grinds to the end of the budget" },
              { label: "now", pct: 0.3, color: C.neon, tag: "stops as soon as the path is dead" },
            ].map((r, i) => (
              <Reveal key={r.label} delay={t(229.9) + i * 20} y={14}>
                <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
                  <span
                    style={{
                      width: 190,
                      textAlign: "right",
                      fontFamily: F.mono,
                      fontSize: 26,
                      color: r.color,
                    }}
                  >
                    {r.label}
                  </span>
                  <div
                    style={{
                      position: "relative",
                      width: 1080,
                      height: 40,
                      borderRadius: 6,
                      background: "#232B33",
                    }}
                  >
                    <div
                      style={{
                        width: `${r.pct * 100}%`,
                        height: "100%",
                        borderRadius: 6,
                        background: `${r.color}${i === 0 ? "66" : "FF"}`,
                        boxShadow: i === 0 ? undefined : glow(r.color, 0.6),
                      }}
                    />
                    {i === 0 ? (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background: `repeating-linear-gradient(90deg, transparent 0 22px, ${C.danger}44 22px 24px)`,
                          borderRadius: 6,
                        }}
                      />
                    ) : null}
                    {i === 1 ? (
                      <div
                        style={{
                          position: "absolute",
                          left: `calc(${r.pct * 100}% + 12px)`,
                          top: -4,
                          width: 30,
                          height: 30,
                          borderRadius: 4,
                          background: C.neon,
                          boxShadow: glow(C.neon, 0.8),
                        }}
                      />
                    ) : null}
                  </div>
                  <span style={{ ...note, width: 400 }}>{r.tag}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <Gap h={40} />
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Mono size={24}>
              the tokens that are not spent are the tokens nobody pays for
            </Mono>
          </div>
        </div>
      </div>
    </Frame>
  );
};

/**
 * The one call to action, at the point the script puts it. It has the frame to
 * itself for seven seconds: a pulsing plate, the wave, and the channel's own
 * line — nothing else, because everything else would compete with the ask.
 */
export const Subscribe: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 46, [0, 23, 46], [0.86, 1, 0.86], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center" }}
    >
      <Reveal delay={t(233.44)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "26px 54px",
            borderRadius: 999,
            border: `2px solid ${C.neon}`,
            background: `${C.neon}18`,
            boxShadow: glow(C.neon, 1.2),
            transform: `scale(${pulse})`,
          }}
        >
          <Icon name="sparkle" size={40} color={C.neon} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              color: C.white,
              letterSpacing: 2,
              textShadow: textGlow(C.neon, 0.8),
            }}
          >
            Subscribe
          </span>
        </div>
      </Reveal>
      <Gap h={54} />
      <Reveal delay={t(234.4)} y={16}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 44,
            color: C.white,
            textAlign: "center",
          }}
        >
          The fine print on AI releases
        </div>
      </Reveal>
      <Gap h={40} />
      <Reveal delay={t(235.4)} y={12}>
        <Waveform
          bars={54}
          width={860}
          height={120}
          color={C.neon}
          amplitude={0.9}
          speed={0.9}
          seed="ember-subscribe"
        />
      </Reveal>
      <Gap h={40} />
      <Reveal delay={t(236.4)} y={10}>
        <div style={{ ...note, fontSize: 24 }}>
          so you do not have to
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};