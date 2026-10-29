import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F, glow } from "../../shared/theme";
import { ramp } from "./kit";

const hash = (i: number, salt: number) => {
  const s = Math.sin(i * 91.7 + salt * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * The Copilot runtime as a floor plan: the core (model clients, MCP, agent,
 * prompts) in the middle with nothing unsafe in it, and every `unsafe` block
 * as a dot on the outer band where Rust meets C, the OS, SQLite and dynamic
 * loading. The claim is where the dots are — so there are no dots anywhere
 * else to compare against.
 */
export const UnsafeMap: React.FC<{
  core: string[];
  sides: [string, string, string, string];
  dots: number;
  dotsAt: number;
  dotsOver?: number;
  coreAt: number;
  width?: number;
  height?: number;
  band?: number;
  dotColor?: string;
}> = ({ core, sides, dots, dotsAt, dotsOver = 60, coreAt, width = 1100, height = 620, band = 58, dotColor = C.qwen }) => {
  const frame = useCurrentFrame();
  const shell = ramp(frame, coreAt - 6, 16);
  const per = 2 * (width + height);

  const pts = Array.from({ length: dots }, (_, i) => {
    // Spread along the perimeter, jittered across the band's depth.
    const d = ((i + hash(i, 1) * 0.8) / dots) * per;
    const depth = 10 + hash(i, 2) * (band - 20);
    let x: number;
    let y: number;
    if (d < width) {
      x = d;
      y = depth;
    } else if (d < width + height) {
      x = width - depth;
      y = d - width;
    } else if (d < 2 * width + height) {
      x = width - (d - width - height);
      y = height - depth;
    } else {
      x = depth;
      y = height - (d - 2 * width - height);
    }
    return { x, y, order: hash(i, 3) };
  });

  const sidePos: React.CSSProperties[] = [
    { left: width / 2, top: -44, translate: "-50% 0px" },
    { left: width + 22, top: height / 2, translate: "0px -50%" },
    { left: width / 2, top: height + 14, translate: "-50% 0px" },
    { left: -22, top: height / 2, translate: "-100% -50%" },
  ];

  return (
    <div style={{ position: "relative", width, height }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 22,
          border: `2px solid ${C.teal}`,
          background: `repeating-linear-gradient(135deg, ${C.teal}22 0 6px, transparent 6px 16px)`,
          opacity: shell,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: band,
          borderRadius: 14,
          background: C.bg,
          border: `1px solid ${C.panel}`,
          opacity: shell,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 22,
          padding: 26,
          boxSizing: "border-box",
        }}
      >
        {core.map((c, i) => {
          const e = ramp(frame, coreAt + i * 6, 12);
          return (
            <div
              key={c}
              style={{
                borderRadius: 12,
                border: `1.5px solid ${C.neon}88`,
                background: "rgba(21,242,214,0.06)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                opacity: e,
              }}
            >
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{c}</div>
              <div style={{ fontFamily: F.mono, fontSize: 18, color: C.neon }}>0 unsafe</div>
            </div>
          );
        })}
      </div>
      {pts.map((p, i) => {
        const e = ramp(frame, dotsAt + p.order * dotsOver, 8);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x - 5,
              top: p.y - 5,
              width: 10,
              height: 10,
              borderRadius: 5,
              background: dotColor,
              boxShadow: glow(dotColor, 0.5),
              opacity: e,
            }}
          />
        );
      })}
      {sides.map((s, i) => (
        <div
          key={s}
          style={{
            position: "absolute",
            ...sidePos[i],
            fontFamily: F.mono,
            fontSize: 22,
            color: dotColor,
            whiteSpace: "nowrap",
            opacity: ramp(frame, dotsAt + 10 + i * 6, 12),
          }}
        >
          {s}
        </div>
      ))}
    </div>
  );
};
