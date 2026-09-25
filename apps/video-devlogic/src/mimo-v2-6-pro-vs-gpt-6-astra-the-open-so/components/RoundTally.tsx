import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import type { Verdict } from "../../shared/Scorecard";
import { C, EASE, F } from "../../shared/theme";

export type TallyItem = {
  label: string;
  /** Result shown from `at`. Before `resultAt` the slot shows a pending mark. */
  verdict: Verdict;
  resultAt?: number;
};

const tint = (v: Verdict) => (v === "win" ? C.neon : v === "loss" ? C.danger : C.gray);

/** The round so far as a strip of result pills — the running score the
 * narration keeps in its head, put where the viewer can keep it too. A pill
 * can sit pending ("?") until its result is called. */
export const RoundTally: React.FC<{ items: TallyItem[]; delay?: number; stagger?: number }> = ({
  items,
  delay = 0,
  stagger = 5,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  return (
    <div style={{ display: "flex", gap: 16 }}>
      {items.map((it, i) => {
        const inP = interpolate(frame, [delay + i * stagger, delay + i * stagger + 12], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        const called = it.resultAt === undefined || frame >= it.resultAt;
        const color = called ? tint(it.verdict) : C.gray;
        return (
          <div
            key={it.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 22px 10px 16px",
              borderRadius: 999,
              border: `1px ${called ? "solid" : "dashed"} ${color}`,
              background: `${color}14`,
              opacity: inP,
              translate: `0 ${(1 - inP) * 12}px`,
            }}
          >
            {called && it.verdict !== "tie" && it.verdict !== "none" ? (
              <Icon name={it.verdict === "win" ? "check" : "cross"} size={26} color={color} />
            ) : (
              <span style={{ fontFamily: F.bold, fontSize: 24, color, width: 26, textAlign: "center" }}>
                {called ? "=" : "?"}
              </span>
            )}
            <span style={{ fontFamily: F.regular, fontSize: 24, color: called ? C.white : C.gray, whiteSpace: "nowrap" }}>
              {it.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};
