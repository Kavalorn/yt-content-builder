import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { RefineText } from "../../shared/RefineText";
import { ScaleLadder } from "../../shared/ScaleLadder";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { DeadQuestion } from "../components/DeadQuestion";
import { DIFF, DRAFTS, L2R, NCM, REFERENCE, SOURCE_DE } from "../components/palette";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Tag: React.FC<{ children: React.ReactNode; color?: string; delay: number }> = ({ children, color = C.gray, delay }) => {
  const p = useEnter(delay, 12);
  return (
    <div
      style={{
        width: 92,
        flexShrink: 0,
        fontFamily: F.mono,
        fontSize: 22,
        letterSpacing: 3,
        color,
        opacity: p,
        paddingTop: 14,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Cold open: the WMT14 sample from the paper's Figure 3, developing in place.
 * The full sentence is on screen from step one; what changes is how much of it
 * agrees with the human translation, and how blurred the rest still is.
 */
export const Sharpen: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const steps = [
    { n: 1, at: r(0.68) },
    { n: 3, at: r(21.52) },
    { n: 6, at: r(24.46) },
    { n: 8, at: r(25.45) },
    { n: 11, at: r(26.5) },
  ];
  const current = steps.filter((s) => frame >= s.at).pop()?.n ?? 0;
  const currentAt = steps.filter((s) => frame >= s.at).pop()?.at ?? 0;
  const bump = interpolate(frame, [currentAt, currentAt + 10], [0, 1], { ...clamp, easing: EASE });
  const head = useEnter(r(0.68), 12);
  const span = useEnter(r(17.54), 16);
  const human = useEnter(r(33.7), 14);
  const done = current === 11 ? interpolate(frame, [steps[4].at, steps[4].at + 20], [0, 1], clamp) : 0;

  return (
    <AbsoluteFill style={{ padding: "150px 120px 110px", justifyContent: "flex-start" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 90 }}>
        <Kicker delay={r(2.02)}>WMT14 · German → English</Kicker>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: head }}>
          <div style={{ display: "flex", gap: 8 }}>
            {new Array(11).fill(0).map((_, i) => (
              <div
                key={i}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background: i < current ? NCM : "transparent",
                  border: `2px solid ${i < current ? NCM : `${C.teal}88`}`,
                  boxShadow: i < current ? glow(NCM, 0.4) : "none",
                }}
              />
            ))}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 4 }}>STEP</div>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 84,
              lineHeight: 1,
              minWidth: 110,
              color: NCM,
              textShadow: textGlow(NCM, 0.8 + done),
              opacity: 0.4 + 0.6 * bump,
              translate: `0px ${(1 - bump) * 10}px`,
            }}
          >
            {current}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>/ 11</div>
        </div>
      </div>

      <div style={{ display: "flex", marginTop: 34, opacity: useEnter(r(2.02), 16) }}>
        <Tag delay={r(2.02)}>DE</Tag>
        <div style={{ fontFamily: F.regular, fontSize: 32, lineHeight: 1.45, color: C.gray, maxWidth: 1580 }}>{SOURCE_DE}</div>
      </div>

      <div style={{ height: 2, background: `${C.teal}55`, margin: "34px 0 30px", opacity: head }} />

      <div style={{ display: "flex" }}>
        <Tag delay={r(0.68)} color={NCM}>
          EN
        </Tag>
        <div style={{ flex: 1 }}>
          <RefineText
            size={56}
            blur={3.5}
            reference={REFERENCE}
            drafts={[
              { text: DRAFTS.s1, at: r(0.68), label: "1", lockAt: r(13.84) },
              { text: DRAFTS.s3, at: steps[1].at, label: "3" },
              { text: DRAFTS.s6, at: steps[2].at, label: "6" },
              { text: DRAFTS.s8, at: steps[3].at, label: "8" },
              { text: DRAFTS.s11, at: steps[4].at, label: "11" },
            ]}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 18, opacity: span * (1 - human * 0.6) }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: NCM, boxShadow: glow(NCM, 0.6) }} />
            <div
              style={{
                flex: 1,
                height: 3,
                background: `linear-gradient(90deg, ${NCM}, ${NCM}66)`,
                scale: `${span} 1`,
                transformOrigin: "left center",
              }}
            />
            <div style={{ width: 14, height: 14, borderRadius: 7, background: NCM, boxShadow: glow(NCM, 0.6) }} />
            <div style={{ fontFamily: F.mono, fontSize: 24, color: NCM, letterSpacing: 2, whiteSpace: "nowrap" }}>
              every position · every step
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", marginTop: 44, opacity: human, translate: `0px ${(1 - human) * 16}px` }}>
        <Tag delay={r(33.7)} color={C.teal}>
          HUMAN
        </Tag>
        <RefineText size={36} blur={0} accent={C.teal} color={C.gray} reference={DRAFTS.s11} drafts={[{ text: REFERENCE, at: r(33.7), lockAt: r(34.3) }]} />
      </div>
    </AbsoluteFill>
  );
};

