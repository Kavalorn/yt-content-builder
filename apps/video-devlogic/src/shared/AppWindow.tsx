import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * Stylised application / browser window used to show a real product surface
 * on screen. Deliberately illustrative rather than a fake screenshot — it is
 * an explainer prop, not a forged record.
 *
 * Reused for: product feeds, generated landing pages, API responses,
 * dashboards. Pass `url` for browser chrome, `title` for app chrome.
 */
export const AppWindow: React.FC<{
  url?: string;
  title?: string;
  delay?: number;
  accent?: string;
  width?: number | string;
  height?: number | string;
  /** dims the whole window, for when foreground copy takes over */
  dim?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({
  url,
  title,
  delay = 0,
  accent = C.neon,
  width = 1180,
  height = 620,
  dim = 0,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 16,
        overflow: "hidden",
        background: "#0D1218",
        border: `1px solid ${accent}2e`,
        boxShadow: `0 40px 120px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.03), 0 0 60px ${accent}12`,
        display: "flex",
        flexDirection: "column",
        opacity: e * (1 - dim * 0.72),
        translate: `0px ${interpolate(e, [0, 1], [26, 0])}px`,
        ...style,
      }}
    >
      {/* chrome */}
      <div
        style={{
          height: 52,
          flexShrink: 0,
          background: C.panel,
          borderBottom: `1px solid ${accent}1f`,
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "0 18px",
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <div
              key={c}
              style={{
                width: 12,
                height: 12,
                borderRadius: 12,
                background: c,
                opacity: 0.75,
              }}
            />
          ))}
        </div>
        {url ? (
          <div
            style={{
              flex: 1,
              height: 30,
              borderRadius: 8,
              background: "#151C24",
              border: "1px solid rgba(255,255,255,0.06)",
              display: "flex",
              alignItems: "center",
              padding: "0 14px",
              fontFamily: F.mono,
              fontSize: 16,
              color: C.gray,
              letterSpacing: 0.4,
            }}
          >
            {url}
          </div>
        ) : (
          <div
            style={{
              flex: 1,
              textAlign: "center",
              fontFamily: F.regular,
              fontSize: 17,
              letterSpacing: 2,
              color: C.gray,
            }}
          >
            {title}
          </div>
        )}
      </div>

      {/* body */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        {children}
      </div>
    </div>
  );
};
