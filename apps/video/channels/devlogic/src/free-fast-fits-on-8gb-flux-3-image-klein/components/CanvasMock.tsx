import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** A box in the picture's own 1600 × 900 coordinates. */
export type CanvasBox = {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  /** Frame the box is drawn. */
  at: number;
  /** Frame its effect lands: the element drops in, or the area is edited. */
  actAt: number;
};

/**
 * A stand-in for a generated picture — a lake at dusk, drawn in code because
 * the film has no licensed sample renders — and the two box tools the model
 * offers on top of it: `place` decides where a new element goes, `fence`
 * keeps an edit inside one area while every pixel outside stays put.
 */
export const CanvasMock: React.FC<{
  width?: number;
  delay?: number;
  /** Corner tag — "4K". */
  tag?: string;
  tagAt?: number;
  place?: CanvasBox;
  fence?: CanvasBox;
  /** Caption for the untouched area once the fenced edit has landed. */
  keepLabel?: string;
  /** Frame the whole picture lights up. */
  glowAt?: number;
  style?: React.CSSProperties;
}> = ({ width = 1200, delay = 0, tag, tagAt = 0, place, fence, keepLabel, glowAt, style }) => {
  const frame = useCurrentFrame();
  // Two canvases cross-fade between phases, and an SVG id is global to the
  // page: a fence clip from one picture must not cut the other.
  const uid = React.useId().replace(/:/g, "");
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const tagIn = tag ? interpolate(frame, [tagAt, tagAt + 12], [0, 1], { ...clamp, easing: EASE }) : 0;
  const lit = glowAt === undefined ? 0 : interpolate(frame, [glowAt, glowAt + 20], [0, 1], { ...clamp, easing: EASE });

  const boxIn = (b?: CanvasBox) =>
    b ? interpolate(frame, [b.at, b.at + 14], [0, 1], { ...clamp, easing: EASE }) : 0;
  const act = (b?: CanvasBox) =>
    b ? interpolate(frame, [b.actAt, b.actAt + 18], [0, 1], { ...clamp, easing: EASE_IO }) : 0;
  const placeIn = boxIn(place);
  const drop = act(place);
  const fenceIn = boxIn(fence);
  const edit = act(fence);

  const box = (b: CanvasBox, k: number, color: string) => (
    <g opacity={k}>
      <rect
        x={b.x}
        y={b.y}
        width={b.w}
        height={b.h}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeDasharray="22 12"
        rx={6}
      />
      <rect x={b.x} y={b.y - 54} width={b.label.length * 19 + 36} height={46} rx={8} fill={color} />
      <text x={b.x + 18} y={b.y - 22} fontFamily={F.mono} fontSize={28} fill={C.bg}>
        {b.label}
      </text>
    </g>
  );

  return (
    <div
      style={{
        position: "relative",
        width,
        height: (width * 9) / 16,
        borderRadius: 18,
        overflow: "hidden",
        border: `2px solid ${lit > 0 ? C.neon : C.teal}`,
        boxShadow: lit > 0 ? glow(C.neon, 0.6 + lit) : "0 20px 60px rgba(0,0,0,0.45)",
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        ...style,
      }}
    >
      <svg viewBox="0 0 1600 900" width={width} height={(width * 9) / 16} style={{ display: "block" }}>
        <defs>
          <linearGradient id={`${uid}-sky`}x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0E1115" />
            <stop offset="0.55" stopColor="#123B40" />
            <stop offset="1" stopColor={C.teal} />
          </linearGradient>
          <linearGradient id={`${uid}-lake`}x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0F6E6A" />
            <stop offset="1" stopColor="#0B1A1E" />
          </linearGradient>
          <linearGradient id={`${uid}-edit`}x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.qwen} />
            <stop offset="1" stopColor="#3A2508" />
          </linearGradient>
          <radialGradient id={`${uid}-sun`}>
            <stop offset="0" stopColor="#E9FFFC" />
            <stop offset="0.5" stopColor={C.neon} />
            <stop offset="1" stopColor={`${C.neon}00`} />
          </radialGradient>
          {fence ? (
            <clipPath id={`${uid}-fence`}>
              <rect x={fence.x} y={fence.y} width={fence.w} height={fence.h} />
            </clipPath>
          ) : null}
        </defs>

        <rect width={1600} height={900} fill={`url(#${uid}-sky)`} />
        <circle cx={1170} cy={300} r={190} fill={`url(#${uid}-sun)`} opacity={0.55} />
        <circle cx={1170} cy={300} r={84} fill="#E9FFFC" />
        <polygon
          points="0,560 180,400 330,500 520,330 700,470 860,380 1040,520 1220,420 1400,500 1600,400 1600,720 0,720"
          fill="#2A323A"
        />
        <polygon
          points="0,720 220,540 420,650 640,510 880,690 1100,570 1320,690 1600,570 1600,730 0,730"
          fill="#1C2329"
        />
        <rect y={710} width={1600} height={190} fill={`url(#${uid}-lake)`} />
        {[0, 1, 2, 3].map((k) => (
          <rect
            key={k}
            x={1170 - 120 + k * 24}
            y={740 + k * 36}
            width={240 - k * 48}
            height={8}
            rx={4}
            fill="#E9FFFC"
            opacity={0.5 - k * 0.1}
          />
        ))}
        {[120, 190, 250, 1440, 1500].map((x, k) => (
          <polygon
            key={x}
            points={`${x},${712 - 70 - (k % 2) * 24} ${x - 26},712 ${x + 26},712`}
            fill="#0E1115"
          />
        ))}

        {/* fenced edit: the lake re-lit inside the box only */}
        {fence ? (
          <g clipPath={`url(#${uid}-fence)`} opacity={edit}>
            <rect y={710} width={1600} height={190} fill={`url(#${uid}-edit)`} />
            {[0, 1, 2, 3].map((k) => (
              <rect
                key={k}
                x={1170 - 120 + k * 24}
                y={740 + k * 36}
                width={240 - k * 48}
                height={8}
                rx={4}
                fill="#FFF3DC"
                opacity={0.7 - k * 0.12}
              />
            ))}
          </g>
        ) : null}

        {/* placed element: a balloon lowered into its box */}
        {place ? (
          <g
            opacity={drop}
            transform={`translate(${place.x + place.w / 2} ${place.y + place.h / 2 - (1 - drop) * 140})`}
          >
            <ellipse cx={0} cy={-30} rx={62} ry={72} fill="#F4F6F8" />
            <path d="M -62 -30 Q 0 -150 62 -30" fill={C.neon} opacity={0.85} />
            <rect x={-8} y={-102} width={16} height={144} fill={C.neon} opacity={0.85} />
            <line x1={-40} y1={22} x2={-14} y2={70} stroke="#F4F6F8" strokeWidth={3} />
            <line x1={40} y1={22} x2={14} y2={70} stroke="#F4F6F8" strokeWidth={3} />
            <rect x={-18} y={68} width={36} height={26} rx={4} fill="#7A4E12" />
          </g>
        ) : null}

        {place ? box(place, placeIn, C.neon) : null}
        {fence ? box(fence, fenceIn, C.qwen) : null}
      </svg>

      {tag ? (
        <div
          style={{
            position: "absolute",
            top: 22,
            right: 22,
            padding: "8px 18px",
            borderRadius: 10,
            background: `${C.bgDeep}cc`,
            border: `1px solid ${C.neon}`,
            fontFamily: F.bold,
            fontSize: 30,
            color: C.neon,
            opacity: tagIn,
            translate: `0px ${(1 - tagIn) * -12}px`,
          }}
        >
          {tag}
        </div>
      ) : null}

      {keepLabel && fence ? (
        <div
          style={{
            position: "absolute",
            left: 22,
            top: 22,
            padding: "8px 18px",
            borderRadius: 10,
            background: `${C.bgDeep}cc`,
            border: `1px solid ${C.teal}`,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.white,
            opacity: interpolate(frame, [fence.actAt + 16, fence.actAt + 30], [0, 1], clamp),
          }}
        >
          {keepLabel}
        </div>
      ) : null}
    </div>
  );
};
