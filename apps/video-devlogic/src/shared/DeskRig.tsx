import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type RigPart = {
  kind: "gpu" | "cpu" | "ram" | "ssd";
  label: string;
  /** Capacity or model, printed under the name. */
  sub?: string;
  /** 0…1 of that part filled by the workload — drawn as a meter in the block. */
  fill?: number;
  /** Caption on the meter, when a percentage would be the wrong unit. */
  fillLabel?: string;
  accent?: string;
  /** Frame the block lands. Overrides the stagger. */
  at?: number;
  /** In the machine, but not doing the work. */
  dim?: boolean;
  /** The slot is there and nothing is in it. */
  missing?: boolean;
};

const ORDER: RigPart["kind"][] = ["gpu", "cpu", "ram", "ssd"];

/**
 * One consumer machine, drawn as the four parts that decide whether a model
 * runs on it: the card and its VRAM, the processor, the memory slots, the
 * drive — and the bus between the card and everything else, drawn at the width
 * it actually has.
 *
 * `GpuBoard` draws one accelerator and `ServerRack` draws a room full of them;
 * neither can make the claim this film and every "runs on your own hardware"
 * film turns on, which is a claim about *the rest of the box*. The moment the
 * weights do not fit on the card, the interesting quantities are how much
 * system memory is in the machine and how wide the path to the card is, and
 * those only mean something drawn together, to the same scale, inside one
 * case. A `link.weight` of 0.2 and a `link.weight` of 1 are the same picture
 * with a different sized pipe, so a viewer who has seen one machine reads the
 * next one without a caption.
 *
 * A part left out of `parts` leaves no hole; a part marked `missing` leaves an
 * empty slot on purpose, which is how you say "this laptop has no card" rather
 * than forgetting to mention one.
 */
