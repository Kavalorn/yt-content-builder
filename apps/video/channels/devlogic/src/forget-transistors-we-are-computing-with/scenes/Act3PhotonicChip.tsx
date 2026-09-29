import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CarrierLane } from "../../shared/CarrierLane";
import { Icon } from "../../shared/Icons";
import { MemoryWall } from "../../shared/MemoryWall";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SiliconDie } from "../../shared/SiliconDie";
import { Kicker, Mono, Sub } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Interferometer } from "../components/Interferometer";
import { rel, type SceneComponent } from "../timeline";

/** The one call to action in the film (CLAUDE.md rule 14). */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.5, 1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={r(121.9)} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "26px 56px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="check" size={40} color={C.neon} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 54,
              color: C.neon,
              letterSpacing: 1,
              textShadow: textGlow(C.neon, 0.8),
            }}
          >
            Subscribe
          </span>
        </div>
      </Reveal>

      <div style={{ height: 46 }} />

      <Reveal delay={r(126.7)} y={18}>
        <Sub size={38}>Hardware, taken apart — one physical limit at a time.</Sub>
      </Reveal>

      <div style={{ height: 54 }} />

      <Reveal delay={r(128.4)} y={16}>
        <Waveform width={780} height={70} bars={56} color={C.neon} amplitude={0.42} speed={0.9} seed="sub" />
      </Reveal>
    </AbsoluteFill>
  );
};

/** A pattern long enough that the tape never visibly repeats on screen. */
const BITS = "1011001110100110";

/** The thing being replaced: a gate that opens, shuts, and emits one bit. */
export const TransistorGate: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const toggleFrom = r(139.4);
  const step = frame >= toggleFrom ? Math.floor((frame - toggleFrom) / 9) : -1;
  const open = step >= 0 && BITS[step % BITS.length] === "1";
  const shown = step < 0 ? "" : BITS.slice(0, Math.min(step + 1, BITS.length));

  const named = interpolate(frame, [r(135.4), r(135.4) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const born = interpolate(frame, [r(132.1), r(132.1) + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const w = 900;
  const h = 300;
  const chan = open ? C.qwen : C.panel;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(131.9)} accent={C.qwen}>
        The part being replaced
      </Kicker>
      <div style={{ height: 40 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 70, opacity: born }}>
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          {/* source and drain */}
          <rect x={40} y={150} width={230} height={90} rx={8} fill={C.panel} stroke={`${C.qwen}66`} />
          <rect x={w - 270} y={150} width={230} height={90} rx={8} fill={C.panel} stroke={`${C.qwen}66`} />
          {/* the channel between them */}
          <rect
            x={270}
            y={150}
            width={w - 540}
            height={90}
            rx={4}
            fill={chan}
            opacity={open ? 0.85 : 0.5}
            style={open ? { filter: `drop-shadow(0 0 18px ${C.qwen}aa)` } : undefined}
          />
          {/* the gate sitting over the channel */}
          <rect x={330} y={64} width={w - 660} height={62} rx={8} fill={C.bgDeep} stroke={C.qwen} strokeWidth={2} />
          <line
            x1={w / 2}
            y1={126}
            x2={w / 2}
            y2={150}
            stroke={open ? C.qwen : `${C.gray}55`}
            strokeWidth={3}
            strokeDasharray="5 5"
          />
          <text x={w / 2} y={104} textAnchor="middle" fill={C.qwen} style={{ fontFamily: F.mono, fontSize: 26 }}>
            gate
          </text>
          <g opacity={named}>
            <text x={155} y={286} textAnchor="middle" fill={C.gray} style={{ fontFamily: F.regular, fontSize: 22 }}>
              source
            </text>
            <text x={w - 155} y={286} textAnchor="middle" fill={C.gray} style={{ fontFamily: F.regular, fontSize: 22 }}>
              drain
            </text>
            <text x={w / 2} y={286} textAnchor="middle" fill={open ? C.qwen : C.gray} style={{ fontFamily: F.mono, fontSize: 24 }}>
              {open ? "conducting" : "blocked"}
            </text>
          </g>
        </svg>

        <div
          style={{
            fontFamily: F.bold,
            fontSize: 190,
            lineHeight: 1,
            color: open ? C.qwen : C.gray,
            textShadow: open ? textGlow(C.qwen, 1.2) : "none",
            opacity: step < 0 ? 0.15 : 1,
            width: 140,
            textAlign: "center",
          }}
        >
          {step < 0 ? "0" : open ? "1" : "0"}
        </div>
      </div>

      <div style={{ height: 34 }} />
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 44,
          letterSpacing: 16,
          color: C.qwen,
          minHeight: 54,
        }}
      >
        {shown}
      </div>
    </AbsoluteFill>
  );
};

/** The floorplan of the alternative, with its power supply lit. */
export const LaserSource: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1460 }}>
        <Kicker delay={r(143.7)}>The photonic die</Kicker>
        <div style={{ height: 34 }} />
        <SiliconDie
          blocks={[
            { label: "laser", sub: "the source", span: 0.85, accent: C.neon },
            { label: "waveguides", sub: "the light path", span: 1.5 },
            { label: "interferometers", sub: "where the arithmetic happens", span: 2.2 },
            { label: "photodetectors", sub: "back into numbers", span: 1, cells: true },
          ]}
          active={0}
          activeAt={r(148.3)}
          label="one chip, no transistor in the signal path"
          note="continuous wave · nothing switches it on and off"
          noteAt={r(153.0)}
          width={1460}
          height={430}
          delay={r(143.9)}
          stagger={8}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The waveguide, and the copper trace it stands in for. */
