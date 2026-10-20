import React from "react";
import { Icon, type IconName } from "../../shared/Icons";
import { C, F, useEnter } from "../../shared/theme";

/** "Missing piece N of 3" header: the dashed bay icon from act 1 plus the name. */
export const PieceHeader: React.FC<{ n: number; label: string; icon: IconName; at: number }> = ({ n, label, icon, at }) => {
  const e = useEnter(at, 14);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22, opacity: e, translate: `0px ${(1 - e) * 12}px` }}>
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 16,
          border: `2px dashed ${C.danger}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={36} color={C.danger} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 4, textTransform: "uppercase", color: C.danger }}>
          missing piece {n} of 3
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white, lineHeight: 1 }}>{label}</div>
      </div>
    </div>
  );
};
