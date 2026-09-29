import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

/** Which connector the board leaves the factory with. */
export type BoardEdge = "pcie" | "sxm";

/** Memory packages, in board-relative coordinates, arranged around the die. */
const MEM_SLOTS: [number, number][] = [
  [0.28, 0.13],
  [0.4, 0.13],
  [0.52, 0.13],
  [0.64, 0.13],
  [0.28, 0.72],
  [0.4, 0.72],
  [0.52, 0.72],
  [0.64, 0.72],
  [0.16, 0.28],
  [0.16, 0.57],
  [0.76, 0.28],
  [0.76, 0.57],
];

/**
 * An add-in accelerator as the physical board it is: bare PCB, the die in the
 * middle, memory packages around it, power header, and the connector along the
 * bottom edge — optionally above the socket it is supposed to go into.
 *
 * `SiliconDie` draws what is inside one chip and `ServerRack` draws the
 * enclosure a chip ends up in; neither can make the claim a consumer hardware
 * film keeps having to make, which is about the *card*: that the expensive part
 * is the ring of memory packages rather than the die, and that whether the
 * thing goes into the machine you already own is decided by a strip of contacts
 * at the bottom. Hence `edge` and `slot` as separate props: a mismatch is drawn
 * as the gap it physically is, with the socket left empty, instead of a caption
 * asserting incompatibility over a picture where everything looks fine.
 *
 * `struck` is the other recurring beat — a card that is still on screen but no
 * longer the answer — so the board keeps its place and takes a strike rather
 * than being cut away.
 */
