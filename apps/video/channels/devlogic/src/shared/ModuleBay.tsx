import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, mixHex } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type BaySide = "left" | "right" | "bottom";

export type ModuleBayItem = {
  /** Optional: a bay can stand as an icon only until the narration names it. */
  label?: string;
  sub?: string;
  icon?: IconName;
  side: BaySide;
  /** Frame the bay appears. Defaults to its stagger slot. */
  at?: number;
  /** Frame the name is written, if later than the bay itself. */
  labelAt?: number;
  /** Empty outline from the first frame. */
  empty?: boolean;
  /** Frame the bay goes from installed to an empty outline. */
  emptyAt?: number;
};

/**
 * A complete system drawn as a chassis: one core module in the middle and the
 * bays around it, wired in, with live pulses running from every installed bay
 * into the core — and the two moves a "partial release" story keeps needing:
 * the core lifted out on its own (`liftAt`), and bays that turn into empty
 * dashed outlines (`emptyAt`) while keeping their place and their name.
 *
 * `Ledger` can say a requirement is missing, but only as a row in a list; it
 * cannot say *where* the missing thing sat or what it was wired to. `HubSpokes`
 * has the centre-and-satellites shape, but its satellites are delivery
 * surfaces, never absent. `LayerStack` is a physical cross-section. None of
 * them shows a machine with holes in it, which is the claim when a vendor
 * open-sources the engine and not the service around it: the empty bays stay
 * on screen at full size, so the viewer measures the gap rather than being
 * told about it. `alertAt` brightens the empty outlines when the film turns
 * its attention to them.
 *
 * Bays sit left, right and along the bottom; the core lifts *up*, out of the
 * chassis, so leave `liftBy` pixels of room above the component.
 */
