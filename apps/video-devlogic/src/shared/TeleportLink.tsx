import React from "react";
import { interpolate, Sequence, useCurrentFrame } from "remotion";
import { VoiceOrb } from "./ModelBadge";
import { C, EASE, F, glow } from "./theme";

/**
 * The teleportation protocol as a picture: two endpoints, and the two channels
 * that actually run between them — a pre-shared entanglement channel (dashed,
 * dim, carries nothing on its own) and an ordinary classical channel (solid,
 * amber, the only thing in this component that ever animates across the gap).
 *
 * Exists because `FlowChain` slides a token *along* its arrows, and a token
 * crossing the gap is the one animation this subject must never show: the
 * state does not travel. Here the state marker at A **extinguishes on the same
 * frame** the marker at B ignites — a hard 1-frame swap, never a tween, so the
 * viewer reads "rebuilt over there" rather than "flew over there". That is also
 * why it obeys rule 5 for free: there is nothing to zoom.
 *
 * Phases:
 * - `idle`     — A is lit, the channels just sit there.
 * - `measure`  — A is read at `at`. With `consumeSource` the marker dies and
 *                leaves a dead grey socket. B stays empty: measuring is not
 *                sending.
 * - `send`     — the classical message sweeps A → B over `sendFrames`, and B
 *                ignites when it lands. The wait is the point.
 * - `rebuild`  — A out / B lit on frame `at`. Nothing crosses.
 */
export type TeleportPhase = "idle" | "measure" | "send" | "rebuild";

