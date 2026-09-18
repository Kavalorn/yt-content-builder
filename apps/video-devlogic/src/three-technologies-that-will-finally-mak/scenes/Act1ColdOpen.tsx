import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { Sub, Kicker } from "../../shared/Type";
import { C, EASE, F } from "../../shared/theme";
import { ShiftRail } from "../components/Shifts";
import { rel, type SceneComponent } from "../timeline";

/**
 * The stamp that lands on the card in the first second. Five frames, because
 * the beat is a verdict, not a transition.
 */
const CancelStamp: React.FC<{ at: number; size: number }> = ({ at, size }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 5], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  if (p <= 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        opacity: p,
        scale: interpolate(p, [0, 1], [1.3, 1], { output: "perceptual-scale" }),
        filter: `drop-shadow(0 0 30px ${C.danger}aa)`,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r="43"
          fill="none"
          stroke={C.danger}
          strokeWidth="6"
          opacity="0.92"
        />
        <line
          x1="21"
          y1="79"
          x2="79"
          y2="21"
          stroke={C.danger}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

/** Cold open: the object of the whole video, cancelled. No copy, one verdict. */
export const HoldTheOrder: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
        <GpuBoard
          sub="24 GB class · 350 W · the default recommendation"
          width={980}
          accent={C.neon}
          delay={0}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CancelStamp at={at(0.62)} size={420} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The received wisdom, written down as a list of requirements so that the
 * "they are completely wrong" line has something to strike through. Amber
 * while it is only an assertion; struck in red the moment the voice rejects it.
 */
export const StandardAdvice: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 130px" }}>
      <Kicker delay={at(3.9)} accent={C.qwen}>
        The default build advice
      </Kicker>
      <div style={{ height: 54 }} />
      <Ledger
        width={1300}
        size={36}
        accent={C.qwen}
        missColor={C.danger}
        items={[
          {
            label: "One flagship card",
            sub: "24 GB, whatever it costs",
            at: at(4.3),
            state: "missing",
            missAt: at(13.95),
          },
          {
            label: "A second card for headroom",
            sub: "48 GB, twice the price",
            at: at(6.6),
            state: "missing",
            missAt: at(14.2),
          },
          {
            label: "A kilowatt supply and the wiring for it",
            sub: "plus the noise",
            at: at(9.3),
            state: "missing",
            missAt: at(14.45),
          },
          {
            label: "One vendor, one software stack",
            sub: "no alternatives considered",
            at: at(11.4),
            state: "missing",
            missAt: at(14.7),
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The promise: three named shifts, in the order the film pays them off. */
export const ThreeShifts: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <ShiftRail delays={[at(16.3), at(17.7), at(19.0)]} />
      <Sub delay={at(20.1)} size={34}>
        two of them you can buy today · one of them you cannot
      </Sub>
    </AbsoluteFill>
  );
};

/** What the lock actually consists of, then the shape of the way out. */
export const NotWhatYouExpect: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(23.66)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 44,
          }}
        >
          <Kicker delay={at(21.3)} accent={C.danger}>
            What actually holds the price up
          </Kicker>
          <ChipRow
            items={["one connector", "one memory supply chain", "one price"]}
            delay={at(21.7)}
            stagger={9}
            accent={C.danger}
            size={34}
          />
        </div>
      </Phase>

      <Phase from={at(23.66)} to={at(27.39)}>
        <SplitCompare
          delay={at(23.8)}
          centerGlyph="≠"
          left={
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
              <div style={{ display: "flex", gap: 26 }}>
                {[0, 1, 2].map((i) => (
                  <Icon key={i} name="gpu" size={92} color={C.danger} />
                ))}
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 40, color: C.danger, letterSpacing: 2 }}>
                3 × 350 W
              </div>
            </div>
          }
          right={
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
              <Icon name="cpu" size={92} color={C.neon} />
              <div style={{ fontFamily: F.mono, fontSize: 40, color: C.neon, letterSpacing: 2 }}>
                1 × 120 W
              </div>
            </div>
          }
        />
      </Phase>
    </AbsoluteFill>
  );
};
