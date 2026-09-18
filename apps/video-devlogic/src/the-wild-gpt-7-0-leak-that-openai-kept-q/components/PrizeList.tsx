import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, textGlow } from "../../shared/theme";

export type Prize = {
  name: string;
  note?: string;
  state?: "open" | "solved" | "focus";
};

/**
 * The seven Millennium Prize problems as a fixed register: six still open,
 * one solved and dated, and the one the leak claims to have finished lit.
 *
 * Video-specific on purpose. `Ledger` is the closest shared component and its
 * two states mean "required / not delivered", which would say the wrong thing
 * about a list of open mathematical problems: an unsolved conjecture is not a
 * missing requirement.
 */
export const PrizeList: React.FC<{
  items: Prize[];
  delay?: number;
  stagger?: number;
  width?: number;
}> = ({ items, delay = 0, stagger = 6, width = 1500 }) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        width,
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        columnGap: 60,
        rowGap: 20,
      }}
    >
      {items.map((it, i) => {
        const p = interpolate(frame, [delay + i * stagger, delay + i * stagger + 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const focus = it.state === "focus";
        const solved = it.state === "solved";
        const color = focus ? C.qwen : solved ? C.teal : C.gray;

        return (
          <div
            key={it.name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "12px 20px",
              borderRadius: 10,
              background: focus ? `${C.qwen}14` : "transparent",
              border: `1px solid ${focus ? `${C.qwen}66` : "transparent"}`,
              opacity: p,
              transform: `translateX(${(1 - p) * -16}px)`,
            }}
          >
            {solved ? (
              <Icon name="check" size={24} color={C.teal} />
            ) : (
              <div
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  border: `2px solid ${color}`,
                  background: focus ? C.qwen : "transparent",
                }}
              />
            )}
            <span
              style={{
                fontFamily: focus ? F.bold : F.regular,
                fontSize: 32,
                color: focus ? C.qwen : solved ? C.gray : C.white,
                textShadow: focus ? textGlow(C.qwen, 0.8) : "none",
                textDecoration: solved ? "line-through" : "none",
                textDecorationColor: `${C.teal}99`,
              }}
            >
              {it.name}
            </span>
            {it.note ? (
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{it.note}</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
