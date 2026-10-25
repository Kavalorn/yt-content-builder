import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

/**
 * The use-after-free, as a long-lived worker and the memory of a request it
 * already served: the worker keeps a pointer into that request's data, the
 * data is freed on a fatal error but the pointer stays, and the next request
 * follows the dangling pointer into freed memory. The core picture of bug two.
 */
export const UseAfterFree: React.FC<{
  serveAt: number;
  fatalAt: number;
  danglingAt: number;
  reuseAt: number;
}> = ({ serveAt, fatalAt, danglingAt, reuseAt }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const W = 1200;
  const H = 360;
  const cy = 180;

  const serveA = interpolate(frame, [serveAt, serveAt + 20], [0, 1], { ...clamp, easing: EASE });
  const freed = interpolate(frame, [fatalAt, fatalAt + 16], [0, 1], { ...clamp, easing: EASE });
  const dangling = interpolate(frame, [danglingAt, danglingAt + 16], [0, 1], { ...clamp, easing: EASE });
  const reuse = interpolate(frame, [reuseAt, reuseAt + 20], [0, 1], { ...clamp, easing: EASE });
  const crash = interpolate(frame, [reuseAt + 14, reuseAt + 28], [0, 1], { ...clamp, easing: EASE });

  // pointer colour walks neon → red once the block is freed
  const ptrRed = Math.max(freed, dangling);
  const ptrColor = ptrRed > 0.3 ? C.danger : C.neon;

  const reqX = (t: number) => interpolate(t, [0, 1], [-120, 60]);

  return (
    <div style={{ position: "relative", width: W, height: H }}>
      {/* incoming request A */}
      {serveA > 0 && reuse < 0.5 ? (
        <Chip x={reqX(serveA)} y={cy - 28} label="request A" color={C.neon} opacity={1 - reuse * 2} />
      ) : null}
      {/* incoming request B */}
      {reuse > 0 ? <Chip x={reqX(reuse)} y={cy - 28} label="request B" color={C.white} opacity={1} /> : null}

      {/* worker */}
      <div
        style={{
          position: "absolute",
          left: 200,
          top: cy - 90,
          width: 320,
          height: 180,
          borderRadius: 16,
          border: `2px solid ${crash > 0.3 ? C.danger : C.neon}aa`,
          background: C.panelSoft,
          boxShadow: crash > 0.3 ? glow(C.danger, crash) : glow(C.neon, 0.3),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>PHP worker</div>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 17,
            color: ptrColor,
            border: `1px solid ${ptrColor}88`,
            borderRadius: 8,
            padding: "6px 14px",
          }}
        >
          state → ptr
        </div>
        {crash > 0.3 ? (
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 22,
              letterSpacing: 2,
              color: C.danger,
              textShadow: textGlow(C.danger, crash),
            }}
          >
            CRASH
          </div>
        ) : null}
      </div>

      {/* dangling pointer */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <line
          x1={520}
          y1={cy}
          x2={760}
          y2={cy}
          stroke={ptrColor}
          strokeWidth={3}
          strokeDasharray={dangling > 0.3 ? "8 8" : "0"}
          opacity={serveA}
          style={{ filter: ptrRed > 0.3 ? `drop-shadow(0 0 6px ${C.danger})` : "none" }}
        />
        {serveA > 0 ? (
          <polygon
            points={`760,${cy} 746,${cy - 8} 746,${cy + 8}`}
            fill={ptrColor}
            opacity={serveA}
          />
        ) : null}
      </svg>

      {/* memory block */}
      <div
        style={{
          position: "absolute",
          left: 770,
          top: cy - 70,
          width: 300,
          height: 140,
          borderRadius: 14,
          border: `${freed > 0.3 ? 2 : 1}px ${freed > 0.3 ? "dashed" : "solid"} ${
            ptrRed > 0.3 ? `rgba(255,107,107,${0.4 + ptrRed * 0.6})` : C.neon
          }`,
          background:
            freed > 0.3 ? `rgba(255,107,107,${0.08 * ptrRed})` : `rgba(21,242,214,${0.12 * serveA})`,
          boxShadow: reuse > 0.5 ? glow(C.danger, crash) : "none",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: Math.max(serveA, freed),
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 20, color: freed > 0.3 ? C.danger : C.white }}>
          {freed > 0.3 ? "freed memory" : "request A data"}
        </div>
        {reuse > 0.6 ? (
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 19,
              color: C.danger,
              textShadow: textGlow(C.danger, crash),
            }}
          >
            use-after-free
          </div>
        ) : null}
      </div>
    </div>
  );
};

const Chip: React.FC<{ x: number; y: number; label: string; color: string; opacity: number }> = ({
  x,
  y,
  label,
  color,
  opacity,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      opacity: Math.max(0, opacity),
      width: 140,
      height: 56,
      borderRadius: 10,
      border: `1px solid ${color}aa`,
      background: `${color}18`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: F.mono,
      fontSize: 18,
      color,
    }}
  >
    {label}
  </div>
);
