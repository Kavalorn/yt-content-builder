import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F, glow } from "../../shared/theme";
import { ramp } from "./kit";

/**
 * The film's opening and closing picture: the time AI saved does not land
 * as free time, it lands as more cards on a pile of work. Cards drop on one
 * by one from `at`, every `every` frames, bottom first. `limit` draws the
 * stop line of the last scene across the pile — cards above it stay on screen
 * but go to dashed ghosts, because the work still exists; it is just not
 * started.
 */
export const WorkStack: React.FC<{
  cards: string[];
  at: number;
  every: number;
  width?: number;
  cardHeight?: number;
  gap?: number;
  accent?: string;
  limit?: { index: number; at: number; label: string };
  style?: React.CSSProperties;
}> = ({
  cards,
  at,
  every,
  width = 400,
  cardHeight = 56,
  gap = 10,
  accent = C.neon,
  limit,
  style,
}) => {
  const frame = useCurrentFrame();
  const pitch = cardHeight + gap;
  const height = cards.length * pitch;
  const cut = limit ? ramp(frame, limit.at, 16) : 0;

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {cards.map((label, i) => {
        const t = at + i * every;
        const e = ramp(frame, t, 10);
        if (e <= 0) return null;
        const over = limit ? i >= limit.index : false;
        const ghost = over ? cut : 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              bottom: i * pitch,
              width,
              height: cardHeight,
              borderRadius: 10,
              background: ghost > 0.5 ? "transparent" : C.panel,
              border: `1.5px ${ghost > 0.5 ? "dashed" : "solid"} ${
                ghost > 0.5 ? `${C.gray}66` : `${accent}88`
              }`,
              boxShadow: ghost > 0.5 ? "none" : glow(accent, 0.35),
              display: "flex",
              alignItems: "center",
              gap: 16,
              paddingLeft: 18,
              opacity: e * (1 - ghost * 0.55),
              translate: `0px ${(1 - e) * -46}px`,
            }}
          >
            <div
              style={{
                width: 6,
                height: cardHeight - 22,
                borderRadius: 3,
                background: ghost > 0.5 ? `${C.gray}55` : accent,
              }}
            />
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 22,
                color: ghost > 0.5 ? C.gray : C.white,
                whiteSpace: "nowrap",
              }}
            >
              {label}
            </div>
          </div>
        );
      })}
      {limit && cut > 0 ? (
        <div
          style={{
            position: "absolute",
            left: -60,
            bottom: limit.index * pitch - gap / 2 - 2,
            width: width + 120,
            height: 4,
            borderRadius: 2,
            background: accent,
            boxShadow: glow(accent, 1.2),
            scale: `${cut} 1`,
            transformOrigin: "left center",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: -12,
              top: -18,
              translate: "100% 0px",
              fontFamily: F.bold,
              fontSize: 30,
              color: accent,
              letterSpacing: 3,
              textTransform: "uppercase",
              opacity: cut,
              whiteSpace: "nowrap",
            }}
          >
            {limit.label}
          </div>
        </div>
      ) : null}
    </div>
  );
};
