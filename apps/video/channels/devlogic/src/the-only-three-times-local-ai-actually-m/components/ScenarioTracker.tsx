import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const SCENARIOS: { title: string; icon: IconName }[] = [
  { title: "Data privacy", icon: "shield" },
  { title: "No filters", icon: "chat" },
  { title: "Volume", icon: "layers" },
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The film's spine: the three exceptions as three cards that open one at a
 * time. Act 1 shows them sealed (the promise), act 3 shows them again sealed
 * (the turn), and each scenario act ends by opening its own card — so the
 * viewer always knows how far through the argument they are without a
 * chapter list on screen.
 *
 * `open` is how many cards are already open when the scene starts;
 * `openAt` animates card `open` (the next one) opening at that frame.
 */
export const ScenarioTracker: React.FC<{
  open?: number;
  openAt?: number;
  /** Card to light; the others sit back. */
  focus?: number | null;
  delay?: number;
  stagger?: number;
  cardWidth?: number;
  style?: React.CSSProperties;
}> = ({ open = 0, openAt, focus = null, delay = 0, stagger = 6, cardWidth = 440, style }) => {
  const frame = useCurrentFrame();

  return (
    <div style={{ display: "flex", gap: 40, justifyContent: "center", ...style }}>
      {SCENARIOS.map((s, i) => {
        const enter = interpolate(frame, [delay + i * stagger, delay + i * stagger + 16], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        const unlock =
          i < open
            ? 1
            : i === open && openAt !== undefined
              ? interpolate(frame, [openAt, openAt + 18], [0, 1], { ...clamp, easing: EASE })
              : 0;
        const lit = focus === null ? unlock : focus === i ? 1 : 0.35;
        const accent = unlock > 0.5 ? C.neon : C.gray;

        return (
          <div
            key={s.title}
            style={{
              width: cardWidth,
              height: 300,
              borderRadius: 22,
              position: "relative",
              overflow: "hidden",
              background: `linear-gradient(160deg, ${C.panel}ee, ${C.bg}f2)`,
              border: `1.5px solid ${unlock > 0.5 ? `${C.neon}aa` : `${C.panel}`}`,
              boxShadow: unlock > 0.5 ? glow(C.neon, 0.5 * lit) : "0 20px 60px rgba(0,0,0,0.45)",
              opacity: enter * (focus === null ? 1 : focus === i ? 1 : 0.45),
              translate: `0px ${(1 - enter) * 40}px`,
              padding: "34px 38px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                position: "absolute",
                right: 26,
                top: -10,
                fontFamily: F.bold,
                fontSize: 170,
                color: "transparent",
                WebkitTextStroke: `2px ${accent}33`,
              }}
            >
              {String(i + 1).padStart(2, "0")}
            </div>

            <div style={{ position: "relative", width: 72, height: 72 }}>
              <div style={{ position: "absolute", inset: 0, opacity: 1 - unlock }}>
                <Icon name="lock" size={64} color={C.gray} />
              </div>
              <div style={{ position: "absolute", inset: 0, opacity: unlock }}>
                <Icon name={s.icon} size={64} color={C.neon} />
              </div>
            </div>

            <div style={{ position: "relative", height: 120 }}>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  gap: 14,
                  opacity: 1 - unlock,
                }}
              >
                <div style={{ width: "78%", height: 26, borderRadius: 6, background: `${C.gray}26` }} />
                <div style={{ width: "52%", height: 26, borderRadius: 6, background: `${C.gray}1a` }} />
              </div>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "flex-end",
                  fontFamily: F.bold,
                  fontSize: 52,
                  lineHeight: 1.05,
                  color: C.white,
                  textShadow: textGlow(C.neon, 0.5 * unlock),
                  opacity: unlock,
                  translate: `0px ${(1 - unlock) * 18}px`,
                }}
              >
                {s.title}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
