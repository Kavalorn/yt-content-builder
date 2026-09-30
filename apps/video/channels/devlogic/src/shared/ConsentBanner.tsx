import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

/**
 * A cookie consent banner and the one click a visitor makes on it.
 *
 * The click is the whole point of the prop: a privacy argument usually turns
 * on *which* button was pressed ("after accepting…", "even after rejecting…"),
 * so `choice` decides where the cursor walks and which button settles into
 * the pressed state at `pressAt`. `SubscribeCard` has the same cursor gesture
 * but a subscribe button, not a consent choice; this is the web's own UI and
 * it has two answers.
 */
export const ConsentBanner: React.FC<{
  choice: "accept" | "reject";
  /** Frame the cursor presses. */
  pressAt?: number;
  title?: string;
  /** Ruled placeholder lines standing in for the legal copy. */
  lines?: number;
  acceptLabel?: string;
  rejectLabel?: string;
  width?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  choice,
  pressAt = 40,
  title = "We value your privacy",
  lines = 3,
  acceptLabel = "Accept all",
  rejectLabel = "Reject all",
  width = 1240,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const walk = interpolate(frame, [pressAt - 24, pressAt - 2], [0, 1], { ...clamp, easing: EASE_IO });
  const press = interpolate(frame, [pressAt - 2, pressAt + 2, pressAt + 8], [0, 1, 0], clamp);
  const done = frame >= pressAt + 2;
  const ripple = interpolate(frame, [pressAt, pressAt + 22], [0, 1], clamp);

  const btnW = 280;
  const btnH = 84;
  const pad = 48;
  const height = 330;
  // Buttons sit bottom-right: reject, then accept.
  const acceptX = width - pad - btnW;
  const rejectX = acceptX - 26 - btnW;
  const btnY = height - pad - btnH;
  const target = choice === "accept" ? acceptX : rejectX;
  const cx = target + btnW * 0.62;
  const cy = btnY + btnH * 0.62;
  const curX = interpolate(walk, [0, 1], [width + 60, cx]);
  const curY = interpolate(walk, [0, 1], [height + 120, cy]);

  const button = (label: string, x: number, kind: "accept" | "reject") => {
    const chosen = kind === choice;
    const lit = chosen && done;
    const primary = kind === "accept";
    return (
      <div
        style={{
          position: "absolute",
          left: x,
          top: btnY,
          width: btnW,
          height: btnH,
          borderRadius: 16,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          fontFamily: F.bold,
          fontSize: 30,
          color: lit ? C.bgDeep : primary ? C.bgDeep : C.white,
          background: lit ? accent : primary ? C.white : "transparent",
          border: `2px solid ${lit ? accent : primary ? C.white : C.gray}`,
          boxShadow: lit ? glow(accent, 1) : "none",
          scale: chosen ? String(1 - press * 0.05) : "1",
        }}
      >
        {lit ? <Icon name="check" size={30} color={C.bgDeep} strokeWidth={2.6} /> : null}
        {label}
        {chosen && ripple > 0 && ripple < 1 ? (
          <div
            style={{
              position: "absolute",
              left: btnW * 0.62,
              top: btnH * 0.62,
              width: 20 + ripple * 160,
              height: 20 + ripple * 160,
              borderRadius: "50%",
              translate: "-50% -50%",
              border: `3px solid ${accent}`,
              opacity: 1 - ripple,
            }}
          />
        ) : null}
      </div>
    );
  };

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius: 26,
        background: `linear-gradient(160deg, ${C.panel} 0%, ${C.bg} 100%)`,
        border: `2px solid ${C.panel}`,
        boxShadow: "0 30px 90px rgba(0,0,0,0.55)",
        opacity: enter,
        translate: `0px ${(1 - enter) * 40}px`,
        ...style,
      }}
    >
      <div style={{ position: "absolute", left: pad, top: pad, display: "flex", alignItems: "center", gap: 20 }}>
        <Icon name="cookie" size={54} color={accent} />
        <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{title}</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: pad,
          top: pad + 86,
          width: width * 0.5,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            style={{
              height: 14,
              borderRadius: 7,
              width: `${[100, 92, 64, 80][i % 4]}%`,
              background: C.gray,
              opacity: 0.22,
            }}
          />
        ))}
      </div>
      {button(rejectLabel, rejectX, "reject")}
      {button(acceptLabel, acceptX, "accept")}

      {/* cursor */}
      <svg
        width={44}
        height={52}
        viewBox="0 0 22 26"
        style={{
          position: "absolute",
          left: curX,
          top: curY,
          opacity: walk > 0 ? 1 : 0,
          scale: String(1 - press * 0.12),
          filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.5))",
        }}
      >
        <path d="M1 1 L1 20 L6 15.5 L9.5 24 L13 22.5 L9.5 14 L16 14 Z" fill={C.white} stroke={C.bgDeep} strokeWidth={1.4} />
      </svg>
    </div>
  );
};