export const Waveguides: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1440 }}>
        <Kicker delay={r(156.85)}>Waveguides</Kicker>
        <div style={{ height: 46 }} />
        <CarrierLane
          mode="photon"
          label="waveguide"
          sub="a tunnel about 500 nm × 220 nm, etched in silicon"
          width={1440}
          height={140}
          speed={0.8}
          delay={r(156.95)}
        />
        <div style={{ height: 54 }} />
        <CarrierLane
          mode="electron"
          label="copper trace"
          sub="the same job, one board layer down"
          width={1440}
          height={140}
          carriers={16}
          speed={0.5}
          delay={r(160.6)}
        />
        <div style={{ height: 44 }} />
        <Reveal delay={r(165.8)} y={14}>
          <Mono size={28} color={C.gray}>
            no current flows in the top one at all
          </Mono>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Where the arithmetic actually happens. */
export const Interference: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1440 }}>
        <Kicker delay={r(170.1)}>Interferometer</Kicker>
        <div style={{ height: 26 }} />
        <Interferometer
          keys={[
            { at: r(170.3), phase: 0 },
            { at: r(178.4), phase: 0 },
            { at: r(181.4), phase: 1 },
            { at: r(182.6), phase: 1 },
            { at: r(184.6), phase: 0.5 },
          ]}
          label="one beam in · two paths · one beam out"
          note="an optical crossing, carved straight into the silicon"
          noteAt={r(173.9)}
          width={1440}
          height={400}
          delay={r(170.3)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** A waveguide with operations sitting on it, and the beam never stopping. */
const OpticalMaze: React.FC<{ delay: number; width?: number }> = ({ delay, width = 1360 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const h = 200;
  const cy = h / 2;
  const nodes = [0.18, 0.38, 0.58, 0.78];
  const t = frame / fps;
  const headX = ((t * 0.34) % 1) * width;
  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} style={{ opacity: appear }}>
      <line x1={0} y1={cy} x2={width} y2={cy} stroke={`${C.neon}55`} strokeWidth={5} strokeLinecap="round" />
      <rect
        x={headX - 130}
        y={cy - 5}
        width={130}
        height={10}
        rx={5}
        fill={C.neon}
        style={{ filter: `drop-shadow(0 0 16px ${C.neon})` }}
      />
      {nodes.map((n, i) => {
        const x = n * width;
        // A node is lit while the head is on it — the operation happens in flight.
        const near = Math.max(0, 1 - Math.abs(headX - x) / 120);
        return (
          <g key={i}>
            <rect
              x={x - 34}
              y={cy - 34}
              width={68}
              height={68}
              rx={10}
              transform={`rotate(45 ${x} ${cy})`}
              fill={`${C.neon}${near > 0.4 ? "33" : "12"}`}
              stroke={C.neon}
              strokeWidth={2}
              opacity={0.5 + near * 0.5}
            />
            <text
              x={x}
              y={cy + 10}
              textAnchor="middle"
              fill={near > 0.4 ? C.white : C.gray}
              style={{ fontFamily: F.mono, fontSize: 28 }}
            >
              {i % 2 === 0 ? "×" : "+"}
            </text>
            <text x={x} y={cy + 78} textAnchor="middle" fill={C.gray} style={{ fontFamily: F.regular, fontSize: 20 }}>
              {i % 2 === 0 ? "weight" : "sum"}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/** Brightness as a value, the maze it crosses, and the loop it does not run. */
export const LightIsTheNumber: SceneComponent = ({ start }) => {
  const r = rel(start);
  const levels = [0.08, 0.26, 0.44, 0.63, 0.81, 1.0];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(185.55)} to={r(195.9)}>
        <div style={{ width: 1420 }}>
          <Kicker delay={r(185.7)}>What the beam is carrying</Kicker>
          <div style={{ height: 50 }} />
          <div style={{ display: "flex", gap: 26, justifyContent: "space-between" }}>
            {levels.map((v, i) => (
              <Reveal key={v} delay={r(186.0 + i * 0.45)} duration={12} y={18} style={{ flex: 1 }}>
                <div
                  style={{
                    height: 150,
                    borderRadius: 10,
                    background: C.neon,
                    opacity: 0.1 + v * 0.9,
                    boxShadow: glow(C.neon, v),
                  }}
                />
                <div
                  style={{
                    marginTop: 16,
                    textAlign: "center",
                    fontFamily: F.mono,
                    fontSize: 30,
                    color: C.white,
                  }}
                >
                  {v.toFixed(2)}
                </div>
              </Reveal>
            ))}
          </div>
          <div style={{ height: 34 }} />
          <Reveal delay={r(190.6)} y={14}>
            <Mono size={30} color={C.gray}>
              an amplitude, not a bit — one number per beam, per instant
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(195.85)} to={r(203.9)}>
        <div style={{ width: 1360 }}>
          <Kicker delay={r(196.0)}>The optical maze</Kicker>
          <div style={{ height: 40 }} />
          <OpticalMaze delay={r(196.2)} width={1360} />
          <div style={{ height: 24 }} />
          <Reveal delay={r(199.1)} y={14}>
            <Mono size={30} color={C.gray}>
              every operation happens to a beam that never stops moving
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(203.85)} to={r(208.94)}>
        <div style={{ width: 1420 }}>
          <Kicker delay={r(204.0)} accent={C.qwen}>
            What the electronic chip does instead
          </Kicker>
          <div style={{ height: 24 }} />
          <MemoryWall
            computeLabel="logic"
            computeSub="one operation at a time"
            memoryLabel="memory"
            memorySub="where the value waits"
            payload="one value"
            trafficAt={r(204.6)}
            travel={40}
            moveCost={0.82}
            computeCost={0.24}
            moveLabel="store it, then fetch it again"
            computeCostLabel="the arithmetic itself"
            costsAt={r(206.3)}
            accent={C.qwen}
            width={1420}
            delay={r(204.1)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
