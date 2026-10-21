import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { ConsensusPick } from "../../shared/ConsensusPick";
import { Icon } from "../../shared/Icons";
import { ScaleLadder } from "../../shared/ScaleLadder";
import { StatCard } from "../../shared/Stat";
import { SudokuBoard, sudokuCorrectAt } from "../../shared/SudokuBoard";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, textGlow, useEnter } from "../../shared/theme";
import { DIFF, L2R, NCM, SUDOKU, SUDOKU_CODES, SUDOKU_CORRECT } from "../components/palette";
import { PassStrip } from "../components/PassStrip";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const page: React.CSSProperties = { padding: "160px 120px 100px", justifyContent: "flex-start" };

const Sum: React.FC<{ at: number; children: React.ReactNode; color?: string; size?: number }> = ({ at, children, color = C.white, size = 54 }) => {
  const p = useEnter(at, 12);
  return (
    <div style={{ fontFamily: F.bold, fontSize: size, color, opacity: p, translate: `0px ${(1 - p) * 14}px`, textShadow: color === NCM ? textGlow(NCM, 0.6) : "none" }}>
      {children}
    </div>
  );
};

/** Eight steps per summary is cheap enough to write sixteen and keep the consensus. */
export const Candidates: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(336.7)}>Speed as a budget · XSum</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 80, marginTop: 40 }}>
        <ConsensusPick
          count={16}
          cols={4}
          pick={6}
          steps={8}
          cardWidth={250}
          cardHeight={124}
          spawnAt={r(338.2)}
          multiplyAt={r(340.6)}
          spawnEvery={3}
          wireAt={r(343.8)}
          pickAt={r(345.2)}
          seed="xsum"
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <Sum at={r(338.6)}>8 steps</Sum>
          <Sum at={r(341.8)} color={C.gray}>
            × 16 candidates
          </Sum>
          <Sum at={r(343.2)} color={NCM} size={64}>
            = 128 calls
          </Sum>
          <div style={{ marginTop: 18 }}>
            <Chip delay={r(345.4)} accent={NCM} size={28}>
              minimum Bayes risk
            </Chip>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The whole bill against the best diffusion model's own trick — and what it buys. */
export const Budget: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(347.5)}>Generator calls per summary</Kicker>
      <PassStrip
        scale={184}
        style={{ marginTop: 34 }}
        labelWidth={330}
        rows={[
          { label: "NCM × 16", sub: "16 candidates", passes: 128, color: NCM, at: r(348.0), display: "128 calls" },
          { label: "AURORA-LM", sub: "+ classifier-free guidance", passes: 184, color: DIFF, at: r(350.2), display: "184 calls" },
        ]}
      />
      <div style={{ display: "flex", alignItems: "flex-start", gap: 90, marginTop: 70 }}>
        <div style={{ width: 1060 }}>
          <Kicker delay={r(353.0)} accent={C.white}>
            ROUGE-L · higher is better
          </Kicker>
          <BarCompare
            width={1060}
            barHeight={56}
            max={30}
            delays={[r(353.6), r(354.6)]}
            style={{ marginTop: 24 }}
            items={[
              { label: "NCM + 16 candidates", value: 29.6, display: "29.6", accent: NCM },
              { label: "AURORA-LM + guidance", value: 28.6, display: "28.6", accent: DIFF },
            ]}
          />
          <div style={{ marginTop: 22 }}>
            <Chip delay={r(355.6)} accent={NCM} solid size={26}>
              best in the table
            </Chip>
          </div>
        </div>
        <StatCard delay={r(358.2)} accent={NCM} size={130} value="+7%" label="ROUGE-L at equal sampling time" />
      </div>
    </AbsoluteFill>
  );
};

const RuleChip: React.FC<{ label: string; at: number }> = ({ label, at }) => (
  <Chip delay={at} accent={NCM} size={32}>
    {label}
  </Chip>
);

/** The rules hold everywhere at once; a left-to-right writer fills cell by cell and keeps its mistakes. */
export const SudokuRules: SceneComponent = ({ start }) => {
  const r = rel(start);
  const l2r = useEnter(r(370.9), 14);
  return (
    <AbsoluteFill style={{ ...page, flexDirection: "row", alignItems: "center", gap: 90, paddingTop: 140 }}>
      <SudokuBoard
        solution={SUDOKU}
        mode="fill"
        size={780}
        givens={30}
        givensAt={r(363.4)}
        constraint={{ cell: 40, at: r(366.1), until: r(370.6) }}
        fillAt={r(371.2)}
        fillEvery={2}
        wrong={[2, 11, 19, 30, 44]}
        accent={L2R}
        seed={11}
        delay={r(363.2)}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 760 }}>
        <Kicker delay={r(363.3)}>Sudoku · a test of planning</Kicker>
        <div style={{ display: "flex", gap: 16, marginTop: 14 }}>
          <RuleChip label="row" at={r(366.4)} />
          <RuleChip label="column" at={r(367.0)} />
          <RuleChip label="box" at={r(367.6)} />
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, opacity: useEnter(r(368.4), 12) }}>all at the same time</div>
        <div style={{ marginTop: 50, opacity: l2r, translate: `0px ${(1 - l2r) * 14}px` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="lock" size={44} color={L2R} />
            <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>Left to right</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 18, fontFamily: F.mono, fontSize: 28, color: C.danger }}>
            <div style={{ width: 22, height: 22, borderRadius: 5, background: C.danger }} />
            wrong · locked
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FOCUS_AT = [380.2, 383.1, 384.6, 385.3, 386.0, 386.7, 387.4, 388.2, 388.7, 389.2, 389.75, 391.2];

