import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow } from "../../shared/theme";
import { Crown } from "./Crown";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type BoardDef = { name: string; field: string; rivals: string[] };

/** Mistral's top-five lists per benchmark (first metric of each), minus Timestral. */
export const BOARDS: BoardDef[] = [
  { name: "GIFT-Eval", field: "83 entries", rivals: ["t0-gamma", "Falcon-2.0", "Lingjiang2.0", "TimesFM-3"] },
  { name: "TIME", field: "35 entries", rivals: ["t0-gamma", "QiYao-M", "TimesFM-3", "Toto-2.0-2.5B"] },
  { name: "fev-bench", field: "37 entries", rivals: ["t0-gamma", "TimesFM-3", "Chronos-2", "Lingjiang2.0"] },
];

const ROW_H = 66;

const Board: React.FC<{
  def: BoardDef;
  at: number;
  nameAt: number;
  leadAt: number;
  crownAt?: number;
  doubtAt?: number;
  width: number;
}> = ({ def, at, nameAt, leadAt, crownAt, doubtAt, width }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const named = interpolate(frame, [nameAt, nameAt + 10], [0, 1], clamp);
  const push = interpolate(frame, [leadAt, leadAt + 16], [0, 1], { ...clamp, easing: EASE_IO });
  const lead = interpolate(frame, [leadAt + 4, leadAt + 18], [0, 1], { ...clamp, easing: EASE });
  const crowned = crownAt !== undefined && frame >= crownAt;

  return (
    <div
      style={{
        width,
        padding: "30px 30px 26px",
        borderRadius: 22,
        background: "linear-gradient(160deg, rgba(42,50,58,0.92), rgba(26,30,35,0.88))",
        border: `1px solid ${crowned ? C.neon + "aa" : C.teal + "55"}`,
        boxShadow: crowned ? `0 0 50px ${C.neon}22, 0 24px 60px rgba(0,0,0,0.5)` : "0 24px 60px rgba(0,0,0,0.45)",
        opacity: enter,
        translate: `0 ${(1 - enter) * 30}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 22 }}>
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 42,
            color: named > 0.5 ? C.white : C.gray,
            textShadow: named > 0.5 ? `0 0 ${18 * (1 - named) + 6}px ${C.neon}55` : "none",
          }}
        >
          {def.name}
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>{def.field}</span>
      </div>

      <div style={{ position: "relative", height: ROW_H * 5 }}>
        {[1, 2, 3, 4, 5].map((r) => (
          <div
            key={r}
            style={{
              position: "absolute",
              left: 0,
              top: (r - 1) * ROW_H,
              height: ROW_H - 10,
              width: 40,
              display: "flex",
              alignItems: "center",
              fontFamily: F.mono,
              fontSize: 24,
              color: r === 1 ? C.neon : C.gray,
            }}
          >
            {r}
          </div>
        ))}

        {def.rivals.map((name, i) => (
          <div
            key={name}
            style={{
              position: "absolute",
              left: 48,
              right: 0,
              top: (i + push) * ROW_H,
              height: ROW_H - 10,
              borderRadius: 10,
              background: C.panelSoft,
              display: "flex",
              alignItems: "center",
              paddingLeft: 18,
              fontFamily: F.regular,
              fontSize: 26,
              color: C.gray,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            {name}
          </div>
        ))}

        <div
          style={{
            position: "absolute",
            left: 48,
            right: 0,
            top: 0,
            height: ROW_H - 10,
            borderRadius: 10,
            background: `${C.neon}22`,
            border: `1.5px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.5),
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 12px 0 18px",
            opacity: lead,
            translate: `0 ${(1 - lead) * -18}px`,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white, whiteSpace: "nowrap" }}>
            Timestral <span style={{ color: C.neon }}>209M</span>
          </span>
          {crownAt !== undefined ? <Crown size={40} at={crownAt} doubtAt={doubtAt} /> : null}
        </div>
      </div>
    </div>
  );
};

/**
 * The three public forecasting leaderboards side by side. Before `leadAt`
 * the runner-up sits on top; on `leadAt` Timestral drops into first place on
 * every board and pushes the field down one slot.
 */
export const Boards: React.FC<{
  delay?: number;
  stagger?: number;
  nameAt?: number[];
  leadAt: number;
  leadStagger?: number;
  crownAt?: number;
  doubtAt?: number;
  boardWidth?: number;
  style?: React.CSSProperties;
}> = ({ delay = 0, stagger = 6, nameAt, leadAt, leadStagger = 5, crownAt, doubtAt, boardWidth = 500, style }) => (
  <div style={{ display: "flex", gap: 44, alignItems: "flex-start", ...style }}>
    {BOARDS.map((b, i) => (
      <Board
        key={b.name}
        def={b}
        at={delay + i * stagger}
        nameAt={nameAt?.[i] ?? delay + i * stagger}
        leadAt={leadAt + i * leadStagger}
        crownAt={crownAt}
        doubtAt={doubtAt === undefined ? undefined : doubtAt + i * 4}
        width={boardWidth}
      />
    ))}
  </div>
);