export const GpuBoard: React.FC<{
  label?: string;
  sub?: string;
  /** Contact strip along the bottom edge. */
  edge?: BoardEdge;
  /** Socket drawn under the board. Different from `edge` reads as "no". */
  slot?: BoardEdge;
  slotLabel?: string;
  /** Mono pills under the caption — "24 GB", "350 W", "2020". */
  tags?: string[];
  /** How many memory packages sit around the die. Max 12. */
  mem?: number;
  /** Tint for the memory packages when they are the subject. */
  memAccent?: string;
  /** Draws the 8-pin power header in the top-right corner. */
  power?: boolean;
  accent?: string;
  width?: number;
  /** Board height as a share of its width. Server modules are squarer. */
  aspect?: number;
  struck?: boolean;
  struckAt?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  label,
  sub,
  edge = "pcie",
  slot,
  slotLabel,
  tags,
  mem = 8,
  memAccent,
  power = true,
  accent = C.neon,
  width = 620,
  aspect = 0.44,
  struck = false,
  struckAt = 0,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const height = width * aspect;
  const chip = width * 0.062;
  const memTone = memAccent ?? C.teal;

  const enter = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const strike = struck
    ? interpolate(frame, [struckAt, struckAt + 16], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE,
      })
    : 0;

  const fits = slot === undefined ? null : slot === edge;
  // A card that does not mate hovers above its socket. The distance is the
  // whole argument, so it is a real gap and not a colour change.
  const gap = fits === false ? height * 0.22 : 0;
  const socketTone = fits ? accent : C.danger;

  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: enter,
        transform: `translateY(${(1 - enter) * 22}px)`,
        ...style,
      }}
    >
      {label ? (
        <div
          style={{
            fontFamily: F.bold,
            fontSize: Math.max(24, width * 0.055),
            color: struck && strike > 0.5 ? C.gray : C.white,
            marginBottom: 6,
            textAlign: "center",
          }}
        >
          {label}
        </div>
      ) : null}
      {sub ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: Math.max(16, width * 0.032),
            letterSpacing: 2,
            color: C.gray,
            marginBottom: 16,
            textAlign: "center",
          }}
        >
          {sub}
        </div>
      ) : null}

      {/* the board */}
      <div
        style={{
          position: "relative",
          width,
          height,
          borderRadius: width * 0.02,
          background: `linear-gradient(150deg, #232B33 0%, #151A1F 100%)`,
          border: `1px solid ${struck && strike > 0.5 ? C.danger : accent}55`,
          boxShadow: `0 22px 54px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03) inset`,
          opacity: struck ? 1 - strike * 0.35 : 1,
        }}
      >
        {/* the die */}
        <div
          style={{
            position: "absolute",
            left: width * 0.345,
            top: height * 0.42 - width * 0.095,
            width: width * 0.19,
            height: width * 0.19,
            borderRadius: width * 0.008,
            background: `linear-gradient(140deg, ${accent}33, ${accent}12)`,
            border: `1px solid ${accent}aa`,
            boxShadow: glow(accent, 0.7),
          }}
        />

        {/* memory packages */}
        {MEM_SLOTS.slice(0, Math.min(mem, MEM_SLOTS.length)).map(([x, y], i) => (
          <div
            key={`m-${i}`}
            style={{
              position: "absolute",
              left: x * width - chip / 2,
              top: y * height - chip / 2,
              width: chip,
              height: chip,
              borderRadius: 3,
              background: `${memTone}26`,
              border: `1px solid ${memTone}99`,
              boxShadow: memAccent ? glow(memTone, 0.45) : "none",
            }}
          />
        ))}

        {/* voltage regulation, right end */}
        {[0, 1, 2, 3].map((i) => (
          <div
            key={`v-${i}`}
            style={{
              position: "absolute",
              left: width * (0.87 + i * 0.028),
              top: height * 0.3,
              width: width * 0.016,
              height: height * 0.4,
              borderRadius: 2,
              background: `${C.gray}33`,
              border: `1px solid ${C.gray}55`,
            }}
          />
        ))}

        {/* power header */}
        {power ? (
          <div
            style={{
              position: "absolute",
              right: width * 0.03,
              top: height * 0.07,
              display: "flex",
              gap: 2,
              padding: 3,
              borderRadius: 3,
              background: "rgba(0,0,0,0.5)",
              border: `1px solid ${C.gray}55`,
            }}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <div
                key={i}
                style={{
                  width: width * 0.011,
                  height: width * 0.02,
                  background: `${C.gray}66`,
                }}
              />
            ))}
          </div>
        ) : null}

        {/* the I/O bracket only exists on a desktop card */}
        {edge === "pcie" ? (
          <div
            style={{
              position: "absolute",
              left: -width * 0.022,
              top: height * 0.06,
              width: width * 0.022,
              height: height * 0.88,
              borderRadius: 2,
              background: `${C.gray}44`,
              border: `1px solid ${C.gray}66`,
            }}
          />
        ) : null}

        {/* the contact strip */}
        {edge === "pcie" ? (
          <PcieFingers width={width} height={height} />
        ) : (
          <SxmPads width={width} height={height} />
        )}

        {strike > 0 ? (
          <svg
            width={width}
            height={height}
            style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
          >
            <line
              x1={width * 0.04}
              y1={height * 0.9}
              x2={width * 0.04 + width * 0.92 * strike}
              y2={height * 0.9 - height * 0.8 * strike}
              stroke={C.danger}
              strokeWidth={6}
              strokeLinecap="round"
              style={{ filter: `drop-shadow(0 0 12px ${C.danger}aa)` }}
            />
          </svg>
        ) : null}
      </div>

      {/* the socket it is meant to go into */}
      {slot !== undefined ? (
        <div style={{ width }}>
          {/* The air between a module and a socket it will never enter. The
              fingers of a card that does fit stick out past the board and land
              inside the socket instead, with no spacer at all. */}
          {fits === false ? (
            <div
              style={{
                height: gap,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="cross" size={Math.max(22, width * 0.05)} color={C.danger} />
            </div>
          ) : null}
          <div
            style={{
              width: slot === "pcie" ? width * 0.62 : width * 0.9,
              height: height * 0.13,
              marginLeft: slot === "pcie" ? width * 0.04 : width * 0.05,
              borderRadius: 4,
              background: `${socketTone}1A`,
              border: `1px solid ${socketTone}${fits ? "cc" : "88"}`,
              boxShadow: fits ? glow(socketTone, 0.6) : "none",
              display: "flex",
              alignItems: "center",
              gap: 3,
              padding: "0 8px",
            }}
          >
            {Array.from({ length: slot === "pcie" ? 34 : 60 }, (_, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: "42%",
                  background: `${socketTone}${fits ? "66" : "33"}`,
                  marginLeft: slot === "pcie" && i === 11 ? width * 0.02 : 0,
                }}
              />
            ))}
          </div>
          {slotLabel ? (
            <div
              style={{
                fontFamily: F.mono,
                fontSize: Math.max(15, width * 0.03),
                letterSpacing: 2,
                color: fits ? C.gray : C.danger,
                marginTop: 12,
                marginLeft: width * 0.05,
              }}
            >
              {slotLabel}
            </div>
          ) : null}
        </div>
      ) : null}

      {tags && tags.length ? (
        <div
          style={{
            display: "flex",
            gap: 12,
            marginTop: 22,
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          {tags.map((t, i) => (
            <span
              key={t}
              style={{
                fontFamily: F.mono,
                fontSize: Math.max(16, width * 0.033),
                letterSpacing: 1.5,
                color: accent,
                padding: "6px 14px",
                borderRadius: 999,
                background: `${accent}12`,
                border: `1px solid ${accent}55`,
                opacity: interpolate(
                  frame,
                  [delay + 10 + i * 6, delay + 24 + i * 6],
                  [0, 1],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                ),
              }}
            >
              {t}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
};

/** Keyed golden fingers: the x1 run, the notch, then the long run. */
const PcieFingers: React.FC<{ width: number; height: number }> = ({
  width,
  height,
}) => (
  <div
    style={{
      position: "absolute",
      left: width * 0.04,
      bottom: -height * 0.055,
      width: width * 0.62,
      height: height * 0.11,
      display: "flex",
      gap: 3,
    }}
  >
    {Array.from({ length: 34 }, (_, i) => (
      <div
        key={i}
        style={{
          flex: 1,
          borderRadius: "0 0 2px 2px",
          background: `linear-gradient(180deg, ${C.qwen}dd, ${C.qwen}77)`,
          marginLeft: i === 11 ? width * 0.02 : 0,
        }}
      />
    ))}
  </div>
);

/** A mezzanine land grid: flat pads on the underside, nothing to plug in. */
const SxmPads: React.FC<{ width: number; height: number }> = ({
  width,
  height,
}) => (
  <div
    style={{
      position: "absolute",
      left: width * 0.05,
      bottom: height * 0.03,
      width: width * 0.9,
      display: "grid",
      gridTemplateColumns: "repeat(30, 1fr)",
      gap: 2,
    }}
  >
    {Array.from({ length: 60 }, (_, i) => (
      <div
        key={i}
        style={{
          height: width * 0.008,
          borderRadius: 1,
          background: `${C.gray}66`,
        }}
      />
    ))}
  </div>
);
