import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";

export type BucketDef = {
  /** Lifespan, shown once the lid is off ("1–3 months"). */
  label: string;
  sub?: string;
  openAt?: number;
};

export const BUCKETS: BucketDef[] = [
  { label: "1–3 months", sub: "Ignore" },
  { label: "2–5 years", sub: "Architecture" },
  { label: "10+ years", sub: "Foundation" },
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Lifespan bar under each bucket, roughly log-proportional to its span.
const SPAN = [0.14, 0.5, 1];

/**
 * The film's map from Act 4 on: three buckets sorted by lifespan, lids on
 * until the narration reaches each one. The bucket being discussed is lit;
 * opened ones that are done with fall back to teal.
 */
export const Buckets: React.FC<{
  buckets?: BucketDef[];
  /** Index of the lit bucket. */
  active?: number | null;
  /** Buckets drawn already open (lid off, label shown) from the first frame. */
  opened?: number[];
  revealAt?: number;
  stagger?: number;
  bucketWidth?: number;
  gap?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({ buckets = BUCKETS, active = null, opened = [], revealAt = 0, stagger = 8, bucketWidth = 400, gap = 90, accent = C.neon, style }) => {
  const frame = useCurrentFrame();
  const bw = bucketWidth;
  const bh = bw * 0.82;

  return (
    <div style={{ display: "flex", gap, alignItems: "flex-end", ...style }}>
      {buckets.map((b, i) => {
        const at = revealAt + i * stagger;
        const t = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const already = opened.includes(i);
        const open = already ? 1 : b.openAt === undefined ? 0 : interpolate(frame, [b.openAt, b.openAt + 16], [0, 1], { ...clamp, easing: EASE_IO });
        const label = already ? 1 : b.openAt === undefined ? 0 : interpolate(frame, [b.openAt + 14, b.openAt + 26], [0, 1], clamp);
        const lit = active === i && open > 0.5;
        const stroke = lit ? accent : open > 0.5 ? C.teal : C.gray;
        const inset = bw * 0.11;
        return (
          <div key={i} style={{ width: bw, opacity: t * (active !== null && active !== i ? 0.45 : 1), translate: `0px ${(1 - t) * 30}px` }}>
            <div style={{ position: "relative", width: bw, height: bh + 70 }}>
              <svg width={bw} height={bh + 70} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
                <path
                  d={`M 8 70 L ${bw - 8} 70 L ${bw - inset} ${bh + 66} L ${inset} ${bh + 66} Z`}
                  fill={lit ? `${accent}14` : C.bgDeep}
                  stroke={stroke}
                  strokeWidth={4}
                  strokeLinejoin="round"
                  style={{ filter: lit ? `drop-shadow(0 0 18px ${accent}88)` : undefined }}
                />
                {[0.35, 0.6].map((k) => (
                  <line
                    key={k}
                    x1={8 + (inset - 8) * k + 6}
                    y1={70 + (bh - 4) * k}
                    x2={bw - 8 - (inset - 8) * k - 6}
                    y2={70 + (bh - 4) * k}
                    stroke={stroke}
                    strokeOpacity={0.3}
                    strokeWidth={2}
                  />
                ))}
              </svg>
              <div
                style={{
                  position: "absolute",
                  left: -6,
                  width: bw + 12,
                  top: 46,
                  height: 26,
                  borderRadius: 13,
                  background: C.panel,
                  border: `2px solid ${C.gray}`,
                  translate: `${open * bw * 0.18}px ${-open * 70}px`,
                  rotate: `${open * 14}deg`,
                  opacity: 1 - open * 0.75,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: 70,
                  height: bh,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: bw * 0.36,
                  color: lit ? accent : C.gray,
                  opacity: lit ? 0.9 : 0.25,
                  textShadow: lit ? textGlow(accent, 1) : undefined,
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </div>
            </div>
            <div style={{ marginTop: 26, height: 10, borderRadius: 5, background: C.panel, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${SPAN[i % SPAN.length] * 100 * Math.max(label, 0)}%`, background: stroke, boxShadow: lit ? glow(accent, 0.6) : undefined }} />
            </div>
            <div style={{ marginTop: 20, textAlign: "center", fontFamily: F.bold, fontSize: bw * 0.115, color: label > 0 ? C.white : C.gray, opacity: label > 0 ? label : 0.6 }}>
              {label > 0 ? b.label : "?"}
            </div>
            {b.sub ? (
              <div style={{ marginTop: 8, textAlign: "center", fontFamily: F.mono, fontSize: bw * 0.06, letterSpacing: 3, color: lit ? accent : C.gray, opacity: label, textTransform: "uppercase" }}>
                {b.sub}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
