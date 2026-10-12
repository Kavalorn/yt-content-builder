import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "../../shared/theme";

export type FileRow = {
  label: string;
  sub?: string;
  /** Size in the same unit as `unit`. */
  size: number;
  display: string;
  accent: string;
  at?: number;
};

/** One file glyph — a page with a folded corner. `fill` 0…1 crops it from the right. */
export const FileGlyph: React.FC<{
  w: number;
  h: number;
  color: string;
  fill?: number;
  label?: string;
}> = ({ w, h, color, fill = 1, label }) => {
  const c = w * 0.26;
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ overflow: "visible", clipPath: `inset(-20px ${(1 - fill) * 100}% -20px -20px)` }}
    >
      <path
        d={`M2 2 H${w - c} L${w - 2} ${c} V${h - 2} H2 Z`}
        fill={`${color}22`}
        stroke={color}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path d={`M${w - c} 2 V${c} H${w - 2}`} fill="none" stroke={color} strokeWidth={2.5} />
      {[0.5, 0.62, 0.74].map((y, i) => (
        <rect
          key={y}
          x={w * 0.2}
          y={h * y}
          width={w * (i === 2 ? 0.36 : 0.6)}
          height={4}
          rx={2}
          fill={color}
          opacity={0.55}
        />
      ))}
      {label ? (
        <text
          x={w / 2}
          y={h * 0.36}
          textAnchor="middle"
          fontFamily={F.mono}
          fontSize={w * 0.17}
          fill={color}
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
};

/**
 * "Almost nine times bigger", counted in files: the small model is one glyph,
 * the large one is the same glyph laid down as many times as it fits — the
 * last one cropped to the fraction left over. The comparison is the number of
 * small files, so the 8.6 is something the viewer watches pile up.
 */
export const FileStack: React.FC<{
  rows: FileRow[];
  unit: number;
  glyph?: number;
  every?: number;
  labelWidth?: number;
  delay?: number;
  stagger?: number;
}> = ({ rows, unit, glyph = 104, every = 4, labelWidth = 330, delay = 0, stagger = 20 }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const h = glyph * 1.3;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 48 }}>
      {rows.map((r, i) => {
        const at = r.at ?? delay + i * stagger;
        const rowP = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const units = r.size / unit;
        const n = Math.ceil(units);
        const landed = Math.min(units, Math.max(0, (frame - at) / every));

        return (
          <div
            key={r.label}
            style={{
              display: "flex",
              alignItems: "center",
              opacity: rowP,
              translate: `0px ${(1 - rowP) * 16}px`,
            }}
          >
            <div style={{ width: labelWidth, paddingRight: 34, boxSizing: "border-box", textAlign: "right" }}>
              <div style={{ fontFamily: F.bold, fontSize: 44, color: r.accent }}>{r.label}</div>
              {r.sub ? (
                <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 6 }}>
                  {r.sub}
                </div>
              ) : null}
            </div>
            <div style={{ display: "flex", gap: 14 }}>
              {Array.from({ length: n }, (_, k) => {
                const p = interpolate(landed, [k, k + 1], [0, 1], clamp);
                const fill = Math.min(1, units - k);
                return (
                  <div
                    key={k}
                    style={{
                      opacity: p > 0 ? 1 : 0,
                      translate: `0px ${(1 - p) * -30}px`,
                    }}
                  >
                    <FileGlyph w={glyph} h={h} color={r.accent} fill={fill} />
                  </div>
                );
              })}
            </div>
            <div
              style={{
                marginLeft: 34,
                fontFamily: F.display,
                fontSize: 52,
                color: C.white,
                textShadow: textGlow(r.accent, 0.6),
                whiteSpace: "nowrap",
                opacity: interpolate(landed, [units * 0.6, units], [0, 1], clamp),
              }}
            >
              {r.display}
            </div>
          </div>
        );
      })}
    </div>
  );
};
