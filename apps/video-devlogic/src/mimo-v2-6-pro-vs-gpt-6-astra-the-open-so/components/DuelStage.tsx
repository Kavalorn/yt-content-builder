import React from "react";
import { AbsoluteFill } from "remotion";
import { Kicker } from "../../shared/Type";

/** The frame every benchmark scene in this film sits in: the round named in
 * the top-left corner, the chart in the middle, one row of callouts under it.
 * Keeping the kicker in the same spot is what lets a viewer who drops in
 * mid-video know which round they are watching. */
export const DuelStage: React.FC<{
  kicker: string;
  kickerDelay?: number;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ kicker, kickerDelay = 4, children, footer }) => (
  <AbsoluteFill style={{ padding: "0 180px", justifyContent: "center" }}>
    <div style={{ position: "absolute", top: 120, left: 180 }}>
      <Kicker delay={kickerDelay}>{kicker}</Kicker>
    </div>
    {children}
    {footer ? (
      <div style={{ display: "flex", gap: 18, marginTop: 56, minHeight: 62, alignItems: "center" }}>
        {footer}
      </div>
    ) : null}
  </AbsoluteFill>
);
