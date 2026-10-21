import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

export type ListRow = {
  at: number;
  /** Frame a check lands on this row ("agreed"). */
  checkAt?: number;
};

/**
 * One person's published list, wording withheld: who wrote it, what the list
 * is, and one placeholder bar per item. Used for the critic's list and
 * Amodei's answer in act 4 — the items are not ours to paraphrase, so only
 * their count and the ones he conceded are on screen.
 */
export const ListCard: React.FC<{
  avatar: React.ReactNode;
  name: string;
  role: string;
  title: string;
  titleAt: number;
  rows: ListRow[];
  numbered?: boolean;
  checkLabel?: string;
  rowHeight?: number;
  width?: number;
  at: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  avatar,
  name,
  role,
  title,
  titleAt,
  rows,
  numbered = false,
  checkLabel = "agreed",
  rowHeight = 58,
  width = 720,
  at,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ramp = (a: number, d = 14) => interpolate(frame, [a, a + d], [0, 1], { ...clamp, easing: EASE });
  const e = ramp(at, 16);

  return (
    <div
      style={{
        width,
        padding: "34px 40px",
        boxSizing: "border-box",
        borderRadius: 26,
        background: "rgba(26, 30, 35, 0.92)",
        border: `1.5px solid ${accent}55`,
        boxShadow: `${glow(accent, 0.3)}, 0 30px 80px rgba(0,0,0,0.5)`,
        opacity: e,
        translate: `0px ${(1 - e) * 24}px`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {avatar}
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{name}</span>
          <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
            {role}
          </span>
        </div>
      </div>
      <div
        style={{
          marginTop: 26,
          marginBottom: 14,
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: accent,
          opacity: ramp(titleAt),
        }}
      >
        {title}
      </div>
      {rows.map((row, i) => {
        const r = ramp(row.at, 12);
        const check = row.checkAt === undefined ? 0 : ramp(row.checkAt, 12);
        return (
          <div
            key={i}
            style={{
              height: rowHeight,
              display: "flex",
              alignItems: "center",
              gap: 18,
              borderTop: `1px solid ${C.gray}1f`,
              opacity: r,
              translate: `${(1 - r) * -14}px 0px`,
            }}
          >
            <span style={{ width: 40, fontFamily: F.mono, fontSize: 22, color: C.gray }}>
              {numbered ? String(i + 1).padStart(2, "0") : "—"}
            </span>
            <div
              style={{
                height: 12,
                borderRadius: 6,
                width: `${44 + ((i * 23) % 34)}%`,
                background: `${C.gray}44`,
              }}
            />
            {row.checkAt !== undefined ? (
              <div
                style={{
                  marginLeft: "auto",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: C.neon,
                  opacity: check,
                  translate: `${(1 - check) * 12}px 0px`,
                }}
              >
                <Icon name="check" size={26} color={C.neon} />
                {checkLabel}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