export const TeleportLink: React.FC<{
  /** Endpoint labels. */
  a: string;
  b: string;
  phase?: TeleportPhase;
  /** Frame — relative to this component — the phase's event fires on. */
  at?: number;
  /** Length of the classical sweep in `send`, in frames. */
  sendFrames?: number;
  /** Leave a dead socket at A once it has been read. */
  consumeSource?: boolean;
  /** Colour of the quantum state itself. */
  accent?: string;
  /** Colour of the classical channel — the boring lane that charges the bill. */
  classical?: string;
  /** Grey stamp across the middle. For what the voice does not say. */
  note?: string;
  /** Frame the whole thing appears on. */
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  a,
  b,
  phase = "idle",
  at = 0,
  sendFrames = 12,
  consumeSource = false,
  accent = C.neon,
  classical = C.qwen,
  note,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const W = 1520;
  const H = 380;
  const SOCKET = 170;
  const AX = 140;
  const BX = W - 140;
  const CY = 180;
  const gapL = AX + SOCKET / 2 + 30;
  const gapR = BX - SOCKET / 2 - 30;
  const gapW = gapR - gapL;

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // The channels are pre-existing infrastructure, so they draw themselves in
  // right behind the endpoints rather than waiting for the event.
  const draw = interpolate(frame, [delay + 6, delay + 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // The one frame the state changes hands. In `send` it is when the classical
  // message lands, everywhere else it is the event frame itself.
  const landing = phase === "send" ? at + sendFrames : at;

  // A goes out when the state leaves it (`rebuild`) or when the readout has
  // consumed it. `null` means it never goes out.
  const aDies: number | null =
    phase === "rebuild" || (consumeSource && phase !== "idle") ? landing : null;
  const bLives: number | null =
    phase === "rebuild" || phase === "send" ? landing : null;

  const sweep =
    phase === "send"
      ? interpolate(frame, [at, at + sendFrames], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;
  const sweeping = phase === "send" && frame >= at && frame < at + sendFrames;

  // Entanglement is alive but idle — a slow breath, not a transfer.
  const breath = 0.5 + 0.5 * Math.sin(((frame - delay) / 30) * 1.6);

  return (
    <div
      style={{
        position: "relative",
        width: W,
        height: H,
        opacity: enter,
        ...style,
      }}
    >
      {/* ── entanglement channel: present, dashed, and by itself useless ── */}
      <Channel
        left={gapL}
        top={CY - 62}
        width={gapW * draw}
        label="ENTANGLED PAIR"
        labelColor={C.gray}
        body={{
          height: 2,
          background: `repeating-linear-gradient(90deg, ${accent}88 0px, ${accent}88 14px, transparent 14px, transparent 28px)`,
          opacity: 0.35 + breath * 0.35,
        }}
      />

      {/* ── classical channel: the ordinary radio link, and the only thing
             allowed to move across the gap ── */}
      <Channel
        left={gapL}
        top={CY + 58}
        width={gapW * draw}
        label="CLASSICAL RADIO"
        labelColor={sweeping ? classical : C.gray}
        body={{
          height: 3,
          background: `${classical}${sweeping ? "55" : "22"}`,
        }}
      >
        {sweeping ? (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: sweep * Math.max(0, gapW - 220),
              width: 220,
              height: 3,
              background: `linear-gradient(90deg, transparent, ${classical}, transparent)`,
              boxShadow: glow(classical, 1.2),
            }}
          />
        ) : null}
      </Channel>

      {note ? (
        <div
          style={{
            position: "absolute",
            left: gapL,
            top: CY - 16,
            width: gapW,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: C.gray,
            opacity: draw,
          }}
        >
          {note}
        </div>
      ) : null}

      <Endpoint x={AX} y={CY} size={SOCKET} label={a} accent={accent}>
        {aDies !== null && aDies <= 0 ? null : (
          <Sequence durationInFrames={aDies ?? undefined} layout="none">
            <Marker accent={accent} size={SOCKET} />
          </Sequence>
        )}
      </Endpoint>

      <Endpoint x={BX} y={CY} size={SOCKET} label={b} accent={accent}>
        {bLives === null ? null : (
          <Sequence from={bLives} layout="none">
            <Marker accent={accent} size={SOCKET} />
          </Sequence>
        )}
      </Endpoint>
    </div>
  );
};

/**
 * The state marker. Wrapped in a Sequence by the caller, so inside here the
 * clock starts at 0 on the frame it should appear; the negative delay cancels
 * `VoiceOrb`'s own 18-frame entrance so it is already at full brightness on
 * that first frame. The ignition has to be instantaneous — a fade in would
 * read as arrival, which is the physics this component exists to deny.
 */
const Marker: React.FC<{ accent: string; size: number }> = ({
  accent,
  size,
}) => <VoiceOrb accent={accent} size={size} delay={-18} />;

/** Socket + label. The socket stays visible when the marker is gone — an empty
 * mount is what "the original did not survive" looks like. */
const Endpoint: React.FC<{
  x: number;
  y: number;
  size: number;
  label: string;
  accent: string;
  children?: React.ReactNode;
}> = ({ x, y, size, label, accent, children }) => (
  <div
    style={{
      position: "absolute",
      left: x - size / 2,
      top: y - size / 2,
      width: size,
    }}
  >
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          border: `2px dashed ${C.gray}44`,
          background: `${C.panel}55`,
        }}
      />
      <div style={{ position: "absolute", inset: 0 }}>{children}</div>
    </div>
    <div
      style={{
        marginTop: 26,
        textAlign: "center",
        fontFamily: F.bold,
        fontSize: 34,
        letterSpacing: 2,
        color: C.white,
      }}
    >
      {label}
    </div>
    <div
      style={{
        marginTop: 8,
        height: 2,
        background: `${accent}33`,
      }}
    />
  </div>
);

/** One labelled lane across the gap. */
const Channel: React.FC<{
  left: number;
  top: number;
  width: number;
  label: string;
  labelColor: string;
  body: React.CSSProperties;
  children?: React.ReactNode;
}> = ({ left, top, width, label, labelColor, body, children }) => (
  <div style={{ position: "absolute", left, top, width }}>
    <div
      style={{
        fontFamily: F.mono,
        fontSize: 18,
        letterSpacing: 3,
        color: labelColor,
        marginBottom: 10,
      }}
    >
      {label}
    </div>
    <div style={{ position: "relative", width: "100%", ...body }}>
      {children}
    </div>
  </div>
);
