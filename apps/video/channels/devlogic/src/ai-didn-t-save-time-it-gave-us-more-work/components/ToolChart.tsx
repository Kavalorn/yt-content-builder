import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F, glow } from "../../shared/theme";
import { ramp, Tag } from "./kit";

const LEVELS = [0.42, 0.6, 0.78];

/**
 * BCG's toolchain finding: self-reported productivity climbing with one, two
 * and three AI tools, and the 4+ bar rising with them before it drops on
 * `cliffAt`. The survey publishes the shape, not the figures, so the y axis
 * carries no numbers. `capAt` draws the "three tools" ceiling the last act
 * puts on it.
 */
export const ToolChart: React.FC<{
  at: number;
  cliffAt: number;
  capAt?: number;
  width?: number;
  height?: number;
}> = ({ at, cliffAt, capAt, width = 1300, height = 620 }) => {
  const frame = useCurrentFrame();
  const cliff = ramp(frame, cliffAt, 14);
  const lift4 = ramp(frame, at + 34, 20);
  const h4 = 0.9 * lift4 * (1 - cliff) + 0.2 * cliff;
  const bars = [...LEVELS, h4];
  const cap = capAt !== undefined ? ramp(frame, capAt, 18) : 0;
  const barW = 210;
  const gap = (width - 120 - barW * 4) / 3;

  return (
    <div style={{ position: "relative", width, height: height + 150 }}>
      <Tag size={22} style={{ position: "absolute", left: 0, top: 0, opacity: ramp(frame, at, 12) }}>
        self-reported productivity
      </Tag>
      <div style={{ position: "absolute", left: 60, top: 60, width: 3, height, background: `${C.gray}66` }} />
      <div style={{ position: "absolute", left: 60, top: 60 + height, width: width - 60, height: 3, background: `${C.gray}66` }} />
      {bars.map((v, i) => {
        const g = i < 3 ? ramp(frame, at + 6 + i * 9, 20) : 1;
        const bad = i === 3 && cliff > 0.3;
        const x = 120 + i * (barW + gap);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: x,
                top: 60 + height - v * g * height,
                width: barW,
                height: v * g * height,
                borderRadius: "14px 14px 0 0",
                background: bad ? C.danger : i === 3 ? C.white : C.neon,
                boxShadow: glow(bad ? C.danger : C.neon, 0.6),
                opacity: i === 3 ? Math.min(1, lift4 * 2) * (1 - cap * 0.5) : 1,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: x,
                width: barW,
                top: 60 + height + 22,
                textAlign: "center",
                fontFamily: F.display,
                fontSize: 52,
                color: bad ? C.danger : C.white,
                opacity: ramp(frame, at + 4, 10),
              }}
            >
              {i === 3 ? "4+" : i + 1}
            </div>
          </React.Fragment>
        );
      })}
      <Tag size={20} style={{ position: "absolute", left: 0, right: 0, textAlign: "center", top: height + 150, opacity: ramp(frame, at + 4, 10) }}>
        AI tools used at once
      </Tag>
      {capAt !== undefined ? (
        <div
          style={{
            position: "absolute",
            left: 120 + 3 * (barW + gap) - gap / 2 - 3,
            top: 30,
            width: 6,
            height: height + 60,
            borderRadius: 3,
            background: C.white,
            boxShadow: glow(C.white, 0.8),
            opacity: cap,
            scale: `1 ${cap}`,
            transformOrigin: "bottom center",
          }}
        >
          <div style={{ position: "absolute", top: -44, left: -100, width: 206, textAlign: "center", fontFamily: F.bold, fontSize: 28, color: C.white }}>
            stop at 3
          </div>
        </div>
      ) : null}
    </div>
  );
};