/** BLEU across the steps, then every word of the result stamped with the step it first appeared in. */
export const Score: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const climb = interpolate(frame, [r(41.1), r(42.6)], [0, 1], { ...clamp, easing: EASE });
  const value = 6.0 + (77.8 - 6.0) * climb;
  const enter = useEnter(r(36.9), 14);
  const stamps = useEnter(r(43.54), 14);

  const pts: [number, number][] = [
    [1, 6.0],
    [3, 6.3],
    [6, 17.7],
    [8, 51.7],
    [9, 38.9],
    [11, 77.8],
  ];
  const W = 980;
  const H = 380;
  const x = (s: number) => 40 + ((s - 1) / 10) * (W - 80);
  const y = (v: number) => H - 30 - (v / 100) * (H - 60);
  const reveal = interpolate(frame, [r(41.1), r(42.6)], [1, 11], clamp);
  const visible = pts.filter(([s]) => s <= reveal);
  const path = visible.map(([s, v], i) => `${i === 0 ? "M" : "L"}${x(s)},${y(v)}`).join(" ");

  return (
    <AbsoluteFill style={{ padding: "150px 120px 110px", justifyContent: "flex-start" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 70, opacity: enter }}>
        <div style={{ width: 560 }}>
          <Kicker delay={r(36.9)}>BLEU vs the human translation</Kicker>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginTop: 20 }}>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 200,
                lineHeight: 1,
                color: climb > 0 ? NCM : C.white,
                textShadow: climb > 0 ? textGlow(NCM, 1) : "none",
              }}
            >
              {value.toFixed(1)}
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 40, color: C.gray }}>/ 100</div>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, marginTop: 10 }}>
            step {climb >= 1 ? 11 : climb > 0 ? Math.round(reveal) : 1} of 11
          </div>
        </div>
        <svg width={W} height={H} style={{ overflow: "visible" }}>
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={40} x2={W - 40} y1={y(v)} y2={y(v)} stroke={C.panel} strokeWidth={1.5} />
              <text x={0} y={y(v) + 7} fill={C.gray} fontFamily={F.mono} fontSize={20}>
                {v}
              </text>
            </g>
          ))}
          {new Array(11).fill(0).map((_, i) => (
            <text key={i} x={x(i + 1)} y={H + 6} fill={C.gray} fontFamily={F.mono} fontSize={20} textAnchor="middle">
              {i + 1}
            </text>
          ))}
          <path d={path} fill="none" stroke={NCM} strokeWidth={5} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 8px ${NCM})` }} />
          {visible.map(([s, v]) => (
            <g key={s}>
              <circle cx={x(s)} cy={y(v)} r={10} fill={C.bgDeep} stroke={NCM} strokeWidth={4} />
              <text x={x(s)} y={y(v) - 22} fill={C.white} fontFamily={F.bold} fontSize={26} textAnchor="middle">
                {v.toFixed(1)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div style={{ marginTop: 70, opacity: stamps, translate: `0px ${(1 - stamps) * 18}px` }}>
        <Kicker delay={r(43.54)}>Step each word first appeared</Kicker>
        <RefineText
          size={46}
          blur={0}
          lineHeight={2.1}
          reference={DRAFTS.s11}
          stampsAt={r(44.1)}
          stampEvery={9}
          style={{ marginTop: 26 }}
          drafts={[
            { text: DRAFTS.s1, at: -90, label: "1" },
            { text: DRAFTS.s3, at: -80, label: "3" },
            { text: DRAFTS.s6, at: -70, label: "6" },
            { text: DRAFTS.s8, at: -60, label: "8" },
            { text: DRAFTS.s11, at: -50, label: "11", lockAt: -40 },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The paper itself, and the one-line idea as a picture: a ladder lit from the top. */
export const Paper: SceneComponent = ({ start }) => {
  const r = rel(start);
  const authors = useEnter(r(49.2), 16);

  return (
    <AbsoluteFill style={{ padding: "160px 120px 110px", justifyContent: "flex-start" }}>
      <Kicker delay={r(46.5)}>The paper</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: 22 }}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 108,
            lineHeight: 1.02,
            color: C.white,
            opacity: useEnter(r(46.5), 14),
            translate: `0px ${(1 - useEnter(r(46.5), 18)) * 24}px`,
          }}
        >
          Next-Concept Modeling
        </div>
        <Chip delay={r(47.6)} accent={NCM} solid size={40}>
          NCM
        </Chip>
      </div>
      <div style={{ display: "flex", gap: 18, marginTop: 34 }}>
        <Chip delay={r(48.8)} accent={C.white} size={30}>
          Stanford · Hazy Research
        </Chip>
        <Chip delay={r(50.9)} accent={C.white} size={30}>
          Together AI
        </Chip>
        <Chip delay={r(52.4)} accent={C.teal} size={30}>
          arXiv 2610.14162 · 9 Oct 2026
        </Chip>
      </div>
      <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray, marginTop: 22, opacity: authors }}>
        Hermann Kumbong · Ishan S. Khare · … · Simran Arora · Azalia Mirhoseini · Christopher Ré
      </div>

      <div style={{ marginTop: 56, display: "flex", justifyContent: "center" }}>
        <ScaleLadder
          rungs={[1, 3, 6, 12, 24]}
          cell={56}
          width={1500}
          rowGap={12}
          fillAt={r(54.5)}
          fillEvery={16}
          labels={["idea", null, null, null, "details"]}
          labelsAt={r(54.5)}
          labelWidth={170}
          codes={false}
          seed="paper"
        />
      </div>
    </AbsoluteFill>
  );
};

/** The three headline gaps, each landing on the sentence that names it. */
export const Headlines: SceneComponent = ({ start }) => {
  const r = rel(start);
  const sudoku = useEnter(r(70.16), 14);

  return (
    <AbsoluteFill style={{ padding: "160px 120px 110px", justifyContent: "flex-start" }}>
      <Kicker delay={r(59.9)}>Wall-clock vs the strongest diffusion rival</Kicker>
      <SpeedupBars
        width={1680}
        rowHeight={108}
        labelWidth={400}
        badgeWidth={300}
        legend={false}
        beforeColor={DIFF}
        afterColor={NCM}
        style={{ marginTop: 36 }}
        rows={[
          {
            label: "One Billion Word",
            sub: "vs DUO · better quality",
            before: 21,
            after: 1,
            beforeLabel: "DUO",
            afterLabel: "NCM",
            factor: "21× faster",
            at: r(60.4),
            collapseAt: r(63.4),
            focus: true,
          },
          {
            label: "XSum summaries",
            sub: "vs AURORA-LM · same quality",
            before: 31,
            after: 1,
            beforeLabel: "AURORA-LM",
            afterLabel: "NCM",
            factor: "31× faster",
            at: r(67.6),
            collapseAt: r(68.6),
            focus: true,
          },
        ]}
      />

      <div style={{ marginTop: 70, opacity: sudoku, translate: `0px ${(1 - sudoku) * 18}px` }}>
        <Kicker delay={r(70.16)} accent={C.white}>
          Hard Sudoku · boards solved · same model size
        </Kicker>
        <BarCompare
          width={1680}
          barHeight={64}
          max={100}
          delays={[r(73.0), r(75.74)]}
          style={{ marginTop: 30 }}
          items={[
            { label: "Left-to-right", value: 1.0, display: "1%", accent: L2R },
            { label: "NCM", value: 86.1, display: "86%", accent: NCM },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The title question, as one struck-through function call. */
export const Question: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <DeadQuestion enterAt={r(77.55)} strikeAt={r(78.7)} markAt={r(79.5)} />
    </AbsoluteFill>
  );
};
