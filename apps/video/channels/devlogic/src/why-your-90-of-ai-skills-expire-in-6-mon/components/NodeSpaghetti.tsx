import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";

const NODES = [
  { label: "Load model", x: 0.08, y: 0.18 },
  { label: "LoRA stack", x: 0.3, y: 0.08 },
  { label: "ControlNet", x: 0.1, y: 0.62 },
  { label: "Negative prompt", x: 0.33, y: 0.45 },
  { label: "Sampler", x: 0.55, y: 0.2 },
  { label: "Extra-finger fix", x: 0.52, y: 0.72, hot: true },
  { label: "Face fix", x: 0.33, y: 0.92 },
  { label: "Upscaler", x: 0.76, y: 0.08 },
  { label: "VAE decode", x: 0.74, y: 0.5 },
  { label: "Frame stitcher", x: 0.9, y: 0.78, hot: true },
  { label: "Frame interp.", x: 0.93, y: 0.3 },
  { label: "Save", x: 0.72, y: 0.95 },
];

// Deliberately crossing: long back-links are what makes these graphs a knot.
const WIRES: [number, number][] = [
  [0, 4], [1, 4], [2, 4], [3, 4], [0, 8], [4, 5], [5, 8], [6, 5], [2, 6],
  [8, 7], [7, 10], [10, 9], [8, 9], [1, 6], [3, 11], [9, 11], [0, 5], [6, 10], [2, 7],
];
const WIRE_COLORS = [C.teal, C.gray, C.neon, C.qwen, C.teal, C.gray];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const NW = 230;
const NH = 66;

/**
 * A node-based generation graph at its most tangled — checkpoints, LoRAs,
 * hand fixes, frame stitchers, wires crossing everywhere — and the moment the
 * next generation of models makes all of it one box (`collapseAt`): every
 * node slides into the centre and the result node is left alone.
 */
export const NodeSpaghetti: React.FC<{
  revealAt: number;
  revealEvery?: number;
  hotAt?: number;
  collapseAt: number;
  resultLabel?: string;
  resultSub?: string;
  width?: number;
  height?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  revealAt,
  revealEvery = 6,
  hotAt,
  collapseAt,
  resultLabel = "Generate",
  resultSub = "built in",
  width = 1600,
  height = 620,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();
  const at = (i: number) => revealAt + i * revealEvery;
  const pos = NODES.map((n) => ({ x: n.x * width, y: n.y * height }));
  const cx = width / 2;
  const cy = height / 2;
  const col = interpolate(frame, [collapseAt, collapseAt + 26], [0, 1], { ...clamp, easing: EASE_IO });
  const result = interpolate(frame, [collapseAt + 20, collapseAt + 36], [0, 1], { ...clamp, easing: EASE });
  const hot = hotAt === undefined ? 0 : interpolate(frame, [hotAt, hotAt + 10], [0, 1], clamp);

  const p = (i: number) => ({
    x: pos[i].x + (cx - pos[i].x) * col,
    y: pos[i].y + (cy - pos[i].y) * col,
  });

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: 1 - col }}>
        {WIRES.map(([a, b], i) => {
          const t = interpolate(frame, [Math.max(at(a), at(b)) + 3, Math.max(at(a), at(b)) + 15], [0, 1], { ...clamp, easing: EASE });
          const A = p(a);
          const B = p(b);
          const x1 = A.x + NW / 2;
          const x2 = B.x - NW / 2;
          const d = `M ${x1} ${A.y} C ${x1 + 220} ${A.y}, ${x2 - 220} ${B.y}, ${x2} ${B.y}`;
          return (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={WIRE_COLORS[i % WIRE_COLORS.length]}
              strokeWidth={3}
              strokeOpacity={0.75}
              pathLength={1}
              strokeDasharray={`${t} 1`}
            />
          );
        })}
      </svg>

      {NODES.map((n, i) => {
        const t = interpolate(frame, [at(i), at(i) + 10], [0, 1], { ...clamp, easing: EASE });
        const isHot = n.hot === true && hot > 0;
        const q = p(i);
        return (
          <div
            key={n.label}
            style={{
              position: "absolute",
              left: q.x - NW / 2,
              top: q.y - NH / 2,
              width: NW,
              height: NH,
              borderRadius: 12,
              background: `linear-gradient(180deg, ${C.panel}, ${C.bg})`,
              border: `2px solid ${isHot ? C.danger : `${C.gray}55`}`,
              boxShadow: isHot ? glow(C.danger, hot) : "0 10px 24px rgba(0,0,0,0.5)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "0 16px",
              opacity: t * (1 - col),
              translate: `0px ${(1 - t) * 14}px`,
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 23, color: isHot ? C.danger : C.white, whiteSpace: "nowrap" }}>{n.label}</div>
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              {[0, 1, 2].map((k) => (
                <div key={k} style={{ height: 5, flex: k === 0 ? 2 : 1, borderRadius: 3, background: `${C.gray}44` }} />
              ))}
            </div>
          </div>
        );
      })}

      {result > 0 ? (
        <div
          style={{
            position: "absolute",
            left: cx - 220,
            top: cy - 70,
            width: 440,
            height: 140,
            borderRadius: 24,
            background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
            border: `3px solid ${accent}`,
            boxShadow: glow(accent, 1.2),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            opacity: result,
            translate: `0px ${(1 - result) * 20}px`,
          }}
        >
          <Icon name="sparkle" size={56} color={accent} />
          <div>
            <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white, lineHeight: 1 }}>{resultLabel}</div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: accent, marginTop: 6, textShadow: textGlow(accent, 0.6) }}>{resultSub}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
