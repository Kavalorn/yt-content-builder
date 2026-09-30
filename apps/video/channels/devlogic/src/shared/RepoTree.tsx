import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type RepoNode = { name: string; depth: number; dir?: boolean };

/**
 * A real codebase as its file tree, and an agent finding its way through it:
 * a cursor walks `path` row by row, every file it has opened keeps a mark,
 * and the rest of the tree stays there, unread.
 *
 * `CodeBlock` and `Terminal` show one file or one session — the unit of a
 * toy task. The claim about agentic coding benchmarks and real work is the
 * opposite: most of the job is navigating code somebody else wrote, so the
 * picture has to be the repository, with the agent's route through it as the
 * only thing lit. The cursor moves on the vertical axis only.
 */
export const RepoTree: React.FC<{
  nodes: RepoNode[];
  /** Row indices the agent opens, in order. */
  path?: number[];
  pathAt?: number;
  pathEvery?: number;
  /** Repository name in the title bar. */
  title?: string;
  /** Mono tag at the right of the title bar — "agent". */
  agentLabel?: string;
  width?: number;
  rowHeight?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  nodes,
  path = [],
  pathAt = 30,
  pathEvery = 14,
  title = "repo",
  agentLabel,
  width = 760,
  rowHeight = 40,
  accent = C.neon,
  delay = 0,
  stagger = 2,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  // Cursor position: eases row to row along the path.
  let cursorRow = path[0] ?? 0;
  let step = -1;
  for (let k = 0; k < path.length; k++) {
    const t = pathAt + k * pathEvery;
    if (frame < t) break;
    step = k;
    const prev = k === 0 ? path[0] : path[k - 1];
    const p = interpolate(frame, [t, t + Math.max(1, Math.min(10, pathEvery - 1))], [0, 1], { ...clamp, easing: EASE });
    cursorRow = prev + (path[k] - prev) * p;
  }
  const visited = new Set(path.slice(0, step + 1));
  const current = step >= 0 ? path[step] : -1;
  const cursorP = interpolate(frame, [pathAt - 8, pathAt], [0, 1], clamp);

  return (
    <div
      style={{
        width,
        borderRadius: 18,
        border: `1px solid ${accent}44`,
        background: `linear-gradient(180deg, ${C.panel}ee, ${C.bgDeep}ee)`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.45), ${glow(accent, 0.25)}`,
        overflow: "hidden",
        opacity: headP,
        translate: `0 ${(1 - headP) * 24}px`,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "16px 22px",
          borderBottom: `1px solid ${C.gray}22`,
          background: `${C.bgDeep}aa`,
        }}
      >
        {["#FF6B6B", "#FFB23F", C.neon].map((c) => (
          <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c, opacity: 0.7 }} />
        ))}
        <span style={{ marginLeft: 12, fontFamily: F.mono, fontSize: 22, color: C.gray }}>{title}</span>
        {agentLabel ? (
          <span
            style={{
              marginLeft: "auto",
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: accent,
              padding: "4px 12px",
              borderRadius: 999,
              border: `1px solid ${accent}66`,
              opacity: cursorP,
            }}
          >
            {agentLabel}
          </span>
        ) : null}
      </div>

      <div style={{ position: "relative", padding: "12px 0" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 12 + cursorRow * rowHeight,
            height: rowHeight,
            background: `${accent}1f`,
            borderLeft: `4px solid ${accent}`,
            boxShadow: glow(accent, 0.4),
            opacity: cursorP,
          }}
        />
        {nodes.map((n, i) => {
          const at = delay + 6 + i * stagger;
          const p = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
          const seen = visited.has(i);
          const isCur = current === i;
          return (
            <div
              key={`${n.name}-${i}`}
              style={{
                position: "relative",
                height: rowHeight,
                display: "flex",
                alignItems: "center",
                gap: 12,
                paddingLeft: 26 + n.depth * 30,
                paddingRight: 22,
                opacity: p,
                fontFamily: F.mono,
                fontSize: rowHeight * 0.52,
                color: isCur ? C.white : seen ? accent : n.dir ? C.gray : `${C.gray}bb`,
              }}
            >
              <span style={{ width: 18, color: n.dir ? C.teal : `${C.gray}88` }}>{n.dir ? "▸" : "·"}</span>
              <span style={{ whiteSpace: "nowrap" }}>{n.dir ? `${n.name}/` : n.name}</span>
              {seen ? (
                <span
                  style={{
                    marginLeft: "auto",
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    background: accent,
                    boxShadow: glow(accent, 0.8),
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
