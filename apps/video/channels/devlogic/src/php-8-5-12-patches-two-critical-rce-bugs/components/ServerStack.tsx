import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";

type Slab = {
  label: string;
  sub?: string;
  /** Apache mark sits on this slab when true. */
  logo?: boolean;
};

/**
 * The hook of the film: one request flying at a layered server, and the layer
 * it detonates in. Three slabs top-to-bottom — the site's own application, the
 * PHP engine, and Apache with mod_php underneath — a packet enters from the
 * left, strikes the engine slab (`breachAt`), and the engine turns red while
 * the application slab above it stays dark and labelled as never-run.
 *
 * Specific to this video (PHP's own-code-never-runs breach), so it lives here
 * rather than in shared/: no other film needs "the layer below your code is
 * the one that falls".
 */
export const ServerStack: React.FC<{
  packetAt: number;
  breachAt: number;
  packetLabel?: string;
  appTag?: string;
  verdict?: string;
  verdictAt?: number;
}> = ({ packetAt, breachAt, packetLabel = "1 request", appTag = "0 lines run", verdict, verdictAt }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  const W = 820;
  const H = 120;
  const GAP = 20;
  const slabs: Slab[] = [
    { label: "Your application", sub: "site code · plugins" },
    { label: "PHP engine", sub: "request setup" },
    { label: "Apache · mod_php", sub: "default config", logo: true },
  ];
  // Vertical centre of each slab inside the column.
  const cy = (i: number) => i * (H + GAP) + H / 2;
  const engineY = cy(1);

  // The packet flies in from the left to the engine slab.
  const travel = interpolate(frame, [packetAt, breachAt], [0, 1], { ...clamp, easing: EASE_IO });
  const packetX = interpolate(travel, [0, 1], [-160, W / 2 - 20]);
  const packetVisible = frame >= packetAt && frame < breachAt + 6;

  const breach = interpolate(frame, [breachAt, breachAt + 16], [0, 1], { ...clamp, easing: EASE });
  const vAt = verdictAt ?? breachAt + 14;
  const vshow = interpolate(frame, [vAt, vAt + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ position: "relative", width: W, height: slabs.length * (H + GAP) - GAP }}>
      {slabs.map((s, i) => {
        const isEngine = i === 1;
        const isApp = i === 0;
        const enter = interpolate(frame, [i * 6, i * 6 + 14], [0, 1], { ...clamp, easing: EASE });
        const red = isEngine ? breach : 0;
        return (
          <div
            key={s.label}
            style={{
              position: "absolute",
              top: i * (H + GAP),
              left: 0,
              width: W,
              height: H,
              opacity: enter,
              translate: `0px ${interpolate(enter, [0, 1], [18, 0])}px`,
              borderRadius: 16,
              background: isEngine
                ? `linear-gradient(90deg, ${C.panel}, ${C.bg})`
                : C.panelSoft,
              border: `1px solid ${
                isEngine ? `rgba(255,107,107,${0.3 + red * 0.6})` : isApp ? C.panel : `${C.neon}44`
              }`,
              boxShadow: isEngine && red > 0 ? glow(C.danger, 0.5 + red) : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 34px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              {s.logo ? (
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 12,
                    background: "#F4F6F8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Img
                    src={staticFile("resources/yt-video-67/logos/apache.svg")}
                    style={{ width: 38, height: 38 }}
                  />
                </div>
              ) : null}
              <div>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 32,
                    color: isApp ? C.gray : C.white,
                    textShadow: isEngine && red > 0 ? textGlow(C.danger, red) : "none",
                  }}
                >
                  {s.label}
                </div>
                {s.sub ? (
                  <div style={{ fontFamily: F.mono, fontSize: 17, color: C.gray, marginTop: 4 }}>
                    {s.sub}
                  </div>
                ) : null}
              </div>
            </div>
            {isApp ? (
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 16,
                  letterSpacing: 1,
                  color: C.gray,
                  border: `1px solid ${C.panel}`,
                  borderRadius: 999,
                  padding: "6px 14px",
                }}
              >
                {appTag}
              </div>
            ) : null}
            {isEngine && red > 0.4 ? (
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 26,
                  letterSpacing: 3,
                  color: C.danger,
                  opacity: red,
                  textShadow: textGlow(C.danger, red),
                }}
              >
                RCE
              </div>
            ) : null}
          </div>
        );
      })}

      {/* The request packet. */}
      {packetVisible ? (
        <div
          style={{
            position: "absolute",
            top: engineY - 22,
            left: packetX,
            width: 148,
            height: 44,
            borderRadius: 10,
            background: `linear-gradient(90deg, ${C.neon}, ${C.teal})`,
            boxShadow: glow(C.neon, 1),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: 20,
            color: C.bgDeep,
          }}
        >
          {packetLabel}
        </div>
      ) : null}

      {verdict ? (
        <div
          style={{
            position: "absolute",
            top: slabs.length * (H + GAP) - GAP + 26,
            left: 0,
            width: W,
            textAlign: "center",
            opacity: vshow,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 1,
            color: C.danger,
          }}
        >
          {verdict}
        </div>
      ) : null}
    </div>
  );
};
