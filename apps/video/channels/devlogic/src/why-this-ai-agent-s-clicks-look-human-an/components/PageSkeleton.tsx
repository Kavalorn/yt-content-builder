import React from "react";
import { C } from "../../shared/theme";

/**
 * A generic web page drawn as greyed placeholder blocks, so the one live
 * element on top of it (a button, a field) is the only thing that reads.
 */
export const PageSkeleton: React.FC<{ opacity?: number; style?: React.CSSProperties }> = ({
  opacity = 1,
  style,
}) => {
  const bar = (w: number | string, h = 16, o = 0.2) => (
    <div style={{ width: w, height: h, borderRadius: h / 2, background: C.gray, opacity: o }} />
  );
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        padding: "34px 44px",
        display: "flex",
        flexDirection: "column",
        gap: 22,
        opacity,
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {bar(180, 26, 0.3)}
        <div style={{ display: "flex", gap: 22 }}>
          {bar(90)}
          {bar(90)}
          {bar(90)}
        </div>
      </div>
      <div style={{ height: 20 }} />
      {bar("46%", 34, 0.26)}
      {bar("62%")}
      {bar("54%")}
      <div style={{ display: "flex", gap: 24, marginTop: 20 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ flex: 1, height: 150, borderRadius: 16, background: C.panel, opacity: 0.5 }} />
        ))}
      </div>
    </div>
  );
};
