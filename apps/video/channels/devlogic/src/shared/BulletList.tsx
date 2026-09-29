import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type BulletItem = {
  text: React.ReactNode;
  icon?: React.ReactNode;
  muted?: boolean;
};

/** Staggered list of short points with neon markers. */
export const BulletList: React.FC<{
  items: (BulletItem | string)[];
  delay?: number;
  /** Explicit per-item entrance frames — overrides `delay`/`stagger`. */
  delays?: number[];
  stagger?: number;
  accent?: string;
  size?: number;
  gap?: number;
  style?: React.CSSProperties;
}> = ({
  items,
  delay = 0,
  delays,
  stagger = 12,
  accent = C.neon,
  size = 32,
  gap = 22,
  style,
}) => {
  const frame = useCurrentFrame();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap, ...style }}>
      {items.map((raw, i) => {
        const item: BulletItem = typeof raw === "string" ? { text: raw } : raw;
        const d = delays?.[i] ?? delay + i * stagger;
        const p = interpolate(frame, [d, d + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

        return (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              opacity: p,
              translate: `${(1 - p) * -22}px 0px`,
            }}
          >
            <div
              style={{
                width: size * 1.15,
                height: size * 1.15,
                flexShrink: 0,
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: size * 0.62,
                color: accent,
                background: `${accent}14`,
                border: `1px solid ${accent}44`,
              }}
            >
              {item.icon ?? "▸"}
            </div>
            <div
              style={{
                fontFamily: F.regular,
                fontSize: size,
                lineHeight: 1.3,
                color: item.muted ? C.gray : C.white,
              }}
            >
              {item.text}
            </div>
          </div>
        );
      })}
    </div>
  );
};
