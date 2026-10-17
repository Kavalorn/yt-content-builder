import React from "react";
import { C, useEnter } from "../../shared/theme";

/** The desk every "runs at home" shot stands on: a lit edge and a faint top. */
export const Desk: React.FC<{ width: number; delay?: number }> = ({ width, delay = 0 }) => {
  const p = useEnter(delay, 20);
  return (
    <div style={{ width, height: 60, position: "relative", opacity: p }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(180deg, ${C.panel}aa, transparent)`,
          clipPath: "polygon(4% 0, 96% 0, 100% 100%, 0 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 3,
          scale: `${p} 1`,
          background: `linear-gradient(90deg, transparent, ${C.gray}aa 20%, ${C.gray}aa 80%, transparent)`,
        }}
      />
    </div>
  );
};
