import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type SudokuStep = {
  /** Frame this step's board is shown. */
  at: number;
  /** Cells that match the solution after this step, out of 81. */
  correct: number;
};

/** The number of correct cells on screen at `frame`, for a counter beside the board. */
export const sudokuCorrectAt = (steps: SudokuStep[], frame: number) => {
  let c = 0;
  let k = -1;
  steps.forEach((s, i) => {
    if (frame >= s.at) {
      c = s.correct;
      k = i;
    }
  });
  return { correct: c, step: k };
};

/**
 * A 9×9 Sudoku board, solved in one of the two ways a sequence model can
 * solve it — the cleanest picture there is of committing versus planning.
 *
 * `mode="fill"` is the left-to-right writer: clues first, then empty cells
 * filled in reading order, each one locked the moment it lands; a `wrong`
 * cell stays wrong because nothing goes back to it. `mode="focus"` is the
 * whole-board refiner: every cell shows a digit from the first step, and each
 * step only changes how many of them agree with the solution — counts may go
 * down as well as up (`steps[].correct`), because nothing is final yet.
 * Which cells are right is an illustration drawn from a fixed shuffle; the
 * counts are the data.
 *
 * `PixelGrid` and `TileField` colour cells, but a cell here carries a digit
 * that has to satisfy its row, its column and its box at once; `constraint`
 * lights exactly those three bands around one cell.
 */
export const SudokuBoard: React.FC<{
  /** Nine rows of nine digits. */
  solution: string[];
  size?: number;
  mode?: "focus" | "fill";
  steps?: SudokuStep[];
  /** Clue count for `fill` mode; their positions come from `seed`. */
  givens?: number;
  givensAt?: number;
  fillAt?: number;
  fillEvery?: number;
  /** Positions in fill order (0 = first empty cell) that come out wrong. */
  wrong?: number[];
  constraint?: { cell: number; at: number; until?: number };
  seed?: number;
  accent?: string;
  wrongColor?: string;
  /** Colour of the row / column / box bands. */
  bandColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  solution,
  size = 640,
  mode = "focus",
  steps = [],
  givens = 30,
  givensAt = 0,
  fillAt = 0,
  fillEvery = 4,
  wrong = [],
  constraint,
  seed = 7,
  accent = C.neon,
  wrongColor = C.danger,
  bandColor = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const cell = size / 9;
  const digit = (i: number) => Number(solution[Math.floor(i / 9)][i % 9]);
  const shuffle = new Array(81)
    .fill(0)
    .map((_, i) => i)
    .sort((a, b) => random(`sudoku-${seed}-${a}`) - random(`sudoku-${seed}-${b}`));
  const rank = new Array<number>(81);
  shuffle.forEach((c, r) => (rank[c] = r));
  const off = (i: number, salt: number) => 1 + Math.floor(random(`sudoku-off-${seed}-${i}-${salt}`) * 8);
  const wrongDigit = (i: number, salt: number) => ((digit(i) - 1 + off(i, salt)) % 9) + 1;

  const { correct, step } = sudokuCorrectAt(steps, frame);
  const stepAt = step >= 0 ? steps[step].at : 0;
  const solved = mode === "focus" && correct === 81 && step >= 0;
  const solvedP = solved ? interpolate(frame, [stepAt, stepAt + 16], [0, 1], clamp) : 0;

  const isGiven = (i: number) => rank[i] < givens;
  const empties = new Array(81).fill(0).map((_, i) => i).filter((i) => !isGiven(i));

  const band = constraint
    ? interpolate(frame, [constraint.at, constraint.at + 14, constraint.until ?? 1e9, (constraint.until ?? 1e9) + 10], [0, 1, 1, 0], clamp)
    : 0;
  const inBand = (i: number) => {
    if (!constraint) return false;
    const r = Math.floor(i / 9);
    const c = i % 9;
    const fr = Math.floor(constraint.cell / 9);
    const fc = constraint.cell % 9;
    return r === fr || c === fc || (Math.floor(r / 3) === Math.floor(fr / 3) && Math.floor(c / 3) === Math.floor(fc / 3));
  };

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        borderRadius: 14,
        background: C.bgDeep,
        border: `3px solid ${solvedP > 0 ? accent : C.teal}`,
        boxShadow: solvedP > 0 ? glow(accent, 1.4 * solvedP) : "0 20px 60px rgba(0,0,0,0.45)",
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        overflow: "hidden",
        ...style,
      }}
    >
      {new Array(81).fill(0).map((_, i) => {
        const r = Math.floor(i / 9);
        const c = i % 9;
        let text: number | null = null;
        let color: string = C.white;
        let weight = 1;
        let lit = 0;
        let locked = false;

        if (mode === "focus") {
          if (step >= 0) {
            const ok = rank[i] < correct;
            text = ok ? digit(i) : wrongDigit(i, step);
            const prevCorrect = step > 0 ? steps[step - 1].correct : 0;
            const wasOk = step > 0 && rank[i] < prevCorrect;
            const changed = ok !== wasOk || !ok;
            lit = changed ? interpolate(frame, [stepAt, stepAt + 10], [0, 1], clamp) : 1;
            color = ok ? accent : C.gray;
            weight = ok ? 1 : 0.5;
          }
        } else {
          if (isGiven(i)) {
            lit = interpolate(frame, [givensAt + rank[i], givensAt + rank[i] + 10], [0, 1], clamp);
            text = digit(i);
            color = C.white;
          } else {
            const pos = empties.indexOf(i);
            const at = fillAt + pos * fillEvery;
            lit = interpolate(frame, [at, at + 6], [0, 1], clamp);
            if (lit > 0) {
              const bad = wrong.includes(pos);
              text = bad ? wrongDigit(i, 0) : digit(i);
              color = bad ? wrongColor : accent;
              locked = true;
            }
          }
        }

        const caret =
          mode === "fill" && !isGiven(i) && frame >= fillAt + empties.indexOf(i) * fillEvery - fillEvery && frame < fillAt + empties.indexOf(i) * fillEvery + fillEvery;
        const banded = inBand(i) ? band : 0;
        const isFocus = constraint && i === constraint.cell ? band : 0;

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: c * cell,
              top: r * cell,
              width: cell,
              height: cell,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background:
                isFocus > 0
                  ? `${bandColor}44`
                  : banded > 0
                    ? `${bandColor}${Math.round(banded * 34).toString(16).padStart(2, "0")}`
                    : "transparent",
              outline: caret ? `3px solid ${accent}` : isFocus > 0 ? `3px solid ${bandColor}` : "none",
              outlineOffset: -3,
              fontFamily: F.bold,
              fontSize: cell * 0.56,
              color,
              opacity: text === null ? 1 : lit * weight,
              textShadow: color === accent ? textGlow(accent, 0.5) : "none",
            }}
          >
            {text}
            {locked ? (
              <div style={{ position: "absolute", right: cell * 0.06, top: cell * 0.04, opacity: 0.7 }}>
                <Icon name="lock" size={cell * 0.22} color={color} />
              </div>
            ) : null}
          </div>
        );
      })}

      <svg width={size} height={size} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {new Array(10).fill(0).map((_, k) => {
          const thick = k % 3 === 0;
          const p = k * cell;
          const col = thick ? C.teal : `${C.panel}`;
          const w = thick ? 3 : 1.5;
          return (
            <g key={k}>
              <line x1={p} y1={0} x2={p} y2={size} stroke={col} strokeWidth={w} />
              <line x1={0} y1={p} x2={size} y2={p} stroke={col} strokeWidth={w} />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