export const DeskRig: React.FC<{
  parts: RigPart[];
  /** The bus between the card and the rest of the machine. */
  link?: {
    label?: string;
    /** 0…1 — how wide the path is. Drives the band thickness, nothing else. */
    weight?: number;
    /** Traffic that is costing you: turns the band red. */
    hot?: boolean;
    hotAt?: number;
    /** Frame packets start crossing, memory side → card. */
    flowAt?: number;
  };
  title?: string;
  note?: string;
  noteAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  parts,
  link,
  title,
  note,
  noteAt = 0,
  width = 1340,
  height = 440,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();

  const by = (kind: RigPart["kind"]) => parts.find((p) => p.kind === kind);
  const gpu = by("gpu");
  const cpu = by("cpu");
  const ram = by("ram");
  const ssd = by("ssd");
  const at = (p: RigPart) => p.at ?? delay + ORDER.indexOf(p.kind) * stagger;

  const top = title ? 78 : 44;
  const sysW = 520;
  const sysX = width - 44 - sysW;
  const gpuX = 44;
  const gpuW = 330;
  const rowH = 168;
  const hot = link?.hot && frame >= (link.hotAt ?? 0);
  const linkColor = hot ? C.danger : accent;
  const band = 8 + (link?.weight ?? 0.5) * 34;
  const linkX = gpuX + gpuW + 18;
  const linkW = sysX - 18 - linkX;
  const linkY = top + rowH / 2;

  const flowAt = link?.flowAt;
  const packets = [0, 1, 2];

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {/* the case */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 26,
          border: `1px solid ${C.panel}`,
          background:
            "linear-gradient(160deg, rgba(42,50,58,0.32) 0%, rgba(14,17,21,0.5) 100%)",
          opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      />

      {title ? (
        <div
          style={{
            position: "absolute",
            left: 44,
            top: 30,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.gray,
            opacity: interpolate(frame, [delay + 4, delay + 18], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {title}
        </div>
      ) : null}

      {/* bus */}
      {gpu && !gpu.missing && link ? (
        <>
          <div
            style={{
              position: "absolute",
              left: linkX,
              top: linkY - band / 2,
              width: linkW,
              height: band,
              borderRadius: band / 2,
              background: `${linkColor}33`,
              border: `1px solid ${linkColor}77`,
              boxShadow: glow(linkColor, hot ? 1 : 0.4),
              opacity: interpolate(frame, [delay + 12, delay + 28], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          />
          {link.label ? (
            <div
              style={{
                position: "absolute",
                left: linkX,
                top: linkY - band / 2 - 38,
                width: linkW,
                textAlign: "center",
                whiteSpace: "nowrap",
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 2,
                color: linkColor,
                opacity: interpolate(frame, [delay + 18, delay + 32], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                }),
              }}
            >
              {link.label}
            </div>
          ) : null}
          {flowAt !== undefined
            ? packets.map((n) => {
                const period = 46;
                const local = (frame - flowAt - n * 15) % period;
                const on = frame >= flowAt + n * 15 && local >= 0;
                const p = local / period;
                return (
                  <div
                    key={`packet-${n}`}
                    style={{
                      position: "absolute",
                      left: linkX + linkW - 20,
                      top: linkY - 7,
                      width: 26,
                      height: 14,
                      borderRadius: 4,
                      background: linkColor,
                      boxShadow: glow(linkColor, 1),
                      opacity: on ? (p < 0.1 || p > 0.9 ? 0.2 : 0.95) : 0,
                      translate: `${-p * (linkW - 26)}px 0px`,
                    }}
                  />
                );
              })
            : null}
        </>
      ) : null}

      {gpu ? (
        <Block
          x={gpuX}
          y={top}
          w={gpuW}
          h={rowH}
          part={gpu}
          fallback={accent}
          delay={at(gpu)}
        />
      ) : null}

      {cpu ? (
        <Block
          x={sysX}
          y={top}
          w={215}
          h={rowH}
          part={cpu}
          fallback={C.qwen}
          delay={at(cpu)}
        />
      ) : null}

      {ram ? (
        <Block
          x={sysX + 235}
          y={top}
          w={sysW - 235}
          h={rowH}
          part={ram}
          fallback={C.qwen}
          delay={at(ram)}
          sticks
        />
      ) : null}

      {ssd ? (
        <Block
          x={sysX}
          y={top + rowH + 26}
          w={sysW}
          h={96}
          part={ssd}
          fallback={C.teal}
          delay={at(ssd)}
        />
      ) : null}

      {note ? (
        <div
          style={{
            position: "absolute",
            left: 44,
            top: top + rowH + 40,
            width: sysX - 88,
            fontFamily: F.regular,
            fontSize: 26,
            lineHeight: 1.35,
            color: C.gray,
            opacity: interpolate(frame, [noteAt, noteAt + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};

const Block: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  part: RigPart;
  fallback: string;
  delay: number;
  sticks?: boolean;
}> = ({ x, y, w, h, part, fallback, delay, sticks }) => {
  const frame = useCurrentFrame();
  const color = part.missing ? C.gray : (part.accent ?? fallback);
  const e = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const meter = interpolate(frame, [delay + 12, delay + 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 16,
        padding: "18px 20px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        border: part.missing
          ? `2px dashed ${color}55`
          : `1px solid ${color}${part.dim ? "44" : "88"}`,
        background: part.missing
          ? "transparent"
          : `linear-gradient(160deg, ${color}1F 0%, rgba(26,30,35,0.9) 100%)`,
        boxShadow: part.missing || part.dim ? "none" : glow(color, 0.55),
        opacity: e * (part.dim ? 0.55 : 1),
        translate: `0px ${(1 - e) * 16}px`,
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 28,
          lineHeight: 1.15,
          color: part.missing ? C.gray : C.white,
          textDecoration: part.missing ? "line-through" : "none",
        }}
      >
        {part.label}
      </div>
      {part.sub ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 1,
            marginTop: 6,
            color: part.missing ? `${C.gray}99` : color,
          }}
        >
          {part.sub}
        </div>
      ) : null}

      {sticks && !part.missing ? (
        <div style={{ marginTop: "auto" }}>
          <div style={{ display: "flex", gap: 7 }}>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  width: 26,
                  height: 30,
                  borderRadius: 4,
                  background: `${color}${i < Math.round((part.fill ?? 1) * 4) ? "AA" : "22"}`,
                  border: `1px solid ${color}66`,
                  opacity: meter,
                }}
              />
            ))}
          </div>
          {part.fillLabel ? (
            <div
              style={{
                marginTop: 8,
                fontFamily: F.mono,
                fontSize: 18,
                letterSpacing: 1,
                color: C.gray,
              }}
            >
              {part.fillLabel}
            </div>
          ) : null}
        </div>
      ) : null}

      {part.fill !== undefined && !part.missing && !sticks ? (
        <div style={{ marginTop: "auto" }}>
          <div
            style={{
              height: 10,
              borderRadius: 5,
              background: `${C.bgDeep}CC`,
              border: `1px solid ${color}33`,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${Math.min(1, part.fill) * 100}%`,
                background: color,
                boxShadow: glow(color, 0.8),
                transformOrigin: "left center",
                scale: `${meter} 1`,
              }}
            />
          </div>
          {part.fillLabel ? (
            <div
              style={{
                marginTop: 8,
                fontFamily: F.mono,
                fontSize: 18,
                letterSpacing: 1,
                color: C.gray,
              }}
            >
              {part.fillLabel}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
