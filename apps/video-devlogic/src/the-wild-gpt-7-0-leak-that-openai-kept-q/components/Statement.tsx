import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * A public statement, attributed to a person, a venue and a date, with what
 * was said summarised rather than quoted.
 *
 * `QuoteBlock` is the shared component for this job and it is deliberately not
 * used here: it puts words inside quotation marks, and this film only has
 * reported paraphrases of these interviews, not verified transcripts. Showing a
 * paraphrase in quote marks would invent a quotation. So the attribution is
 * typeset as hard as a quote card — name, venue, date, all on screen the whole
 * time — while the body stays visibly a summary.
 */
export const Statement: React.FC<{
  name: string;
  venue: string;
  date: string;
  topic: React.ReactNode;
  delay?: number;
  accent?: string;
  width?: number;
}> = ({ name, venue, date, topic, delay = 0, accent = C.neon, width = 1240 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const body = interpolate(frame, [delay + 12, delay + 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        padding: "40px 48px",
        borderRadius: 16,
        background: C.panelSoft,
        border: `1px solid ${accent}44`,
        boxShadow: glow(accent, 0.4),
        opacity: p,
        transform: `translateY(${(1 - p) * 22}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <div
          style={{
            width: 78,
            height: 78,
            borderRadius: 999,
            border: `1px solid ${accent}77`,
            background: `${accent}12`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="mic" size={36} color={accent} />
        </div>
        <div>
          <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{name}</div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 24,
              color: C.gray,
              letterSpacing: 1.4,
              marginTop: 6,
            }}
          >
            {venue} · {date}
          </div>
        </div>
      </div>

      <div
        style={{
          height: 1,
          background: `${accent}33`,
          margin: "30px 0 26px",
          opacity: body,
        }}
      />

      <div
        style={{
          fontFamily: F.regular,
          fontSize: 38,
          lineHeight: 1.35,
          color: C.white,
          opacity: body,
        }}
      >
        {topic}
      </div>
    </div>
  );
};
