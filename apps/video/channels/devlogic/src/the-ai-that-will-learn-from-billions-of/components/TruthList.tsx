import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { EventParticle, ParticleKind } from "../../shared/CollisionEvent";
import { C, EASE, F, glow } from "../../shared/theme";

const NAME: Record<ParticleKind, { sym: string; name: string }> = {
  muon: { sym: "μ", name: "muon" },
  electron: { sym: "e", name: "electron" },
  photon: { sym: "γ", name: "photon" },
  hadron: { sym: "h±", name: "hadron" },
  neutral: { sym: "h⁰", name: "neutral hadron" },
  jet: { sym: "j", name: "jet" },
  unknown: { sym: "?", name: "unknown" },
};

/**
 * The answer key of one collision: which particles came out, how much energy
 * each carried and which way it went. Built from the same `EventParticle[]`
 * the `CollisionEvent` beside it draws, so the list and the picture can never
 * disagree. `hidden` is the real-data version — the same rows, every field a
 * question mark.
 */
export const TruthList: React.FC<{
  particles: EventParticle[];
  title?: string;
  hidden?: boolean;
  /** Frame of the first row; the rest follow every `every` frames. */
  at?: number;
  every?: number;
  width?: number;
  rowHeight?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  particles,
  title,
  hidden = false,
  at = 0,
  every = 8,
  width = 460,
  rowHeight = 64,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const tint = hidden ? C.gray : accent;

  return (
    <div
      style={{
        width,
        padding: "22px 26px",
        borderRadius: 20,
        background: `linear-gradient(160deg, ${C.panel}f0, ${C.bg}ee)`,
        border: `${hidden ? 1 : 2}px ${hidden ? "dashed" : "solid"} ${hidden ? `${C.gray}77` : accent}`,
        boxShadow: hidden ? "0 20px 50px rgba(0,0,0,0.45)" : glow(accent, 0.7),
        opacity: enter,
        translate: `0px ${(1 - enter) * 20}px`,
        ...style,
      }}
    >
      {title ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: tint,
            marginBottom: 14,
          }}
        >
          {title}
        </div>
      ) : null}
      {particles.map((p, i) => {
        const r = interpolate(frame, [at + i * every, at + i * every + 12], [0, 1], { ...clamp, easing: EASE });
        const n = NAME[p.kind];
        const e = p.energy ?? 0.5;
        return (
          <div
            key={i}
            style={{
              height: rowHeight,
              display: "flex",
              alignItems: "center",
              gap: 18,
              borderTop: i === 0 ? "none" : `1px solid ${C.panel}`,
              opacity: r,
              translate: `${(1 - r) * -14}px 0px`,
            }}
          >
            <div
              style={{
                width: 54,
                fontFamily: F.bold,
                fontSize: 32,
                color: hidden ? C.gray : p.kind === "unknown" ? C.qwen : C.white,
                textAlign: "center",
              }}
            >
              {hidden ? "?" : n.sym}
            </div>
            <div style={{ flex: 1, fontFamily: F.regular, fontSize: 24, color: hidden ? `${C.gray}aa` : C.gray }}>
              {hidden ? "—" : n.name}
            </div>
            {/* Energy */}
            <div style={{ width: 96, height: 10, borderRadius: 5, background: `${C.panel}`, overflow: "hidden" }}>
              {hidden ? null : (
                <div style={{ width: `${e * 100 * r}%`, height: "100%", background: accent, boxShadow: `0 0 8px ${accent}` }} />
              )}
            </div>
            {/* Direction */}
            <svg width={34} height={34} viewBox="-17 -17 34 34">
              <circle r={15} fill="none" stroke={`${C.gray}55`} strokeWidth={1} />
              {hidden ? (
                <text x={0} y={6} textAnchor="middle" fontFamily={F.mono} fontSize={16} fill={C.gray}>
                  ?
                </text>
              ) : (
                <g transform={`rotate(${p.angle})`}>
                  <line x1={-9} y1={0} x2={9} y2={0} stroke={accent} strokeWidth={2} strokeLinecap="round" />
                  <polygon points="12,0 5,-5 5,5" fill={accent} />
                </g>
              )}
            </svg>
          </div>
        );
      })}
    </div>
  );
};
