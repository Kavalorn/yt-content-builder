/**
 * Постійний фон каналу (кл. 15 Конституції): глибоке чорнильне тло з віньєтом
 * та ледь видимим «лабіринтом» — концентричними кільцями з проломами, що
 * «дихають» за прозорістю. Не змінюється між відео; сцени складаються над ним.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { GOLD, INK } from "./theme";

/**
 * Концентричні кільця-«лабіринт»: проломи в різні боки, дух магістралі каналу.
 * Експортується: лабіринт — лейтмотив каналу, сцени ставлять його в кадр.
 * `gapSeed` зсуває проломи, маючи «лабіринт перемальовується» між варіантами.
 */
export const MazeRings: React.FC<{ size: number; color: string; opacity: number; gapSeed?: number }> = ({
  size,
  color,
  opacity,
  gapSeed = 0,
}) => {
  const rings = [0.98, 0.82, 0.66, 0.5, 0.34];
  // кожне кільце — квадрат зі зрізаними кутами з проломом у своєму боці
  const gap = 0.34; // частка арки, що «відкрита»
  const sides = ["top", "right", "bottom", "left"] as const;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity, overflow: "visible" }}>
      {rings.map((r, i) => {
        const half = (r * 100) / 2;
        const c = 50;
        const s = half;
        // квадрат, але пропуск ~gap у кванті сторони, що залежить від i
        const side = sides[(i + gapSeed) % 4];
        const len = s * 2;
        const dash = [len * (1 - gap), len * gap, len, len];
        // старт дашу повертає пролом на свою сторону
        const offset = {
          top: 0,
          right: len,
          bottom: len * 2,
          left: len * 3,
        }[side];
        return (
          <rect
            key={i}
            x={c - s}
            y={c - s}
            width={s * 2}
            height={s * 2}
            fill="none"
            stroke={color}
            strokeWidth={0.5}
            strokeDasharray={dash.join(" ")}
            strokeDashoffset={-(offset + len * 0.18)}
            opacity={0.85 - i * 0.12}
          />
        );
      })}
    </svg>
  );
};

export const ChannelBackground: React.FC = () => {
  const frame = useCurrentFrame();
  // повільне «дихання» декора — лише прозорість, без руху (кл. 5)
  const breath = 0.055 + 0.025 * Math.sin((frame / 240) * Math.PI * 2);
  return (
    <AbsoluteFill style={{ backgroundColor: INK }}>
      {/* віньєт + м'яке світло зверху */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(120% 90% at 50% 8%, rgba(239,228,203,0.075) 0%, rgba(34,27,18,0) 55%), radial-gradient(140% 120% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)",
        }}
      />
      {/* ледь читабельний лабіринт праворуч, похилений */}
      <div
        style={{
          position: "absolute",
          right: -140,
          top: 120,
          transform: "rotate(8deg)",
        }}
      >
        <MazeRings size={760} color={GOLD} opacity={breath} />
      </div>
      {/* другий, ледь помітний, ліворуч низом */}
      <div style={{ position: "absolute", left: -180, bottom: -160, transform: "rotate(-6deg)" }}>
        <MazeRings size={620} color="rgba(239,228,203,1)" opacity={breath * 0.6} />
      </div>
      {/* тінтага «старого паперу»: дуже м'які плями на тлі */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(600px 400px at 18% 82%, rgba(168,80,47,0.05), rgba(0,0,0,0) 70%), radial-gradient(700px 500px at 82% 20%, rgba(163,130,62,0.05), rgba(0,0,0,0) 70%)",
        }}
      />
    </AbsoluteFill>
  );
};
