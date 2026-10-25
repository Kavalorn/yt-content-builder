import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

type Door = {
  title: string;
  sub: string;
  apache?: boolean;
};

/**
 * Two doors into one room: mod_php and PHP-FPM reach the same remote code
 * execution by different paths. `BranchFork` is two *exclusive* outcomes and
 * would read backwards here — the point is that both routes land in the same
 * place — so this one is drawn for the film.
 */
export const TwoDoors: React.FC<{
  left: Door;
  right: Door;
  roomLabel: string;
  openAt: number;
  roomAt: number;
}> = ({ left, right, roomLabel, openAt, roomAt }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const room = interpolate(frame, [roomAt, roomAt + 18], [0, 1], { ...clamp, easing: EASE });

  const doorNode = (d: Door, at: number, side: "left" | "right") => {
    const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
    return (
      <div
        style={{
          width: 360,
          opacity: e,
          translate: `${interpolate(e, [0, 1], [side === "left" ? -24 : 24, 0])}px 0px`,
          borderRadius: 18,
          border: `1px solid ${C.neon}44`,
          background: C.panelSoft,
          padding: "26px 28px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
          {d.apache ? (
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: "#F4F6F8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Img
                src={staticFile("resources/yt-video-67/logos/apache.svg")}
                style={{ width: 30, height: 30 }}
              />
            </div>
          ) : null}
          <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{d.title}</div>
        </div>
        <div style={{ fontFamily: F.regular, fontSize: 22, color: C.gray }}>{d.sub}</div>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
      <div style={{ display: "flex", gap: 300, position: "relative" }}>
        {doorNode(left, openAt, "left")}
        {doorNode(right, openAt + 8, "right")}
      </div>

      {/* converging arrows */}
      <svg width={900} height={70} style={{ opacity: room }}>
        <path d="M180 0 L450 60" stroke={C.danger} strokeWidth={2.5} fill="none" />
        <path d="M720 0 L450 60" stroke={C.danger} strokeWidth={2.5} fill="none" />
      </svg>

      <div
        style={{
          opacity: room,
          scale: `${interpolate(room, [0, 1], [0.85, 1])}`,
          borderRadius: 16,
          border: `1px solid ${C.danger}aa`,
          background: `linear-gradient(90deg, ${C.danger}22, ${C.danger}11)`,
          boxShadow: glow(C.danger, 0.6),
          padding: "20px 48px",
          fontFamily: F.bold,
          fontSize: 40,
          letterSpacing: 2,
          color: C.white,
          textShadow: textGlow(C.danger, 0.5),
        }}
      >
        {roomLabel}
      </div>
    </div>
  );
};
