import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow, mixHex } from "../../shared/theme";
import { rel } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** What ships, in the order act 2 unpacks it; `t` is the VO second it is named. */
export const UNPACKED: { label: string; icon: IconName; t: number }[] = [
  { label: "Apache 2.0", icon: "file", t: 73.13 },
  { label: "1 model", icon: "box", t: 76.6 },
  { label: "2 chip families", icon: "gpu", t: 82.65 },
  { label: "own kernels", icon: "bolt", t: 96.27 },
  { label: "drafting", icon: "sparkle", t: 103.05 },
  { label: "async", icon: "clock", t: 111.87 },
  { label: "deterministic", icon: "repeat", t: 120.63 },
  { label: "structured", icon: "code", t: 134.93 },
];

const Slot: React.FC<{ label: string; icon: IconName; lit: number; size: number }> = ({ label, icon, lit, size }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 10,
      padding: `${size * 0.5}px ${size * 0.9}px`,
      borderRadius: 12,
      border: `2px ${lit > 0.5 ? "solid" : "dashed"} ${mixHex(C.gray, C.neon, lit)}${lit > 0.5 ? "" : "66"}`,
      background: lit > 0.5 ? `${C.neon}18` : "transparent",
      boxShadow: lit > 0.5 ? glow(C.neon, 0.35 * lit) : undefined,
      fontFamily: F.mono,
      fontSize: size,
      letterSpacing: 1,
      color: mixHex(C.gray, C.white, lit),
      opacity: 0.45 + lit * 0.55,
      whiteSpace: "nowrap",
    }}
  >
    <Icon name={icon} size={size * 1.3} color={mixHex(C.gray, C.neon, lit)} strokeWidth={1.8} />
    {label}
  </div>
);

/**
 * Act 2's inventory strip. Every scene of the act draws it in the same place,
 * keyed off absolute VO time, so across the cuts it reads as one strip that
 * fills a slot each time the narration unpacks something.
 */
export const Unpacked: React.FC<{ start: number; delay?: number }> = ({ start, delay = 0 }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const enter = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 44,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        gap: 12,
        opacity: enter,
      }}
    >
      {UNPACKED.map((u) => (
        <Slot
          key={u.label}
          label={u.label}
          icon={u.icon}
          size={17}
          lit={interpolate(frame, [r(u.t), r(u.t) + 12], [0, 1], { ...clamp, easing: EASE })}
        />
      ))}
    </div>
  );
};

/** The same eight, all unpacked, as a wrapped block for inside the engine core. */
export const UnpackedAll: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, marginTop: 8 }}>
      {UNPACKED.map((u, i) => (
        <Slot
          key={u.label}
          label={u.label}
          icon={u.icon}
          size={15}
          lit={interpolate(frame, [at + i * 2, at + i * 2 + 10], [0, 1], { ...clamp, easing: EASE })}
        />
      ))}
    </div>
  );
};
