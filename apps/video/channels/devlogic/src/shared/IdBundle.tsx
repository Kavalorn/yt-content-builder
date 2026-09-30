import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type IdChip = {
  label: string;
  value: string;
  /** `resettable` identifiers take `next` at `resetAt`; `permanent` ones never change. */
  kind?: "resettable" | "permanent";
  next?: string;
};

/**
 * Identifiers that travel together, and why resetting one of them does not
 * make you someone new.
 *
 * One row: sender → the packet of identifiers it sends → the receiver, whose
 * card keeps a record of the resettable value it was given. At `resetAt` the
 * resettable chip turns over to its `next` value; the receiver's record gains
 * the new value *under* the old one, and a bracket labelled `joinLabel`
 * closes between them — the permanent identifiers riding in the same packet
 * are what tie the two together. That record-with-a-bracket is the claim, and
 * no flow diagram draws it: the join happens on the receiver's side.
 */
export const IdBundle: React.FC<{
  sender: React.ReactNode;
  senderSub?: string;
  receiver: React.ReactNode;
  ids: IdChip[];
  sendAt?: number;
  resetAt?: number;
  joinLabel?: string;
  width?: number;
  accent?: string;
  permanentColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  sender,
  senderSub,
  receiver,
  ids,
  sendAt,
  resetAt,
  joinLabel = "same person",
  width = 1640,
  accent = C.neon,
  permanentColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const sa = sendAt ?? delay + 16;
  const send = interpolate(frame, [sa, sa + 18], [0, 1], { ...clamp, easing: EASE_IO });
  const reset = resetAt === undefined ? 0 : interpolate(frame, [resetAt, resetAt + 14], [0, 1], { ...clamp, easing: EASE });
  const join = resetAt === undefined ? 0 : interpolate(frame, [resetAt + 18, resetAt + 34], [0, 1], { ...clamp, easing: EASE });
  const didReset = resetAt !== undefined && frame >= resetAt;
  const resettable = ids.find((c) => c.kind === "resettable");

  const senderW = 250;
  const recvW = 470;
  const packetW = width - senderW - recvW - 160;

  return (
    <div style={{ position: "relative", width, display: "flex", alignItems: "center", gap: 0, opacity: enter, ...style }}>
      <div style={{ width: senderW, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        {sender}
        {senderSub ? (
          <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>
            {senderSub}
          </div>
        ) : null}
      </div>
      <div style={{ width: 40, height: 3, background: `${C.gray}88` }} />
      <div
        style={{
          width: packetW,
          boxSizing: "border-box",
          padding: 18,
          borderRadius: 20,
          background: "rgba(14,17,21,0.92)",
          border: `2px solid ${C.panel}`,
          display: "flex",
          gap: 14,
        }}
      >
        {ids.map((c) => {
          const perm = c.kind === "permanent";
          const res = c.kind === "resettable";
          const a = perm ? permanentColor : res ? accent : C.gray;
          const lit = perm && didReset;
          return (
            <div
              key={c.label}
              style={{
                flex: 1,
                minWidth: 0,
                padding: "12px 16px",
                borderRadius: 14,
                border: `2px solid ${a}${lit ? "" : "77"}`,
                background: `${a}${lit ? "26" : "10"}`,
                boxShadow: lit ? glow(a, join) : "none",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontFamily: F.mono,
                  fontSize: 18,
                  letterSpacing: 2,
                  color: a,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {perm ? <Icon name="lock" size={18} color={a} strokeWidth={2} /> : null}
                {res ? <Icon name="repeat" size={18} color={a} strokeWidth={2} /> : null}
                {c.label}
              </div>
              <div style={{ position: "relative", height: 34, fontFamily: F.mono, fontSize: 26, color: C.white }}>
                <div style={{ position: "absolute", inset: 0, opacity: res ? 1 - reset : 1 }}>{c.value}</div>
                {res && c.next ? (
                  <div style={{ position: "absolute", inset: 0, opacity: reset, translate: `0px ${(1 - reset) * 12}px` }}>
                    {c.next}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "relative", width: 110, height: 3 }}>
        <div style={{ position: "absolute", left: 0, top: 0, height: 3, width: `${send * 100}%`, background: accent }} />
        <div
          style={{
            position: "absolute",
            right: 0,
            top: -7,
            width: 0,
            height: 0,
            borderTop: "8px solid transparent",
            borderBottom: "8px solid transparent",
            borderLeft: `12px solid ${accent}`,
            opacity: send,
          }}
        />
      </div>
      <div
        style={{
          position: "relative",
          width: recvW,
          boxSizing: "border-box",
          padding: "18px 24px",
          borderRadius: 20,
          background: "rgba(14,17,21,0.94)",
          border: `2px solid ${C.danger}`,
          boxShadow: glow(C.danger, 0.4 * send),
          display: "flex",
          flexDirection: "column",
          gap: 10,
          opacity: 0.4 + send * 0.6,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, display: "flex", alignItems: "center", gap: 12 }}>
          {receiver}
        </div>
        {resettable ? (
          <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 6, paddingRight: 150 }}>
            <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, opacity: send }}>{resettable.value}</div>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 24,
                color: accent,
                height: 30,
                opacity: join,
                translate: `0px ${(1 - join) * 10}px`,
              }}
            >
              {resettable.next ?? ""}
            </div>
            <div
              style={{
                position: "absolute",
                right: 0,
                top: 4,
                bottom: 4,
                display: "flex",
                alignItems: "center",
                gap: 10,
                opacity: join,
              }}
            >
              <div
                style={{
                  width: 14,
                  alignSelf: "stretch",
                  borderTop: `3px solid ${permanentColor}`,
                  borderBottom: `3px solid ${permanentColor}`,
                  borderRight: `3px solid ${permanentColor}`,
                  borderRadius: "0 8px 8px 0",
                }}
              />
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 17,
                  lineHeight: 1.2,
                  letterSpacing: 1,
                  color: permanentColor,
                  textTransform: "uppercase",
                  width: 110,
                }}
              >
                {joinLabel}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
