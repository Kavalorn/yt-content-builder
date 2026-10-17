import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Cursor } from "../../shared/PointerPath";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Glyph } from "../components/Glyphs";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Small plate for one feature a layer detects; the drawing is passed in. */
const Feature: React.FC<{
  delay: number;
  size?: number;
  color?: string;
  label?: string;
  children: React.ReactNode;
}> = ({ delay, size = 132, color = C.teal, label, children }) => (
  <Reveal delay={delay} y={16}>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: 18,
          background: "radial-gradient(circle at 50% 40%, #252C34, #15191E 85%)",
          border: `1px solid ${color}77`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
          <g fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
            {children}
          </g>
        </svg>
      </div>
      {label ? <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>{label}</div> : null}
    </div>
  </Reveal>
);

/**
 * Layers of tiny units on the left; one of them lifted out on the right as
 * what it really is — a number that climbs when its input shows up.
 */
export const WhatIsANeuron: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const climb = interpolate(frame, [r(85.4), r(87.4)], [0.08, 0.92], { ...clamp, easing: EASE_IO });
  const link = interpolate(frame, [r(83.6), r(84.4)], [0, 1], clamp);
  const cols = 5;
  const rows = 7;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 200, top: 250 }}>
        <Kicker delay={r(80.21)}>image model</Kicker>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: cols - 1 }, (_, c) =>
          Array.from({ length: rows }, (_, i) =>
            Array.from({ length: rows }, (_, j) =>
              (i + j + c) % 3 === 0 ? (
                <line
                  key={`${c}-${i}-${j}`}
                  x1={230 + c * 130}
                  y1={360 + i * 80}
                  x2={230 + (c + 1) * 130}
                  y2={360 + j * 80}
                  stroke={C.teal}
                  strokeWidth={1}
                  opacity={interpolate(frame, [r(80.4) + c * 6, r(81.2) + c * 6], [0, 0.35], clamp)}
                />
              ) : null,
            ),
          ),
        )}
        {Array.from({ length: cols }, (_, c) =>
          Array.from({ length: rows }, (_, i) => {
            const isPick = c === 2 && i === 3;
            return (
              <circle
                key={`${c}-${i}`}
                cx={230 + c * 130}
                cy={360 + i * 80}
                r={isPick ? 20 : 15}
                fill={isPick ? mixHex("#1A1E23", C.neon, 0.25 + climb * 0.75) : "#1E242B"}
                stroke={isPick ? C.neon : C.teal}
                strokeWidth={isPick ? 3 : 2}
                opacity={interpolate(frame, [r(80.21) + c * 6, r(80.9) + c * 6], [0, 1], clamp)}
              />
            );
          }),
        )}
        <path
          d="M500 600 C 760 600, 900 540, 1140 540"
          fill="none"
          stroke={C.neon}
          strokeWidth={3}
          strokeDasharray="8 8"
          opacity={link}
        />
      </svg>

      <div style={{ position: "absolute", left: 1150, top: 380, display: "flex", alignItems: "center", gap: 70 }}>
        <Neuron delay={r(83.41)} size={300} level={climb} value={(climb * 10).toFixed(1)} />
        <Reveal delay={r(85.0)} x={60} y={0}>
          <Feature delay={r(85.0)} color={C.neon} size={150}>
            <path d="M15 80 Q20 25 80 20" />
          </Feature>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Simple things, then parts, then a car: three columns wired left to right.
 */