/** NCM on one hard puzzle: the whole board from step one, coming into focus — with a dip at step two. */
export const SudokuFocus: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const steps = FOCUS_AT.map((t, i) => ({ at: r(t), correct: SUDOKU_CORRECT[i] }));
  const { correct, step } = sudokuCorrectAt(steps, frame);
  const right = useEnter(r(380.0), 14);
  const bump = step >= 0 ? interpolate(frame, [steps[step].at, steps[step].at + 10], [0, 1], { ...clamp, easing: EASE }) : 0;

  const W = 700;
  const H = 160;
  const x = (i: number) => (i / 11) * W;
  const y = (v: number) => H - (v / 81) * H;
  const shown = SUDOKU_CORRECT.slice(0, step + 1);
  const path = shown.map((v, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(v)}`).join(" ");

  return (
    <AbsoluteFill style={{ ...page, flexDirection: "row", alignItems: "center", gap: 90, paddingTop: 140 }}>
      <SudokuBoard solution={SUDOKU} mode="focus" size={780} steps={steps} seed={66} delay={r(374.8)} />
      <div style={{ display: "flex", flexDirection: "column", width: W }}>
        <Kicker delay={r(374.8)}>NCM · one hard puzzle</Kicker>
        <div style={{ display: "flex", gap: 16, marginTop: 22 }}>
          <Chip delay={r(377.0)} accent={C.white} size={28}>
            30 clues
          </Chip>
          <Chip delay={r(377.9)} accent={C.white} size={28}>
            51 empty
          </Chip>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 60, marginTop: 36, opacity: right }}>
          <div>
            <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>STEP</div>
            <div style={{ fontFamily: F.display, fontSize: 100, lineHeight: 1, color: C.white, opacity: 0.5 + 0.5 * bump }}>
              {Math.max(step + 1, 1)}
              <span style={{ fontSize: 40, color: C.gray }}> / 12</span>
            </div>
          </div>
          <div>
            <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>CORRECT CELLS</div>
            <div style={{ fontFamily: F.display, fontSize: 100, lineHeight: 1, color: NCM, textShadow: textGlow(NCM, correct === 81 ? 1.4 : 0.6) }}>
              {correct}
              <span style={{ fontSize: 40, color: C.gray }}> / 81</span>
            </div>
          </div>
        </div>

        <svg width={W} height={H + 20} style={{ marginTop: 34, overflow: "visible", opacity: right }}>
          <line x1={0} x2={W} y1={y(81)} y2={y(81)} stroke={`${NCM}55`} strokeWidth={2} strokeDasharray="8 8" />
          <line x1={0} x2={W} y1={H} y2={H} stroke={C.panel} strokeWidth={2} />
          <path d={path} fill="none" stroke={NCM} strokeWidth={4} strokeLinejoin="round" />
          {shown.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={i === 1 ? 9 : 6} fill={i === 1 ? C.danger : NCM} />
          ))}
        </svg>

        <div style={{ marginTop: 30, opacity: right }}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, marginBottom: 12 }}>CODES WRITTEN PER STEP</div>
          <ScaleLadder rungs={SUDOKU_CODES} width={W} cell={8} gap={1.5} rungHeight={11} rowGap={4} rungAt={steps.map((s) => s.at)} codes={false} seed="sudoku" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** All hard puzzles: the left-to-right model, the best diffusion model, NCM — and the steps each used. */
export const SolvedRates: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(399.9)}>Hard puzzles · boards solved</Kicker>
      <BarCompare
        width={1680}
        barHeight={80}
        max={100}
        delays={[r(401.6), r(405.7), r(409.2)]}
        style={{ marginTop: 50 }}
        items={[
          { label: "Left-to-right · 128 steps", value: 1.0, display: "1%", accent: L2R },
          { label: "FMLM+ · 16 steps", value: 81.3, display: "81%", accent: DIFF },
          { label: "NCM · 12 steps", value: 86.1, display: "86%", accent: NCM },
        ]}
      />
      <div style={{ display: "flex", gap: 18, marginTop: 50 }}>
        <Chip delay={r(402.6)} accent={L2R} size={28}>
          left-to-right: 25M params
        </Chip>
        <Chip delay={r(409.8)} accent={NCM} size={28}>
          NCM: 25M params
        </Chip>
      </div>
    </AbsoluteFill>
  );
};
