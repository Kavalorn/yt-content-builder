import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, mixHex } from "../../shared/theme";
import { GlyphShape, type GlyphKind } from "./Glyphs";
import { VMark } from "./Marks";
import { K } from "./palette";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const kindColor = (kind: GlyphKind) => {
  if (kind === "cat" || kind === "dog" || kind === "fox" || kind === "dogSide") return K.animal;
  if (kind === "car" || kind === "carSide" || kind === "train" || kind === "boat" || kind === "plane")
    return K.vehicle;
  return C.gray;
};

/**
 * One "top activating photo": a dark plate with a subject drawn on it.
 * `litAt` flashes the plate as the neuron fires on it, `vAt` lays the V over
 * it, `neonAt` drains the subject's own colour into the neon — the moment two
 * labels stop mattering and only the shape is left.
 */
export const Tile: React.FC<{
  kind: GlyphKind;
  size?: number;
  color?: string;
  delay?: number;
  litAt?: number;
  vAt?: number;
  neonAt?: number;
  dim?: number;
  detail?: string;
  detailOpacity?: number;
  caption?: string;
  style?: React.CSSProperties;
}> = ({
  kind,
  size = 160,
  color,
  delay = 0,
  litAt,
  vAt,
  neonAt,
  dim = 0,
  detail,
  detailOpacity,
  caption,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  const lit =
    litAt === undefined
      ? 0
      : interpolate(frame, [litAt, litAt + 6, litAt + 40], [0, 1, 0.35], clamp);
  const toNeon =
    neonAt === undefined ? 0 : interpolate(frame, [neonAt, neonAt + 16], [0, 1], clamp);
  const base = color ?? kindColor(kind);
  const tint = mixHex(base, C.neon, toNeon * 0.75);

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        borderRadius: size * 0.08,
        background: `radial-gradient(circle at 50% 38%, ${mixHex("#2A323A", tint, 0.12 + lit * 0.18)} 0%, #161A1F 85%)`,
        border: `1px solid ${mixHex("#2A323A", tint, 0.35 + lit * 0.6)}`,
        boxShadow: lit > 0.05 ? `0 0 ${30 * lit}px ${tint}66` : "0 10px 30px rgba(0,0,0,0.4)",
        opacity: enter * (1 - dim * 0.7),
        translate: `0px ${(1 - enter) * 18}px`,
        overflow: "visible",
        ...style,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="-14 -14 128 128"
        style={{ position: "absolute", inset: 0, opacity: 1 - toNeon * 0.45 }}
      >
        <GlyphShape
          kind={kind}
          color={tint}
          sw={2.6}
          detail={detail}
          detailOpacity={detailOpacity}
        />
      </svg>
      {vAt !== undefined ? (
        <VMark
          at={vAt}
          size={size * 0.82}
          sw={8}
          style={{ position: "absolute", left: size * 0.09, top: size * 0.09 }}
        />
      ) : null}
      {caption ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: size + 12,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: Math.max(16, size * 0.11),
            color: C.gray,
            whiteSpace: "nowrap",
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
};
