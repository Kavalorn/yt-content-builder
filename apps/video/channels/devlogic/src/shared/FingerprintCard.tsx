import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type PrintField = {
  label: string;
  value: string;
  icon?: IconName;
  /** This field contradicts the others. */
  conflict?: boolean;
  at?: number;
};

/**
 * A browser identity as the fields a site reads off it — screen, fonts, GPU,
 * timezone, language — and whether they tell one consistent story.
 *
 * Every field lands on its own frame; fields marked `conflict` turn to the
 * danger colour at `conflictAt` with an alert mark, and the footer verdict
 * follows: one bad row is enough to make the whole card a lie. `seed` prints
 * the identity's origin in the header, so two cards with the same seed read
 * as the same person without a word said.
 *
 * Why not `IdBundle` / `Ledger`: `IdBundle` is about identifiers travelling
 * between parties, `Ledger` about requirements present or missing. This is
 * about values that must *agree with each other*.
 */
export const FingerprintCard: React.FC<{
  fields: PrintField[];
  title?: string;
  seed?: string;
  conflictAt?: number;
  verdict?: string;
  conflictVerdict?: string;
  verdictAt?: number;
  width?: number;
  rowHeight?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  fields,
  title = "fingerprint",
  seed,
  conflictAt,
  verdict = "consistent",
  conflictVerdict = "inconsistent",
  verdictAt,
  width = 720,
  rowHeight = 78,
  accent = C.neon,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const flagged = conflictAt !== undefined && frame >= conflictAt;
  const anyConflict = fields.some((f) => f.conflict);
  const bad = flagged && anyConflict;
  const edge = bad ? C.danger : accent;
  const v =
    verdictAt === undefined ? 0 : interpolate(frame, [verdictAt, verdictAt + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div
      style={{
        width,
        borderRadius: 24,
        background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F5)`,
        border: `2px solid ${edge}77`,
        boxShadow: `${glow(edge, 0.5)}, 0 30px 80px rgba(0,0,0,0.45)`,
        overflow: "hidden",
        opacity: enter,
        translate: `0px ${(1 - enter) * 30}px`,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "22px 30px",
          borderBottom: `1px solid ${edge}44`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="fingerprint" size={40} color={edge} />
          <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{title}</span>
        </div>
        {seed ? (
          <span style={{ fontFamily: F.mono, fontSize: 26, color: accent }}>seed {seed}</span>
        ) : null}
      </div>

      <div style={{ padding: "10px 30px" }}>
        {fields.map((f, i) => {
          const at = f.at ?? delay + 10 + i * stagger;
          const r = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
          const red = flagged && f.conflict;
          return (
            <div
              key={f.label}
              style={{
                height: rowHeight,
                display: "flex",
                alignItems: "center",
                gap: 18,
                opacity: r,
                translate: `${(1 - r) * -20}px 0px`,
                borderBottom: i < fields.length - 1 ? `1px solid ${C.panel}` : "none",
              }}
            >
              <Icon name={f.icon ?? "layers"} size={34} color={red ? C.danger : C.gray} />
              <span style={{ width: width * 0.28, fontFamily: F.regular, fontSize: 28, color: C.gray }}>
                {f.label}
              </span>
              <span
                style={{
                  flex: 1,
                  fontFamily: F.mono,
                  fontSize: 30,
                  color: red ? C.danger : C.white,
                }}
              >
                {f.value}
              </span>
              <Icon
                name={red ? "alert" : "check"}
                size={32}
                color={red ? C.danger : accent}
                strokeWidth={2.2}
                style={{ opacity: red || !anyConflict || !flagged ? 1 : 0.6 }}
              />
            </div>
          );
        })}
      </div>

      {verdictAt !== undefined ? (
        <div
          style={{
            margin: "6px 30px 24px",
            padding: "14px 0",
            borderRadius: 14,
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 30,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: bad ? C.danger : C.bgDeep,
            background: bad ? `${C.danger}22` : accent,
            border: `2px solid ${edge}`,
            opacity: v,
            scale: String(0.9 + v * 0.1),
          }}
        >
          {bad ? conflictVerdict : verdict}
        </div>
      ) : null}
    </div>
  );
};
