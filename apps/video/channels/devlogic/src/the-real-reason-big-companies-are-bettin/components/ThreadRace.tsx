import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F, glow } from "../../shared/theme";
import { ramp } from "./kit";

const hash = (i: number, salt: number) => {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A data race on a GPU: a block of threads on top, one shared buffer below,
 * and writes flying down in no fixed order. When two writes land on the same
 * cell within a few frames of each other the cell flashes red — which cells,
 * and when, changes from moment to moment, which is exactly why a test run
 * can pass and production can fail.
 */
export const ThreadRace: React.FC<{
  startAt: number;
  cols?: number;
  rows?: number;
  cells?: number;
  period?: number;
  travel?: number;
  window?: number;
  width?: number;
  height?: number;
  threadsLabel?: string;
  bufferLabel?: string;
}> = ({
  startAt,
  cols = 32,
  rows = 3,
  cells = 16,
  period = 96,
  travel = 22,
  window = 5,
  width = 1300,
  height = 560,
  threadsLabel,
  bufferLabel,
}) => {
  const frame = useCurrentFrame();
  const threads = cols * rows;
  const enter = ramp(frame, startAt - 10, 14);
  const tx = (i: number) => ((i % cols) + 0.5) * (width / cols);
  const ty = (i: number) => 20 + Math.floor(i / cols) * 26;
  const cellW = width / cells;
  const cy = height - 90;

  const packets: React.ReactNode[] = [];
  const hits = new Array<number>(cells).fill(0);
  for (let i = 0; i < threads; i++) {
    const phase = startAt + hash(i, 1) * period;
    const local = frame - phase;
    if (local < 0) continue;
    const n = Math.floor(local / period);
    const p = local - n * period;
    const target = Math.floor(hash(i * 31 + n, 2) * cells);
    if (p < travel) {
      const k = p / travel;
      const x0 = tx(i);
      const x1 = (target + 0.5) * cellW;
      packets.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: x0 + (x1 - x0) * k - 4,
            top: ty(i) + (cy - ty(i)) * k - 4,
            width: 8,
            height: 8,
            borderRadius: 4,
            background: C.neon,
            boxShadow: glow(C.neon, 0.4),
          }}
        />,
      );
    } else if (p < travel + window) {
      hits[target]++;
    }
  }

  return (
    <div style={{ position: "relative", width, height, opacity: enter }}>
      {Array.from({ length: threads }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: tx(i) - 5,
            top: ty(i) - 5,
            width: 10,
            height: 10,
            borderRadius: 2,
            background: `${C.teal}`,
            opacity: 0.8,
          }}
        />
      ))}
      {threadsLabel ? (
        <div style={{ position: "absolute", right: 0, top: -44, fontFamily: F.mono, fontSize: 22, color: C.gray }}>{threadsLabel}</div>
      ) : null}
      {packets}
      {hits.map((h, c) => {
        const race = h >= 2;
        return (
          <div
            key={c}
            style={{
              position: "absolute",
              left: c * cellW + 3,
              top: cy,
              width: cellW - 6,
              height: 56,
              borderRadius: 6,
              border: `2px solid ${race ? C.danger : C.teal}`,
              background: race ? `${C.danger}88` : h === 1 ? `${C.neon}33` : "rgba(26,30,35,0.8)",
              boxShadow: race ? glow(C.danger, 1.2) : undefined,
            }}
          />
        );
      })}
      {bufferLabel ? (
        <div style={{ position: "absolute", left: 0, top: cy + 70, fontFamily: F.mono, fontSize: 22, color: C.gray }}>{bufferLabel}</div>
      ) : null}
    </div>
  );
};