export const LayerClimb: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const w1 = interpolate(frame, [r(94.0), r(95.0)], [0, 1], clamp);
  const w2 = interpolate(frame, [r(98.6), r(99.6)], [0, 1], clamp);
  const fire = interpolate(frame, [r(99.8), r(100.6)], [0.1, 0.95], { ...clamp, easing: EASE });

  const colX = [380, 900, 1480];
  const col1Y = [300, 500, 700];
  const col2Y = [300, 500, 700];

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {col1Y.map((y1) =>
          col2Y.map((y2) => (
            <line key={`${y1}-${y2}`} x1={colX[0] + 75} y1={y1 + 66} x2={colX[1] - 75} y2={y2 + 66} stroke={C.teal} strokeWidth={2} opacity={w1 * 0.5} />
          )),
        )}
        {col2Y.map((y) => (
          <line key={y} x1={colX[1] + 75} y1={y + 66} x2={colX[2] - 130} y2={566} stroke={K.vehicle} strokeWidth={3} opacity={w2 * 0.8} />
        ))}
      </svg>

      {[
        { x: colX[0], label: "early layers", at: r(88.41) },
        { x: colX[1], label: "layer 4b", at: r(94.35) },
        { x: colX[2], label: "layer 4c", at: r(98.89) },
      ].map(({ x, label, at }) => (
        <div key={label} style={{ position: "absolute", left: x - 150, width: 300, top: 180, display: "flex", justifyContent: "center" }}>
          <Kicker delay={at}>{label}</Kicker>
        </div>
      ))}

      <div style={{ position: "absolute", left: colX[0] - 66, top: col1Y[0] }}>
        <Feature delay={r(91.25)} label="edge">
          <path d="M15 85 L85 15" />
        </Feature>
      </div>
      <div style={{ position: "absolute", left: colX[0] - 66, top: col1Y[1] }}>
        <Feature delay={r(91.85)} label="curve">
          <path d="M15 85 Q18 18 85 15" />
        </Feature>
      </div>
      <div style={{ position: "absolute", left: colX[0] - 66, top: col1Y[2] }}>
        <Feature delay={r(92.5)} label="colour">
          <circle cx={36} cy={44} r={22} fill={K.animal} stroke="none" opacity={0.75} />
          <circle cx={62} cy={60} r={22} fill={K.vehicle} stroke="none" opacity={0.6} />
        </Feature>
      </div>

      <div style={{ position: "absolute", left: colX[1] - 66, top: col2Y[0] }}>
        <Feature delay={r(94.6)} label="window" color={K.vehicle}>
          <path d="M20 75 L32 25 L68 25 L80 75 Z" />
        </Feature>
      </div>
      <div style={{ position: "absolute", left: colX[1] - 66, top: col2Y[1] }}>
        <Feature delay={r(95.3)} label="wheel" color={K.vehicle}>
          <circle cx={50} cy={50} r={34} />
          <circle cx={50} cy={50} r={10} />
        </Feature>
      </div>
      <div style={{ position: "absolute", left: colX[1] - 66, top: col2Y[2] }}>
        <Feature delay={r(96.0)} label="car body" color={K.vehicle}>
          <path d="M6 70 L6 56 Q8 50 18 48 L32 32 Q36 28 44 28 L64 28 Q72 28 76 34 L86 48 Q96 50 96 60 L96 70 Z" />
        </Feature>
      </div>

      <div style={{ position: "absolute", left: colX[2] - 130, top: 440 }}>
        <Neuron delay={r(98.89)} size={260} level={fire} accent={K.vehicle} label="4c:447">
          <Glyph kind="carSide" size={150} color={mixHex(C.gray, K.vehicle, fire)} sw={3.5} />
        </Neuron>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The dream, drawn as a schematic: every unit a labelled part with one job,
 * and a signal that can be traced through it trace by trace.
 */
