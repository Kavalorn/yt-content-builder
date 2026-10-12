import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

export type FeedbackSource = "steam" | "survey" | "x";

const TAG: Record<FeedbackSource, string> = {
  steam: "Steam review",
  survey: "Survey answer",
  x: "Post on X",
};

/** Illustrative snippets — the pile's texture, not quotes from the study. */
const SNIPPETS: { src: FeedbackSource; text: string }[] = [
  { src: "steam", text: "Crashes every time I alt-tab." },
  { src: "survey", text: "Tutorial was way too long." },
  { src: "x", text: "launch day queue is wild" },
  { src: "steam", text: "Best co-op I've played this year." },
  { src: "survey", text: "Loved the new map." },
  { src: "x", text: "the stream drops are so good" },
  { src: "steam", text: "Matchmaking takes forever." },
  { src: "x", text: "watching the reveal stream rn" },
  { src: "survey", text: "Controls feel floaty." },
  { src: "steam", text: "Runs great on my old laptop." },
  { src: "survey", text: "Servers lag at night." },
  { src: "x", text: "day one and already 40 hours in" },
  { src: "steam", text: "Too many microtransactions." },
  { src: "survey", text: "Would buy the soundtrack." },
  { src: "x", text: "patch broke my save file" },
  { src: "steam", text: "Story mode is short but great." },
  { src: "x", text: "who else is on the launch stream" },
  { src: "survey", text: "Menus are confusing." },
];

const COLS = 6;
const ROWS = 6;

const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * The pile, drawn as the pile: a frame-filling wall of feedback cards that
 * pops in in a scattered order. `focus` lights every card from one source at a
 * time, on the frame the voice names it.
 */
export const FeedbackWall: React.FC<{
  delay?: number;
  /** Frames over which the whole wall fills. */
  spread?: number;
  focus?: { src: FeedbackSource; at: number }[];
  dim?: number;
}> = ({ delay = 0, spread = 60, focus = [], dim = 1 }) => {
  const frame = useCurrentFrame();
  const active = focus.filter((f) => frame >= f.at).pop()?.src;
  const n = COLS * ROWS;

  return (
    <div
      style={{
        position: "absolute",
        inset: "-20px -40px",
        display: "grid",
        gridTemplateColumns: `repeat(${COLS}, 1fr)`,
        gridTemplateRows: `repeat(${ROWS}, 1fr)`,
        gap: 18,
        opacity: dim,
      }}
    >
      {Array.from({ length: n }, (_, i) => {
        const s = SNIPPETS[(i * 7) % SNIPPETS.length];
        const at = delay + hash(i) * spread;
        const e = interpolate(frame, [at, at + 10], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const lit = active === s.src;
        return (
          <div
            key={i}
            style={{
              borderRadius: 16,
              padding: "18px 22px",
              background: lit ? "rgba(21,242,214,0.08)" : "rgba(42,50,58,0.6)",
              border: `1px solid ${lit ? `${C.neon}aa` : `${C.gray}26`}`,
              opacity: e * (active && !lit ? 0.4 : 0.9),
              translate: `0px ${(1 - e) * 16}px`,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              overflow: "hidden",
            }}
          >
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 15,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: lit ? C.neon : C.gray,
              }}
            >
              {TAG[s.src]}
            </span>
            <span style={{ fontFamily: F.regular, fontSize: 23, color: C.white, lineHeight: 1.3 }}>
              {s.text}
            </span>
          </div>
        );
      })}
    </div>
  );
};
