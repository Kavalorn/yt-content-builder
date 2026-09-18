import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C } from "./theme";

/**
 * Persistent cinematic background: deep slate base, fine technical grid,
 * slowly drifting teal light blooms, vignette and grain.
 * Rendered once for the whole film so scenes can cross-fade over it.
 */
export const Bg: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  return (
    <AbsoluteFill name="Background" style={{ backgroundColor: C.bg }}>
      {/* base depth gradient */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 90% at 50% 0%, #232B33 0%, ${C.bg} 45%, ${C.bgDeep} 100%)`,
        }}
      />
      {/* drifting light blooms */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(45% 45% at 50% 50%, ${C.teal}44 0%, transparent 70%)`,
          filter: "blur(60px)",
          translate: `${Math.sin(t * 0.19) * 380 - 260}px ${Math.cos(t * 0.13) * 200 - 120}px`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(38% 38% at 50% 50%, ${C.neon}22 0%, transparent 70%)`,
          filter: "blur(70px)",
          translate: `${Math.cos(t * 0.11) * 420 + 280}px ${Math.sin(t * 0.17) * 240 + 180}px`,
        }}
      />
      {/* technical grid */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.teal}1f 1px, transparent 1px), linear-gradient(90deg, ${C.teal}1f 1px, transparent 1px)`,
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(80% 70% at 50% 45%, black 20%, transparent 100%)",
          translate: `${(t * 4) % 72}px ${(t * 2.4) % 72}px`,
        }}
      />
      {/* coarse grid accent */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.neon}14 1px, transparent 1px), linear-gradient(90deg, ${C.neon}14 1px, transparent 1px)`,
          backgroundSize: "288px 288px",
          maskImage:
            "radial-gradient(75% 65% at 50% 45%, black 10%, transparent 95%)",
          translate: `${(t * 4) % 288}px ${(t * 2.4) % 288}px`,
        }}
      />
      {/* vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(95% 80% at 50% 50%, transparent 40%, rgba(0,0,0,0.62) 100%)",
        }}
      />
      {/* grain */}
      <AbsoluteFill style={{ opacity: 0.05, mixBlendMode: "overlay" }}>
        <svg width="100%" height="100%">
          <filter id="film-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves="3"
            />
          </filter>
          <rect width="100%" height="100%" filter="url(#film-grain)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
