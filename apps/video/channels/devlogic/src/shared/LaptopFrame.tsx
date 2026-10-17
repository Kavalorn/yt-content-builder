import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A laptop drawn in code — lid, bezel, a 16:10 screen and the base deck —
 * with whatever the scene needs running on that screen as children.
 *
 * `PhoneFrame` is the handset; `AppWindow` is a window floating in nowhere.
 * The claim "this runs on your own machine" needs the machine itself in the
 * frame: a window could be a browser tab talking to a data centre, a laptop
 * on a desk is visibly local. `lit` raises a glow off the screen edge for the
 * moment the film points at it. No vendor markings, so it stands for any
 * laptop rather than advertising one.
 */
export const LaptopFrame: React.FC<{
  width?: number;
  accent?: string;
  lit?: number;
  delay?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ width = 1000, accent = C.neon, lit = 0, delay = 0, children, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const bezel = Math.round(width * 0.025);
  const screenW = width - bezel * 2;
  const screenH = Math.round(screenW * 0.625);
  const baseW = width * 1.14;
  const baseH = Math.max(14, width * 0.032);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: e,
        translate: `0 ${(1 - e) * 24}px`,
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width,
          padding: bezel,
          paddingTop: bezel * 1.3,
          borderRadius: `${bezel * 1.4}px ${bezel * 1.4}px 6px 6px`,
          background: "#0B0D10",
          border: `2px solid ${C.panel}`,
          boxShadow: lit > 0 ? glow(accent, lit * 1.2) : "0 30px 80px rgba(0,0,0,0.5)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: bezel * 0.45,
            left: "50%",
            width: 8,
            height: 8,
            marginLeft: -4,
            borderRadius: "50%",
            background: C.panel,
          }}
        />
        <div
          style={{
            position: "relative",
            width: screenW,
            height: screenH,
            borderRadius: 6,
            overflow: "hidden",
            background: C.bgDeep,
            border: `1px solid ${lit > 0 ? `${accent}66` : `${C.gray}22`}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {children}
        </div>
      </div>
      <div
        style={{
          position: "relative",
          width: baseW,
          height: baseH,
          borderRadius: `4px 4px ${baseH}px ${baseH}px`,
          background: `linear-gradient(180deg, ${C.panel}, #15191E)`,
          border: `1px solid ${C.gray}33`,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: "50%",
            width: width * 0.16,
            height: baseH * 0.4,
            marginLeft: -width * 0.08,
            borderRadius: `0 0 ${baseH}px ${baseH}px`,
            background: "#101317",
          }}
        />
      </div>
    </div>
  );
};
