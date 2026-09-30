import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

const fade = (frame: number, at: number, dur = 12) =>
  interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

/**
 * The shoe ticket the whole film is built around: one customer message with
 * three separate problems in it, each drawn as the evidence a support agent
 * would actually look at — a delivery date that slipped, two size tags that
 * disagree, two identical lines on a card statement. It is three problems for
 * three different teams, which is exactly why routing it is hard.
 *
 * `k` sizes the whole card, so act 2 can bring the same ticket back smaller
 * next to the model's answer without redrawing it.
 */
export const TicketCard: React.FC<{
  delay?: number;
  /** Frames each of the three problems appears: late, size, double charge. */
  issueAt?: [number, number, number];
  width?: number;
  k?: number;
  style?: React.CSSProperties;
}> = ({ delay = 0, issueAt = [10, 20, 30], width = 900, k = 1, style }) => {
  const frame = useCurrentFrame();
  const e = fade(frame, delay, 14);

  const row = (at: number, icon: IconName, tint: string, body: React.ReactNode, key: string) => {
    const r = fade(frame, at);
    return (
      <div
        key={key}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 26 * k,
          padding: `${18 * k}px ${24 * k}px`,
          borderRadius: 16 * k,
          background: `${C.panel}aa`,
          border: `1px solid ${tint}44`,
          opacity: r,
          translate: `0px ${(1 - r) * 18}px`,
        }}
      >
        <div
          style={{
            width: 64 * k,
            height: 64 * k,
            borderRadius: 14 * k,
            background: `${tint}1c`,
            border: `1px solid ${tint}66`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon name={icon} size={36 * k} color={tint} strokeWidth={1.8} />
        </div>
        {body}
      </div>
    );
  };

  const tag = (text: string, tint: string, struck = false) => (
    <div
      style={{
        fontFamily: F.mono,
        fontSize: 28 * k,
        color: tint,
        padding: `${6 * k}px ${16 * k}px`,
        borderRadius: 10 * k,
        border: `1px solid ${tint}77`,
        background: `${tint}14`,
        textDecoration: struck ? "line-through" : "none",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );

  const label = (text: string) => (
    <div
      style={{
        fontFamily: F.mono,
        fontSize: 20 * k,
        letterSpacing: 2,
        textTransform: "uppercase",
        color: C.gray,
        width: 170 * k,
        flexShrink: 0,
      }}
    >
      {text}
    </div>
  );

  const [lateAt, sizeAt, chargeAt] = issueAt;
  const dup = fade(frame, chargeAt + 14, 10);

  return (
    <div
      style={{
        width,
        padding: 34 * k,
        borderRadius: 26 * k,
        background: `linear-gradient(180deg, ${C.panel}ee, ${C.bg}f2)`,
        border: `1px solid ${C.teal}66`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.45), ${glow(C.teal, 0.4)}`,
        display: "flex",
        flexDirection: "column",
        gap: 18 * k,
        opacity: e,
        translate: `0px ${(1 - e) * 30}px`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 * k, marginBottom: 6 * k }}>
        <div
          style={{
            width: 58 * k,
            height: 58 * k,
            borderRadius: 999,
            background: `linear-gradient(135deg, ${C.teal}, ${C.panel})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: 24 * k,
            color: C.white,
          }}
        >
          JR
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 * k }}>
          <div style={{ fontFamily: F.bold, fontSize: 30 * k, color: C.white }}>New ticket</div>
          <div style={{ fontFamily: F.mono, fontSize: 20 * k, color: C.gray }}>
            #48213 · order: running shoes
          </div>
        </div>
        <div style={{ flex: 1 }} />
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20 * k,
            color: C.bg,
            background: C.neon,
            padding: `${4 * k}px ${12 * k}px`,
            borderRadius: 8 * k,
            letterSpacing: 2,
          }}
        >
          UNASSIGNED
        </div>
      </div>

      {row(
        lateAt,
        "clock",
        C.qwen,
        <div style={{ display: "flex", alignItems: "center", gap: 18 * k }}>
          {label("delivery")}
          {tag("due Mar 3", C.gray, true)}
          <Icon name="repeat" size={26 * k} color={C.gray} />
          {tag("Mar 17 · +14 days", C.qwen)}
        </div>,
        "late",
      )}
      {row(
        sizeAt,
        "box",
        C.qwen,
        <div style={{ display: "flex", alignItems: "center", gap: 18 * k }}>
          {label("size")}
          {tag("ordered EU 42", C.gray)}
          <span style={{ fontFamily: F.bold, fontSize: 34 * k, color: C.danger }}>≠</span>
          {tag("got EU 44", C.qwen)}
        </div>,
        "size",
      )}
      {row(
        chargeAt,
        "dollar",
        C.danger,
        <div style={{ display: "flex", alignItems: "center", gap: 18 * k, flex: 1 }}>
          {label("card")}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 * k, flex: 1 }}>
            {[0, 1].map((i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: F.mono,
                  fontSize: 24 * k,
                  color: i === 1 ? C.danger : C.white,
                  opacity: i === 1 ? dup : 1,
                }}
              >
                <span>SHOE STORE</span>
                <span>−$129.00</span>
              </div>
            ))}
          </div>
          <div style={{ opacity: dup }}>{tag("×2", C.danger)}</div>
        </div>,
        "charge",
      )}
    </div>
  );
};
