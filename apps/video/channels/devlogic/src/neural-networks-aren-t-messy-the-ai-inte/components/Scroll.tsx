import React from "react";
import { C } from "../../shared/theme";

/** Latin poetry, shown as what it is rather than named: a line of the Aeneid. */
export const Scroll: React.FC<{ size?: number; color?: string }> = ({ size = 190, color = C.gray }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.08,
      background: "radial-gradient(circle at 50% 38%, #2A323A, #161A1F 85%)",
      border: `1px solid ${color}88`,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      padding: size * 0.1,
      gap: size * 0.04,
      fontFamily: "Georgia, 'Times New Roman', serif",
      fontStyle: "italic",
      fontSize: size * 0.12,
      lineHeight: 1.2,
      color,
    }}
  >
    <span>Arma virumque</span>
    <span>cano, Troiae</span>
    <span>qui primus</span>
    <span style={{ opacity: 0.5 }}>ab oris…</span>
  </div>
);
