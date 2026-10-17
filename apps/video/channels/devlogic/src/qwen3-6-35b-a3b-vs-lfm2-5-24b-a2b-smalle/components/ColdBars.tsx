import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, mixHex, textGlow } from "../../shared/theme";

type Column = { value: number; color: string; tag: string; tagSub?: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The cold-open picture: two columns on one scale, one towering over the
 * other, both neutral grey until `tagAt` — then each takes its owner's colour
 * and the tag under it says which is the smaller model. The numbers land
 * first and the owners second, which is the order the narration gives them.
 */
export const ColdBars: React.FC<{
  left: Column;
  right: Column;
  max: number;
  height?: number;
  barWidth?: number;
  growAt?: number;
  label?: string;
  labelAt?: number;
  ratio?: string;
  ratioAt?: number;
  tagAt?: number;
}> = ({
  left,
  right,
  max,
  height = 560,
  barWidth = 300,
  growAt = 0,
  label,
  labelAt = 0,
  ratio,
  ratioAt = 60,
  tagAt = 90,
}) => {
  const frame = useCurrentFrame();
  const own = interpolate(frame, [tagAt, tagAt + 16], [0, 1], { ...clamp, easing: EASE });
  const labelP = interpolate(frame, [labelAt, labelAt + 14], [0, 1], { ...clamp, easing: EASE });
  const ratioP = interpolate(frame, [ratioAt, ratioAt + 16], [0, 1], { ...clamp, easing: EASE });
  const gapX = 220;
  const total = barWidth * 2 + gapX;
  const hOf = (v: number) => (v / max) * height;
  const hi = Math.max(left.value, right.value);
  const lo = Math.min(left.value, right.value);

  const col = (c: Column, i: number) => {
    const at = growAt + i * 6;
    const g = interpolate(frame, [at, at + 34], [0, 1], { ...clamp, easing: EASE });
    const tint = mixHex(C.gray, c.color, own);
    const h = hOf(c.value);
    const shown = c.value * g;
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: i * (barWidth + gapX),
          bottom: 0,
          width: barWidth,
          height: height + 170,
        }}
      >
        <div
          style={{
            position: "absolute",
            bottom: h * g + 22,
            width: "100%",
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 118,
            letterSpacing: -2,
            color: own > 0.5 ? c.color : C.white,
            textShadow: own > 0.5 ? textGlow(c.color, 1.1) : "none",
            fontVariantNumeric: "tabular-nums",
            opacity: interpolate(g, [0, 0.15], [0, 1], clamp),
          }}
        >
          {shown.toFixed(2)}
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 0,
            width: "100%",
            height: h,
            borderRadius: "16px 16px 4px 4px",
            background: `linear-gradient(180deg, ${tint}, ${tint}33)`,
            border: `1.5px solid ${tint}`,
            boxShadow: glow(tint, 0.4 + own * 0.8),
            transformOrigin: "bottom center",
            scale: `1 ${g}`,
          }}
        />
      </div>
    );
  };

  const tag = (c: Column, i: number) => (
    <div
      key={i}
      style={{
        position: "absolute",
        left: i * (barWidth + gapX) - 60,
        width: barWidth + 120,
        top: 30,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        opacity: own,
        translate: `0 ${(1 - own) * 18}px`,
      }}
    >
      <div
        style={{
          padding: "10px 26px",
          borderRadius: 999,
          border: `1.5px solid ${c.color}`,
          background: `${c.color}1c`,
          fontFamily: F.bold,
          fontSize: 34,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: c.color,
          whiteSpace: "nowrap",
          boxShadow: glow(c.color, 0.5),
        }}
      >
        {c.tag}
      </div>
      {c.tagSub ? (
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>{c.tagSub}</div>
      ) : null}
    </div>
  );

  return (
    <div style={{ position: "relative", width: total, height: height + 340 }}>
      {label ? (
        <div
          style={{
            position: "absolute",
            top: -40,
            left: -200,
            right: -200,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 34,
            letterSpacing: 8,
            textTransform: "uppercase",
            color: C.gray,
            opacity: labelP,
            translate: `0 ${(1 - labelP) * 12}px`,
          }}
        >
          {label}
        </div>
      ) : null}

      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: height + 170 }}>
        {col(left, 0)}
        {col(right, 1)}
        <div
          style={{
            position: "absolute",
            left: -60,
            right: -60,
            bottom: -2,
            height: 2,
            background: `${C.gray}66`,
          }}
        />
        {ratio ? (
          <div
            style={{
              position: "absolute",
              left: total / 2 - 50,
              width: 100,
              bottom: hOf(lo),
              height: hOf(hi) - hOf(lo),
              opacity: ratioP,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderTop: `2px dashed ${C.white}aa`,
                borderBottom: `2px dashed ${C.white}aa`,
                transformOrigin: "center",
                scale: `${ratioP} 1`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 0,
                bottom: 0,
                width: 2,
                background: C.white,
                transformOrigin: "bottom center",
                scale: `1 ${ratioP}`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                translate: "-50% -50%",
                padding: "12px 26px",
                borderRadius: 14,
                background: C.bgDeep,
                border: `1.5px solid ${C.white}`,
                fontFamily: F.bold,
                fontSize: 64,
                color: C.white,
                whiteSpace: "nowrap",
              }}
            >
              {ratio}
            </div>
          </div>
        ) : null}
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: height + 170 }}>
        {tag(left, 0)}
        {tag(right, 1)}
      </div>
    </div>
  );
};
