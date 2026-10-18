import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const W = 560;
const BOX_W = 340;
const BOX_H = 300;
const LAYERS = 6;

const InputChip: React.FC<{ icon: IconName; label: string; color: string; style: React.CSSProperties }> = ({
  icon,
  label,
  color,
  style,
}) => (
  <div
    style={{
      position: "absolute",
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "12px 20px",
      borderRadius: 14,
      background: C.bgDeep,
      border: `2px solid ${color}`,
      fontFamily: F.bold,
      fontSize: 26,
      color,
      ...style,
    }}
  >
    <Icon name={icon} size={30} color={color} />
    {label}
  </div>
);

/**
 * Where vision enters a model. `joint`: image and text streams meet at the
 * base of one stack and go through every layer together — trained together
 * from the first step. `bolted`: a text model with a separate vision block
 * fixed to its side afterwards, joined by a dashed seam.
 */
export const VisionJoin: React.FC<{
  mode: "joint" | "bolted";
  title: React.ReactNode;
  tag: string;
  at: number;
  accent?: string;
  dim?: boolean;
}> = ({ mode, title, tag, at, accent = C.neon, dim = false }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const flow = interpolate(frame, [at + 10, at + 34], [0, 1], { ...clamp, easing: EASE });
  const joint = mode === "joint";
  const boxX = joint ? (W - BOX_W) / 2 : 40;
  const boxY = 80;
  const baseY = boxY + BOX_H;
  const textColor = accent;
  const imageColor = joint ? accent : C.qwen;
  const H = 640;

  return (
    <div style={{ position: "relative", width: W, height: H, opacity: p * (dim ? 0.7 : 1), translate: `0px ${(1 - p) * 40}px` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, display: "flex", justifyContent: "center" }}>
        {title}
      </div>

      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* layer stack */}
        {Array.from({ length: LAYERS }, (_, i) => {
          const h = BOX_H / LAYERS;
          const lit = joint ? interpolate(flow, [(LAYERS - 1 - i) / LAYERS, (LAYERS - i) / LAYERS], [0, 1], clamp) : 0;
          return (
            <rect
              key={i}
              x={boxX}
              y={boxY + i * h + 4}
              width={BOX_W}
              height={h - 8}
              rx={10}
              fill={joint ? accent : C.teal}
              fillOpacity={joint ? 0.12 + lit * 0.28 : 0.22}
              stroke={joint ? accent : C.teal}
              strokeOpacity={0.6}
              strokeWidth={2}
            />
          );
        })}

        {joint ? (
          <>
            <path
              d={`M ${W / 2 - 150} ${baseY + 150} C ${W / 2 - 150} ${baseY + 60}, ${W / 2} ${baseY + 80}, ${W / 2} ${baseY + 6}`}
              fill="none"
              stroke={imageColor}
              strokeWidth={5}
              strokeDasharray="400"
              strokeDashoffset={400 * (1 - flow)}
              style={{ filter: `drop-shadow(0 0 6px ${imageColor})` }}
            />
            <path
              d={`M ${W / 2 + 150} ${baseY + 150} C ${W / 2 + 150} ${baseY + 60}, ${W / 2} ${baseY + 80}, ${W / 2} ${baseY + 6}`}
              fill="none"
              stroke={textColor}
              strokeWidth={5}
              strokeDasharray="400"
              strokeDashoffset={400 * (1 - flow)}
              style={{ filter: `drop-shadow(0 0 6px ${textColor})` }}
            />
          </>
        ) : (
          <>
            {/* text enters the base of the text model */}
            <line
              x1={boxX + BOX_W / 2}
              x2={boxX + BOX_W / 2}
              y1={baseY + 130}
              y2={baseY + 6}
              stroke={C.teal}
              strokeWidth={5}
              strokeDasharray="200"
              strokeDashoffset={200 * (1 - flow)}
            />
            {/* the vision block, fixed to the side later */}
            <rect
              x={boxX + BOX_W + 40}
              y={boxY + BOX_H / 2 - 50}
              width={120}
              height={100}
              rx={14}
              fill={C.qwen}
              fillOpacity={0.16}
              stroke={C.qwen}
              strokeWidth={2}
              opacity={flow}
            />
            <line
              x1={boxX + BOX_W + 2}
              x2={boxX + BOX_W + 40}
              y1={boxY + BOX_H / 2}
              y2={boxY + BOX_H / 2}
              stroke={C.qwen}
              strokeWidth={4}
              strokeDasharray="6 8"
              opacity={flow}
            />
            <line
              x1={boxX + BOX_W + 100}
              x2={boxX + BOX_W + 100}
              y1={baseY + 130}
              y2={boxY + BOX_H / 2 + 52}
              stroke={C.qwen}
              strokeWidth={5}
              strokeDasharray="300"
              strokeDashoffset={300 * (1 - flow)}
            />
          </>
        )}
      </svg>

      {joint ? (
        <>
          <InputChip icon="image" label="Image" color={imageColor} style={{ left: W / 2 - 230, top: baseY + 150 }} />
          <InputChip icon="file" label="Text" color={textColor} style={{ left: W / 2 + 80, top: baseY + 150 }} />
        </>
      ) : (
        <>
          <InputChip icon="file" label="Text" color={C.teal} style={{ left: boxX + BOX_W / 2 - 75, top: baseY + 130 }} />
          <InputChip icon="image" label="Image" color={C.qwen} style={{ left: boxX + BOX_W + 30, top: baseY + 130 }} />
          <div
            style={{
              position: "absolute",
              left: boxX + BOX_W + 40,
              top: boxY + BOX_H / 2 - 50,
              width: 120,
              height: 100,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: flow,
            }}
          >
            <Icon name="eye" size={50} color={C.qwen} />
          </div>
        </>
      )}

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          display: "flex",
          justifyContent: "center",
          opacity: flow,
        }}
      >
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: joint ? accent : C.qwen,
            padding: "10px 20px",
            borderRadius: 12,
            border: `1px solid ${joint ? accent : C.qwen}66`,
            boxShadow: joint ? glow(accent, 0.3) : "none",
          }}
        >
          {tag}
        </span>
      </div>
    </div>
  );
};
