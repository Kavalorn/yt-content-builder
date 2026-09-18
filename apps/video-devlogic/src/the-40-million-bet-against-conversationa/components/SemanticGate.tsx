import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

export type GateInput = { label: string; value: string; at?: number };

/**
 * The film's closing image: the model drawn as a logic gate — named inputs on
 * the left, one typed value on the right, and the gate body in between.
 *
 * Local to this video rather than shared, because the gate outline is only
 * legible as an argument here: it is the shape the script spends eight minutes
 * earning. `FlowChain` would draw the same three things as boxes and lose
 * exactly the connotation that matters — a gate is a part you solder in, not a
 * service you call and hope for.
 */
export const SemanticGate: React.FC<{
  inputs: GateInput[];
  output: { label: string; value: string; at: number };
  gateLabel?: string;
  delay?: number;
  width?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  inputs,
  output,
  gateLabel = "Jev",
  delay = 0,
  width = 1440,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();

  const rowH = 74;
  const height = Math.max(300, inputs.length * rowH + 80);
  const labelW = 430;
  const wireX0 = labelW;
  const gateX = labelW + 190;
  const gateW = 280;
  const gateH = 210;
  const midY = height / 2;
  const outX = gateX + gateW;

  const body = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const fire = interpolate(frame, [output.at, output.at + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        {inputs.map((inp, i) => {
          const y = height / 2 - ((inputs.length - 1) * rowH) / 2 + i * rowH;
          const at = inp.at ?? delay + 10 + i * 8;
          const draw = interpolate(frame, [at, at + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <path
              key={inp.label}
              d={`M ${wireX0} ${y} L ${gateX - 40} ${y} L ${gateX} ${midY - (midY - y) * 0.25}`}
              fill="none"
              stroke={accent}
              strokeWidth={2}
              opacity={0.28 + draw * 0.5}
              strokeDasharray={520}
              strokeDashoffset={520 * (1 - draw)}
            />
          );
        })}

        <path
          d={`M ${gateX} ${midY - gateH / 2} L ${gateX + gateW * 0.45} ${midY - gateH / 2} Q ${gateX + gateW * 1.25} ${midY} ${gateX + gateW * 0.45} ${midY + gateH / 2} L ${gateX} ${midY + gateH / 2} Z`}
          fill={`${accent}12`}
          stroke={accent}
          strokeWidth={2.4}
          opacity={body}
        />

        <path
          d={`M ${outX + 34} ${midY} L ${outX + 150} ${midY}`}
          fill="none"
          stroke={accent}
          strokeWidth={3}
          opacity={fire}
        />
        <circle
          cx={outX + 150}
          cy={midY}
          r={7 + fire * 3}
          fill={accent}
          opacity={fire}
        />
      </svg>

      {inputs.map((inp, i) => {
        const y = height / 2 - ((inputs.length - 1) * rowH) / 2 + i * rowH;
        const at = inp.at ?? delay + 10 + i * 8;
        const e = interpolate(frame, [at, at + 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        return (
          <div
            key={inp.label}
            style={{
              position: "absolute",
              left: 0,
              top: y - 22,
              width: labelW - 22,
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "baseline",
              gap: 14,
              opacity: e,
              translate: `${(1 - e) * -20}px 0px`,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>
              {inp.label}
            </span>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>
              {inp.value}
            </span>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: gateX,
          top: midY - 28,
          width: gateW,
          textAlign: "center",
          fontFamily: F.bold,
          fontSize: 46,
          color: C.white,
          textShadow: textGlow(accent, 0.9),
          opacity: body,
        }}
      >
        {gateLabel}
      </div>

      <div
        style={{
          position: "absolute",
          left: outX + 176,
          top: midY - 46,
          opacity: fire,
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>
          {output.label}
        </div>
        <div
          style={{
            marginTop: 8,
            padding: "14px 26px",
            borderRadius: 10,
            border: `1px solid ${accent}aa`,
            background: `${accent}14`,
            boxShadow: glow(accent, 0.5 * fire),
            fontFamily: F.mono,
            fontSize: 34,
            color: C.white,
            display: "inline-block",
          }}
        >
          {output.value}
        </div>
      </div>
    </div>
  );
};
