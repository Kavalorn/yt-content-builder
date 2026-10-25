import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

/**
 * The four patched releases, drawn as a row of version plates. The branch
 * ("8.5") sits small above the full version so the viewer reads a family of
 * supported lines, not four unrelated numbers. Reused by the Act 1 payoff and
 * the final "update today" card, so it stays one component.
 */
export const VersionBoard: React.FC<{
  delay?: number;
  stagger?: number;
  compact?: boolean;
}> = ({ delay = 0, stagger = 7, compact = false }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const versions = [
    { branch: "8.5", version: "8.5.12" },
    { branch: "8.4", version: "8.4.27" },
    { branch: "8.3", version: "8.3.36" },
    { branch: "8.2", version: "8.2.35" },
  ];
  const w = compact ? 230 : 280;
  const h = compact ? 150 : 190;

  return (
    <div style={{ display: "flex", gap: 24, justifyContent: "center" }}>
      {versions.map((v, i) => {
        const at = delay + i * stagger;
        const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
        return (
          <div
            key={v.version}
            style={{
              width: w,
              height: h,
              opacity: e,
              translate: `0px ${interpolate(e, [0, 1], [26, 0])}px`,
              borderRadius: 20,
              background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
              border: `1px solid ${C.neon}55`,
              boxShadow: glow(C.neon, 0.4 + e * 0.3),
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
            }}
          >
            <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray }}>
              PHP {v.branch}
            </div>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: compact ? 48 : 62,
                color: C.white,
                textShadow: textGlow(C.neon, 0.6),
              }}
            >
              {v.version}
            </div>
          </div>
        );
      })}
    </div>
  );
};