export const ModuleBay: React.FC<{
  core: { label: string; sub?: string; icon?: IconName; mark?: React.ReactNode };
  /** Rendered inside the core under its name — feature chips, a status. */
  coreContent?: React.ReactNode;
  coreLabelAt?: number;
  bays: ModuleBayItem[];
  /** Caption in the chassis' top-left corner, and a mark before it. */
  label?: string;
  mark?: React.ReactNode;
  emptyLabel?: string;
  liftAt?: number;
  liftBy?: number;
  liftLabel?: string;
  /** Frame the pulses start running along the wires of installed bays. */
  pulseAt?: number;
  alertAt?: number;
  alertColor?: string;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  core,
  coreContent,
  coreLabelAt,
  bays,
  label,
  mark,
  emptyLabel = "not included",
  liftAt,
  liftBy = 250,
  liftLabel,
  pulseAt,
  alertAt,
  alertColor = C.danger,
  width = 1500,
  height = 680,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  const pad = 34;
  const head = label ? 58 : 0;
  const hasBottom = bays.some((b) => b.side === "bottom");
  const sideW = Math.round(width * 0.235);
  const bottomH = Math.round(height * 0.2);
  const gap = 70;
  const top = pad + head;
  const sideBottom = height - pad - (hasBottom ? bottomH + 40 : 0);
  const sideH = sideBottom - top;

  const rectOf = (side: BaySide) =>
    side === "left"
      ? { x: pad, y: top, w: sideW, h: sideH }
      : side === "right"
        ? { x: width - pad - sideW, y: top, w: sideW, h: sideH }
        : { x: pad, y: height - pad - bottomH, w: width - 2 * pad, h: bottomH };
  const coreRect = { x: pad + sideW + gap, y: top, w: width - 2 * (pad + sideW + gap), h: sideH };

  const wireOf = (side: BaySide, r: { x: number; y: number; w: number; h: number }) => {
    const midY = coreRect.y + coreRect.h / 2;
    if (side === "left") return { x1: r.x + r.w, y1: midY, x2: coreRect.x, y2: midY };
    if (side === "right") return { x1: r.x, y1: midY, x2: coreRect.x + coreRect.w, y2: midY };
    const cx = coreRect.x + coreRect.w / 2;
    return { x1: cx, y1: r.y, x2: cx, y2: coreRect.y + coreRect.h };
  };

  const lift =
    liftAt === undefined
      ? 0
      : interpolate(frame, [liftAt, liftAt + 30], [0, 1], { ...clamp, easing: EASE });
  const liftTag =
    liftAt === undefined ? 0 : interpolate(frame, [liftAt + 16, liftAt + 30], [0, 1], { ...clamp, easing: EASE });
  const alert =
    alertAt === undefined ? 0 : interpolate(frame, [alertAt, alertAt + 16], [0, 1], { ...clamp, easing: EASE });
  const coreName =
    coreLabelAt === undefined
      ? 1
      : interpolate(frame, [coreLabelAt, coreLabelAt + 14], [0, 1], { ...clamp, easing: EASE });

  const state = bays.map((b, i) => {
    const at = b.at ?? delay + 10 + i * stagger;
    const shown = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
    const empty = b.empty
      ? 1
      : b.emptyAt === undefined
        ? 0
        : interpolate(frame, [b.emptyAt, b.emptyAt + 18], [0, 1], { ...clamp, easing: EASE });
    const named =
      b.labelAt === undefined
        ? 1
        : interpolate(frame, [b.labelAt, b.labelAt + 12], [0, 1], { ...clamp, easing: EASE });
    return { at, shown, empty, named, rect: rectOf(b.side) };
  });

  const outline = mixHex(C.gray, alertColor, alert);

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      {/* Chassis */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 26,
          border: `2px solid ${C.panel}`,
          background: "linear-gradient(180deg, rgba(42,50,58,0.38), rgba(14,17,21,0.55))",
          boxShadow: "inset 0 0 60px rgba(0,0,0,0.35)",
        }}
      />
      {label ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            top: pad - 6,
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          {mark}
          {label}
        </div>
      ) : null}

      {/* Wires and pulses */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {bays.map((b, i) => {
          const s = state[i];
          const w = wireOf(b.side, s.rect);
          const live = 1 - s.empty;
          const dots = pulseAt === undefined || frame < pulseAt ? [] : [0, 0.5];
          return (
            <g key={i} opacity={s.shown}>
              <line
                x1={w.x1}
                y1={w.y1}
                x2={w.x2}
                y2={w.y2}
                stroke={mixHex(outline, accent, live)}
                strokeOpacity={0.35 + live * 0.4}
                strokeWidth={3}
                strokeDasharray={live > 0.5 ? undefined : "8 10"}
              />
              {dots.map((k) => {
                const t = (((frame - (pulseAt ?? 0)) / 34 + k + i * 0.21) % 1 + 1) % 1;
                return (
                  <circle
                    key={k}
                    cx={w.x1 + (w.x2 - w.x1) * t}
                    cy={w.y1 + (w.y2 - w.y1) * t}
                    r={6}
                    fill={accent}
                    opacity={live * Math.sin(Math.PI * t)}
                    style={{ filter: `drop-shadow(0 0 6px ${accent})` }}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* Bays */}
      {bays.map((b, i) => {
        const s = state[i];
        const { x, y, w, h } = s.rect;
        const ink = mixHex(C.white, C.gray, s.empty);
        const horizontal = b.side === "bottom";
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: w,
              height: h,
              opacity: s.shown,
              translate: `0px ${(1 - s.shown) * 18}px`,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 18,
                background: `linear-gradient(180deg, ${accent}24, rgba(42,50,58,0.75))`,
                border: `2px solid ${accent}88`,
                boxShadow: glow(accent, 0.45),
                opacity: 1 - s.empty,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 18,
                border: `2px dashed ${outline}`,
                background:
                  "repeating-linear-gradient(135deg, transparent 0 16px, rgba(160,170,178,0.07) 16px 18px)",
                boxShadow: alert > 0 ? glow(alertColor, alert * 0.5) : undefined,
                opacity: s.empty,
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: horizontal ? "row" : "column",
                alignItems: "center",
                justifyContent: "center",
                gap: horizontal ? 24 : 16,
                padding: 20,
                textAlign: "center",
              }}
            >
              {b.icon ? (
                <Icon
                  name={b.icon}
                  size={b.label ? 50 : 70}
                  color={mixHex(accent, C.gray, s.empty)}
                  strokeWidth={1.6}
                />
              ) : null}
              {b.label ? (
                <div style={{ opacity: s.named, display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ fontFamily: F.bold, fontSize: 32, color: ink, lineHeight: 1.12 }}>{b.label}</div>
                  {b.sub ? (
                    <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 1 }}>{b.sub}</div>
                  ) : null}
                </div>
              ) : null}
            </div>
            {emptyLabel ? (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: -15,
                  translate: "-50% 0px",
                  padding: "4px 14px",
                  borderRadius: 8,
                  background: C.bg,
                  border: `1px solid ${mixHex(C.gray, alertColor, 0.4 + alert * 0.6)}`,
                  fontFamily: F.mono,
                  fontSize: 16,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: mixHex(C.gray, alertColor, 0.5 + alert * 0.5),
                  whiteSpace: "nowrap",
                  opacity: s.empty,
                }}
              >
                {emptyLabel}
              </div>
            ) : null}
          </div>
        );
      })}

      {/* The socket the core leaves behind */}
      <div
        style={{
          position: "absolute",
          left: coreRect.x,
          top: coreRect.y,
          width: coreRect.w,
          height: coreRect.h,
          borderRadius: 22,
          border: `2px dashed ${accent}66`,
          opacity: lift * 0.8,
        }}
      />

      {/* Core */}
      <div
        style={{
          position: "absolute",
          left: coreRect.x,
          top: coreRect.y,
          width: coreRect.w,
          height: coreRect.h,
          translate: `0px ${-lift * liftBy}px`,
          borderRadius: 22,
          background: `linear-gradient(180deg, ${accent}30, rgba(26,30,35,0.94))`,
          border: `2px solid ${accent}`,
          boxShadow: `${glow(accent, 0.8 + lift * 0.7)}, 0 ${20 + lift * 30}px 60px rgba(0,0,0,0.5)`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          padding: 24,
        }}
      >
        {core.icon ? <Icon name={core.icon} size={64} color={accent} strokeWidth={1.5} /> : null}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            opacity: coreName,
            translate: `0px ${(1 - coreName) * 10}px`,
          }}
        >
          {core.mark}
          <div style={{ fontFamily: F.bold, fontSize: 54, color: C.white, lineHeight: 1 }}>{core.label}</div>
        </div>
        {core.sub ? (
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: C.gray,
              opacity: coreName,
            }}
          >
            {core.sub}
          </div>
        ) : null}
        {coreContent}
        {liftLabel ? (
          <div
            style={{
              position: "absolute",
              top: -26,
              left: "50%",
              translate: `-50% ${(1 - liftTag) * 8}px`,
              padding: "8px 22px",
              borderRadius: 999,
              background: accent,
              color: C.bgDeep,
              fontFamily: F.bold,
              fontSize: 22,
              letterSpacing: 2,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              boxShadow: glow(accent, 1),
              opacity: liftTag,
            }}
          >
            {liftLabel}
          </div>
        ) : null}
      </div>
    </div>
  );
};
