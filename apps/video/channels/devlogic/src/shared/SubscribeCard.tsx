import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

/**
 * The channel's subscribe beat: avatar, channel name, a subscribe button that
 * a cursor walks onto and presses, and the button settling into its
 * "subscribed + bell" state.
 *
 * Every film has exactly one of these (constitution rule 14), so it lives
 * here instead of being redrawn per video. It shows the gesture and nothing
 * else — the reason to subscribe is spoken, and printing it too would compete
 * with the voice.
 */
export const SubscribeCard: React.FC<{
  channel?: string;
  /** Mono line under the channel name. */
  handle?: string;
  /** Frame the cursor presses the button. */
  pressAt?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  channel = "DevLogic",
  handle = "AI · software development",
  pressAt = 40,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const cursor = interpolate(frame, [pressAt - 22, pressAt - 2], [0, 1], { ...clamp, easing: EASE_IO });
  const press = interpolate(frame, [pressAt - 2, pressAt + 2, pressAt + 8], [0, 1, 0], clamp);
  const done = frame >= pressAt + 2;
  const ripple = interpolate(frame, [pressAt, pressAt + 20], [0, 1], clamp);
  const bell = interpolate(frame, [pressAt + 10, pressAt + 22], [0, 1], { ...clamp, easing: EASE });

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 44,
        padding: "44px 56px",
        borderRadius: 32,
        background: "rgba(26, 30, 35, 0.9)",
        border: `2px solid ${accent}55`,
        boxShadow: `${glow(accent, 0.6)}, 0 30px 80px rgba(0,0,0,0.5)`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        ...style,
      }}
    >
      <Img
        src={staticFile("brand/ChannelLogo.png")}
        style={{ width: 150, height: 150, borderRadius: 75, border: `3px solid ${accent}` }}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontFamily: F.bold, fontSize: 60, color: C.white, lineHeight: 1 }}>{channel}</div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>{handle}</div>
      </div>

      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 18, marginLeft: 30 }}>
        <div
          style={{
            position: "relative",
            padding: "24px 48px",
            borderRadius: 999,
            background: done ? C.panel : C.white,
            color: done ? C.gray : C.bgDeep,
            fontFamily: F.bold,
            fontSize: 34,
            letterSpacing: 1,
            translate: `0px ${press * 3}px`,
            boxShadow: done ? "none" : `0 0 30px ${C.white}44`,
            whiteSpace: "nowrap",
          }}
        >
          {done ? "Subscribed" : "Subscribe"}
          <div
            style={{
              position: "absolute",
              inset: -4,
              borderRadius: 999,
              border: `3px solid ${accent}`,
              opacity: ripple > 0 ? 1 - ripple : 0,
              scale: `${1 + ripple * 0.18}`,
            }}
          />
        </div>
        <div
          style={{
            width: 76,
            height: 76,
            borderRadius: 38,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: C.panel,
            opacity: bell,
            translate: `0px ${(1 - bell) * 10}px`,
            boxShadow: glow(accent, bell),
          }}
        >
          <Icon name="bell" size={40} color={accent} strokeWidth={2} />
        </div>

        <svg
          width={46}
          height={56}
          viewBox="0 0 23 28"
          style={{
            position: "absolute",
            left: 120,
            top: 40,
            opacity: interpolate(frame, [pressAt - 24, pressAt - 16, pressAt + 30, pressAt + 40], [0, 1, 1, 0], clamp),
            translate: `${(1 - cursor) * 260}px ${(1 - cursor) * 180 + press * 3}px`,
            filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.6))",
          }}
        >
          <path d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 16 L18 16 Z" fill={C.white} stroke={C.bgDeep} strokeWidth={1.6} />
        </svg>
      </div>
    </div>
  );
};
