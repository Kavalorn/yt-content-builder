import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

const hash = (i: number, salt: number) => {
  const s = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * More code than anyone can read, drawn as a river: lines of code stream in
 * from the left on many lanes, faster than a person could follow, and a share
 * of them are red — the bugs riding along. Optionally a gate (`gateAt`) rises
 * in the stream: from then on every red line hits it, stops dead and drops out,
 * while clean lines pass through. Under the river, a human reviewer's two
 * meters — what was written against what was read — make the mismatch a shape
 * instead of a claim.
 *
 * Why not `TokenStream`: that is one sequence being produced token by token, a
 * statement about generation order. Why not `GateSequence`: those walkers are a
 * population thinning through doors; here the point is *volume and speed* and
 * one filter in the middle of it. Why not `Deluge`: that floods a block of
 * systems from every side, with no reader and no filter in the stream.
 *
 * Everything is a pure function of the frame (lines are spawned on a fixed
 * schedule and seeded by index), so scrubbing in Studio is stable.
 */
export const CodeFlood: React.FC<{
  lanes?: number;
  /** Frame the first line enters. */
  flowAt?: number;
  /** Lines entering per frame, across all lanes. */
  rate?: number;
  /** Pixels a line moves per frame. */
  speed?: number;
  /** Share of lines that are bugs (drawn in `bugColor`). */
  bugShare?: number;
  /** Frame the gate rises. Leave out for no gate. */
  gateAt?: number;
  /** Gate position as a share of the river width. */
  gateX?: number;
  gateLabel?: string;
  gateSub?: string;
  gateMark?: React.ReactNode;
  /** Label of the "caught" counter under the gate. Leave out to hide it. */
  caughtLabel?: string;
  /** The person reviewing it all. Leave out to drop the meters. */
  reader?: { label: string; sub?: string; icon?: IconName; at?: number };
  writtenLabel?: string;
  readLabel?: string;
  /** How far the "read" meter gets while "written" fills (0–1). */
  readShare?: number;
  /** The writer on the left edge of the river. */
  source?: { label: string; sub?: string; icon?: IconName };
  width?: number;
  height?: number;
  accent?: string;
  bugColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  lanes = 9,
  flowAt = 0,
  rate = 0.8,
  speed = 16,
  bugShare = 0.14,
  gateAt,
  gateX = 0.64,
  gateLabel,
  gateSub,
  gateMark,
  caughtLabel,
  reader,
  writtenLabel = "written",
  readLabel = "read",
  readShare = 0.04,
  source,
  width = 1640,
  height = 600,
  accent = C.neon,
  bugColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const ramp = (from: number, dur = 14) =>
    interpolate(frame, [from, from + dur], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });

  const srcW = source ? 230 : 0;
  const meterH = reader ? 150 : 0;
  const riverW = width - srcW;
  const riverH = height - meterH;
  const laneH = riverH / lanes;
  const gx = gateX * riverW;
  const hasGate = gateAt !== undefined;
  const gate = hasGate ? ramp(gateAt, 16) : 0;
  const catchFrom = hasGate ? gateAt + 6 : Infinity;

  // Only the lines that can be on screen: spawned, and not yet past the edge.
  const maxLen = 320;
  const life = (riverW + maxLen) / speed;
  const i1 = Math.floor((frame - flowAt) * rate);
  const i0 = Math.max(0, Math.floor((frame - flowAt - life) * rate));

  const lines: React.ReactNode[] = [];
  let lastHit = -Infinity;
  for (let i = i0; i <= i1; i++) {
    const spawn = flowAt + i / rate;
    const age = frame - spawn;
    if (age < 0) continue;
    const len = 70 + hash(i, 1) * 240;
    const lane = Math.floor(hash(i, 2) * lanes);
    const bug = hash(i, 3) < bugShare;
    const hitFrame = spawn + gx / speed;
    const caught = bug && hitFrame >= catchFrom;
    let x = -len + age * speed;
    let y = lane * laneH + laneH / 2 - 6;
    let op = 1;
    if (caught && frame >= hitFrame) {
      const t = frame - hitFrame;
      x = gx - len - 8;
      y += t * t * 0.55;
      op = Math.max(0, 1 - t / 18);
      if (t < 6) lastHit = Math.max(lastHit, hitFrame);
      if (op <= 0) continue;
    }
    if (x > riverW) continue;
    const a = 0.18 + hash(i, 4) * 0.25;
    const b = a + 0.06 + hash(i, 5) * 0.3;
    const bg = bug
      ? `linear-gradient(90deg, ${bugColor} 0 ${a * 100}%, transparent ${a * 100}% ${a * 100 + 3}%, ${bugColor}bb ${a * 100 + 3}% 100%)`
      : `linear-gradient(90deg, ${C.teal} 0 ${a * 100}%, transparent ${a * 100}% ${a * 100 + 3}%, ${C.gray}88 ${a * 100 + 3}% ${b * 100}%, transparent ${b * 100}% ${b * 100 + 3}%, ${accent}77 ${b * 100 + 3}% 100%)`;
    lines.push(
      <div
        key={i}
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: len,
          height: 12,
          borderRadius: 6,
          background: bg,
          opacity: op * (bug ? 1 : 0.85),
          boxShadow: bug ? `0 0 14px ${bugColor}88` : undefined,
        }}
      />,
    );
  }

  let caughtCount = 0;
  if (hasGate && caughtLabel) {
    for (let i = 0; i <= i1; i++) {
      if (hash(i, 3) >= bugShare) continue;
      const hit = flowAt + i / rate + gx / speed;
      if (hit >= catchFrom && hit <= frame) caughtCount++;
    }
  }

  const flash = Math.max(0, 1 - (frame - lastHit) / 8);
  const head = ramp(delay, 14);

  const writtenFill = ramp(flowAt, 80);
  const readFill = reader ? interpolate(frame, [reader.at ?? flowAt, (reader.at ?? flowAt) + 240], [0, readShare], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  }) : 0;
  const readerIn = reader ? ramp(reader.at ?? flowAt, 16) : 0;

  return (
    <div style={{ position: "relative", width, height, opacity: head, ...style }}>
      {source ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: riverH / 2 - 90,
            width: srcW - 30,
            height: 180,
            borderRadius: 18,
            border: `1.5px solid ${accent}88`,
            background: "rgba(26,30,35,0.9)",
            boxShadow: glow(accent, 0.6),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            zIndex: 2,
          }}
        >
          <Icon name={source.icon ?? "sparkle"} size={56} color={accent} />
          <div style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>{source.label}</div>
          {source.sub ? (
            <div style={{ fontFamily: F.mono, fontSize: 17, color: C.gray }}>{source.sub}</div>
          ) : null}
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          left: srcW,
          top: 0,
          width: riverW,
          height: riverH,
          overflow: "hidden",
          maskImage: "linear-gradient(90deg, transparent 0, black 6%, black 92%, transparent 100%)",
        }}
      >
        {Array.from({ length: lanes + 1 }, (_, k) => (
          <div
            key={k}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: k * laneH,
              height: 1,
              background: `${C.panel}88`,
            }}
          />
        ))}
        {lines}
      </div>

      {hasGate && gate > 0 ? (
        <>
          <div
            style={{
              position: "absolute",
              left: srcW + gx - 4,
              top: riverH * (1 - gate) - 10,
              width: 8,
              height: (riverH + 20) * gate,
              borderRadius: 4,
              background: flash > 0 ? `linear-gradient(180deg, ${accent}, ${bugColor})` : accent,
              boxShadow: glow(flash > 0 ? bugColor : accent, 1 + flash * 1.5),
            }}
          />
          <div
            style={{
              position: "absolute",
              left: srcW + gx,
              top: -96,
              translate: "-50% 0px",
              display: "flex",
              alignItems: "center",
              gap: 14,
              opacity: gate,
              whiteSpace: "nowrap",
            }}
          >
            {gateMark}
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 32, color: accent, textShadow: textGlow(accent, 0.6) }}>
                {gateLabel}
              </div>
              {gateSub ? (
                <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>{gateSub}</div>
              ) : null}
            </div>
          </div>
          {caughtLabel ? (
            <div
              style={{
                position: "absolute",
                left: srcW + gx - 24,
                top: riverH + 14,
                translate: "-100% 0px",
                fontFamily: F.mono,
                fontSize: 24,
                color: bugColor,
                opacity: gate,
                whiteSpace: "nowrap",
              }}
            >
              {caughtLabel} {caughtCount}
            </div>
          ) : null}
        </>
      ) : null}

      {reader ? (
        <div
          style={{
            position: "absolute",
            left: srcW,
            right: 0,
            bottom: 0,
            height: meterH - 30,
            display: "flex",
            alignItems: "center",
            gap: 30,
            opacity: readerIn,
            translate: `0px ${(1 - readerIn) * 16}px`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, width: 300 }}>
            <Icon name={reader.icon ?? "eye"} size={46} color={C.white} />
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 26, color: C.white }}>{reader.label}</div>
              {reader.sub ? (
                <div style={{ fontFamily: F.mono, fontSize: 17, color: C.gray }}>{reader.sub}</div>
              ) : null}
            </div>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: writtenLabel, fill: writtenFill, col: accent },
              { label: readLabel, fill: readFill, col: C.white },
            ].map((m) => (
              <div key={m.label} style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div style={{ width: 110, fontFamily: F.mono, fontSize: 20, color: C.gray, textAlign: "right" }}>
                  {m.label}
                </div>
                <div
                  style={{
                    flex: 1,
                    height: 18,
                    borderRadius: 9,
                    background: "rgba(42,50,58,0.6)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      background: m.col,
                      boxShadow: glow(m.col, 0.5),
                      transform: `scaleX(${m.fill})`,
                      transformOrigin: "left center",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};
