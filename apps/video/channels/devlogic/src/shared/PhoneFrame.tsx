import React from "react";
import { C, useEnter } from "./theme";

/**
 * A handset drawn in code — body, camera island, screen — with whatever the
 * scene needs rendered on that screen as children.
 *
 * `AppWindow` is a desktop or browser surface; it says "a program". A phone
 * says something different in an AI film: that the work is happening on a
 * device in the viewer's pocket, with no rack or data centre in the frame.
 * Children are laid out in a padded column inside the screen, so the caller
 * only supplies content, never the chrome.
 */
export const PhoneFrame: React.FC<{
  width?: number;
  accent?: string;
  /** 0…1 glow strength around the body. */
  lit?: number;
  delay?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ width = 360, accent = C.neon, lit = 0.6, delay = 0, children, style }) => {
  const enter = useEnter(delay, 16);
  const height = Math.round(width * 2.05);
  const bezel = Math.round(width * 0.04);

  return (
    <div
      style={{
        width,
        height,
        borderRadius: width * 0.16,
        padding: bezel,
        background: `linear-gradient(160deg, ${C.panel}, ${C.bgDeep})`,
        border: `2px solid ${accent}88`,
        boxShadow: `0 0 ${40 * lit}px ${accent}44, 0 30px 80px rgba(0,0,0,0.55)`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 40}px`,
        position: "relative",
        ...style,
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: width * 0.13,
          background: `radial-gradient(120% 70% at 50% 0%, ${accent}1f, ${C.bg} 60%)`,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          padding: `${width * 0.17}px ${width * 0.07}px ${width * 0.08}px`,
          gap: width * 0.04,
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: width * 0.045,
            left: "50%",
            translate: "-50% 0px",
            width: width * 0.3,
            height: width * 0.075,
            borderRadius: 999,
            background: C.bgDeep,
          }}
        />
        {children}
      </div>
    </div>
  );
};