export const CircuitDream: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const trace = interpolate(frame, [r(108.2), r(111.4)], [0, 1], { ...clamp, easing: EASE_IO });

  const nodes = [
    { x: 420, y: 340, label: "edge" },
    { x: 420, y: 540, label: "curve" },
    { x: 420, y: 740, label: "colour" },
    { x: 960, y: 420, label: "wheel" },
    { x: 960, y: 660, label: "window" },
    { x: 1500, y: 540, label: "car" },
  ];
  const wires = [
    "M520 340 H 700 V 420 H 860",
    "M520 540 H 700 V 420",
    "M520 540 H 740 V 660 H 860",
    "M520 740 H 740 V 660",
    "M1060 420 H 1240 V 540 H 1400",
    "M1060 660 H 1240 V 540",
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(104.0)}>interpretability</Kicker>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {wires.map((d, i) => (
          <g key={i}>
            <path d={d} fill="none" stroke="#33404B" strokeWidth={4} opacity={interpolate(frame, [r(105.0), r(106.0)], [0, 1], clamp)} />
            <path
              d={d}
              pathLength={1}
              fill="none"
              stroke={C.neon}
              strokeWidth={4}
              strokeDasharray="1 1"
              strokeDashoffset={1 - trace}
              style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }}
            />
          </g>
        ))}
      </svg>
      {nodes.map((n, i) => (
        <div key={n.label} style={{ position: "absolute", left: n.x - 100, top: n.y - 38 }}>
          <Reveal delay={r(104.6) + i * 5}>
            <div
              style={{
                width: 200,
                height: 76,
                borderRadius: 12,
                background: "#1C2228",
                border: `2px solid ${C.teal}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                fontFamily: F.mono,
                fontSize: 28,
                color: C.white,
                boxShadow: trace > 0.95 && i === 5 ? glow(C.neon, 1) : "none",
              }}
            >
              <div style={{ width: 12, height: 12, borderRadius: 12, background: C.neon }} />
              {n.label}
            </div>
          </Reveal>
        </div>
      ))}
    </AbsoluteFill>
  );
};

/**
 * InceptionV1 as the thing it is built from — the inception block, four
 * parallel branches merged back together — with a specimen tag pinned on it
 * once it is called the field's lab mouse.
 */
export const LabMouse: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const tag = interpolate(frame, [r(119.05), r(119.7)], [0, 1], { ...clamp, easing: EASE });
  const branches = ["1×1", "3×3", "5×5", "pool"];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 200, top: 230 }}>
        <Reveal delay={r(113.4)}>
          <div style={{ fontFamily: F.bold, fontSize: 120, color: C.white, textShadow: textGlow(C.neon, 0.5) }}>
            InceptionV1
          </div>
        </Reveal>
        <div style={{ display: "flex", gap: 16, marginTop: 20 }}>
          {["2014", "image classifier"].map((t, i) => (
            <Reveal key={t} delay={r(115.6) + i * 8}>
              <div style={{ padding: "10px 22px", borderRadius: 999, border: `1px solid ${C.teal}`, fontFamily: F.mono, fontSize: 28, color: C.gray }}>
                {t}
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <div style={{ position: "absolute", left: 1060, top: 220, width: 660 }}>
        <svg width={660} height={640} viewBox="0 0 660 640" style={{ overflow: "visible" }}>
          {[0, 1, 2, 3].map((i) => {
            const x = 30 + i * 160;
            const e = interpolate(frame, [r(113.6) + i * 4, r(114.4) + i * 4], [0, 1], clamp);
            return (
              <g key={i} opacity={e}>
                <path d={`M330 40 C 330 110, ${x + 60} 90, ${x + 60} 170`} fill="none" stroke={C.teal} strokeWidth={3} />
                <rect x={x} y={170} width={120} height={180} rx={14} fill="#1E252C" stroke={C.neon} strokeWidth={2} />
                <text x={x + 60} y={270} textAnchor="middle" fontFamily={F.mono} fontSize={30} fill={C.white}>
                  {branches[i]}
                </text>
                <path d={`M${x + 60} 350 C ${x + 60} 430, 330 410, 330 480`} fill="none" stroke={C.teal} strokeWidth={3} />
              </g>
            );
          })}
          <rect x={250} y={480} width={160} height={60} rx={12} fill={C.neon} opacity={interpolate(frame, [r(114.6), r(115.2)], [0, 0.9], clamp)} />
          <text x={330} y={520} textAnchor="middle" fontFamily={F.mono} fontSize={26} fill="#0E1115" opacity={interpolate(frame, [r(114.6), r(115.2)], [0, 1], clamp)}>
            concat
          </text>
          <circle cx={330} cy={30} r={14} fill={C.neon} opacity={interpolate(frame, [r(113.4), r(113.8)], [0, 1], clamp)} />
        </svg>
        <div
          style={{
            position: "absolute",
            right: -30,
            top: -40,
            rotate: `${interpolate(tag, [0, 1], [-18, 8])}deg`,
            opacity: tag,
            translate: `0px ${(1 - tag) * -30}px`,
            padding: "16px 26px",
            background: "#EDE6D6",
            borderRadius: 8,
            fontFamily: F.mono,
            fontSize: 26,
            color: "#1A1E23",
            boxShadow: "0 12px 30px rgba(0,0,0,0.5)",
          }}
        >
          specimen · model organism
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Layer 3b's curve detectors: one plate per angle, swept left to right, then
 * a cursor lands on one and its single job is named.
 */
export const CurveFamily: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const n = 8;
  const sweep = interpolate(frame, [r(127.2), r(131.6)], [-1, n + 1], clamp);
  const pointAt = r(133.07);
  const cur = interpolate(frame, [pointAt, pointAt + 24], [0, 1], { ...clamp, easing: EASE_IO });
  const pick = 5;
  const tileW = 170;
  const gap = 26;
  const left = (1920 - (n * tileW + (n - 1) * gap)) / 2;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(126.05)}>layer 3b · curve detectors</Kicker>
      </div>
      {Array.from({ length: n }, (_, i) => {
        const lit = Math.max(0, 1 - Math.abs(sweep - i) / 1.4);
        const chosen = i === pick && frame > pointAt + 20;
        return (
          <div key={i} style={{ position: "absolute", left: left + i * (tileW + gap), top: 400 }}>
            <Reveal delay={r(126.05) + i * 3}>
              <div
                style={{
                  width: tileW,
                  height: tileW,
                  borderRadius: 18,
                  background: "radial-gradient(circle at 50% 40%, #252C34, #15191E 85%)",
                  border: `2px solid ${chosen ? C.neon : mixHex("#2A323A", C.neon, lit)}`,
                  boxShadow: chosen || lit > 0.2 ? glow(C.neon, Math.max(lit, chosen ? 1 : 0)) : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width={110} height={110} viewBox="0 0 100 100" style={{ rotate: `${i * 45}deg` }}>
                  <path d="M20 80 Q22 22 80 20" fill="none" stroke={mixHex(C.teal, C.neon, Math.max(lit, chosen ? 1 : 0))} strokeWidth={7} strokeLinecap="round" />
                </svg>
              </div>
              <div style={{ textAlign: "center", marginTop: 14, fontFamily: F.mono, fontSize: 24, color: chosen ? C.neon : C.gray }}>
                {i * 45}°
              </div>
            </Reveal>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: interpolate(cur, [0, 1], [1500, left + pick * (tileW + gap) + 110]),
          top: interpolate(cur, [0, 1], [900, 500]),
          opacity: interpolate(frame, [pointAt - 6, pointAt], [0, 1], clamp),
        }}
      >
        <Cursor size={56} />
      </div>
      <div
        style={{
          position: "absolute",
          left: left + pick * (tileW + gap) - 60,
          top: 700,
          width: tileW + 120,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <Reveal delay={pointAt + 24}>
          <div style={{ padding: "12px 24px", borderRadius: 12, background: `${C.neon}1e`, border: `1px solid ${C.neon}`, fontFamily: F.mono, fontSize: 28, color: C.white }}>
            one job
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The layer ribbon walks to 4e, unit 55 appears with its favourite photos,
 * and the word for it is stamped on — split into its two halves. Then one odd
 * unit among many, and the same oddness spreading to all of them.
 */
export const Polysemantic: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const layers = ["3a", "3b", "4a", "4b", "4c", "4d", "4e", "5a", "5b"];
  const walk = interpolate(frame, [r(136.9), r(138.4)], [1, 6], { ...clamp, easing: EASE_IO });
  const stamp = interpolate(frame, [r(146.49), r(146.49) + 8], [0, 1], { ...clamp, easing: EASE });
  const split = interpolate(frame, [r(147.69), r(148.3)], [0, 1], { ...clamp, easing: EASE });

  const cols = 14;
  const rows = 5;
  const odd = 2 * cols + 6;
  const oddX = odd % cols;
  const oddY = Math.floor(odd / cols);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(153.7)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 160, display: "flex", justifyContent: "center", gap: 14 }}>
          {layers.map((l, i) => {
            const on = Math.max(0, 1 - Math.abs(walk - i));
            return (
              <div
                key={l}
                style={{
                  width: 110,
                  padding: "12px 0",
                  textAlign: "center",
                  borderRadius: 10,
                  fontFamily: F.mono,
                  fontSize: 28,
                  color: mixHex(C.gray, C.neon, on),
                  background: mixHex("#1C2228", "#173A38", on),
                  border: `1px solid ${mixHex("#2A323A", C.neon, on)}`,
                }}
              >
                {l}
              </div>
            );
          })}
        </div>

        <div style={{ position: "absolute", left: 430, top: 360 }}>
          <Neuron delay={r(137.6)} size={250} level={0.7} label="4e:55" accent={C.neon} />
        </div>

        <div style={{ position: "absolute", left: 840, top: 340, display: "grid", gridTemplateColumns: "repeat(4, 150px)", gap: 18 }}>
          {(["cat", "car", "cat", "car", "car", "cat", "car", "cat"] as const).map((k, i) => (
            <Tile key={i} kind={k} size={150} delay={r(140.31) + i * 3} />
          ))}
        </div>

        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 720,
            display: "flex",
            justifyContent: "center",
            opacity: stamp,
          }}
        >
          <div
            style={{
              padding: "14px 44px",
              border: `5px solid ${K.wrong}`,
              borderRadius: 14,
              rotate: "-3deg",
              scale: `${interpolate(stamp, [0, 1], [1.25, 1])}`,
              fontFamily: F.bold,
              fontSize: 96,
              letterSpacing: 6,
              color: K.wrong,
              textShadow: textGlow(K.wrong, 0.6),
              display: "flex",
              gap: 8 + split * 30,
            }}
          >
            <span>POLY</span>
            <span>SEMANTIC</span>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 900,
            display: "flex",
            justifyContent: "center",
            gap: 160,
            opacity: split,
            fontFamily: F.mono,
            fontSize: 34,
            color: C.gray,
          }}
        >
          <span>many</span>
          <span>meanings</span>
        </div>
      </Phase>

      <Phase from={r(153.7)} to={r(159.74) + 10}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 70px)`, gap: 30 }}>
          {Array.from({ length: cols * rows }, (_, i) => {
            const x = i % cols;
            const y = Math.floor(i / cols);
            const dist = Math.hypot(x - oddX, y - oddY);
            const bad =
              i === odd
                ? interpolate(frame, [r(154.1), r(154.6)], [0, 1], clamp)
                : interpolate(frame, [r(156.4) + dist * 3, r(156.4) + dist * 3 + 8], [0, 1], clamp);
            const c = mixHex(C.teal, K.wrong, bad);
            return (
              <div
                key={i}
                style={{
                  width: 70,
                  height: 70,
                  borderRadius: 70,
                  border: `3px solid ${c}`,
                  background: `${c}22`,
                  boxShadow: bad > 0.5 ? glow(K.wrong, 0.5) : "none",
                }}
              />
            );
          })}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
