import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type MergeStage = {
  label: string;
  sub?: string;
  icon?: IconName;
  /** Frame the stage box appears. */
  at?: number;
};

export type MergeEnd = { label: string; sub?: string; icon?: IconName };

const rnd = (i: number, k: number) => {
  const s = Math.sin(i * 77.3 + k * 191.9) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A row of separate specialist stages — each its own box, its own model — and
 * the moment they become one model spanning the whole row.
 *
 * `FlowChain` draws a pipeline and can show it losing information, but it has
 * no way to say "and now this is a single thing": its nodes are the claim.
 * `Cascade` merges exactly two stages with a fallback route between them.
 * This is the foundation-model argument in general form — N hand-built
 * specialists, each tuned for its own step and blind to the rest, replaced by
 * one pretrained model trained across all of them — for reconstruction
 * chains, NLP task zoos, any "one model per job" pipeline.
 *
 * Everything the argument needs is a prop with its own frame, so each beat
 * lands on its own sentence:
 * - `scanAt` / `scanEvery` lights the stages in turn, handing work down the line;
 * - `badge` + `badgeAt` puts a chip (e.g. "ML") on every box — an improvement
 *   that lives inside that box;
 * - `focus` + `focusAt` lights one specialist and dims the others, until
 *   `focusEnd` if given;
 * - `narrowAt` thins every handoff relative to the one before it — each stage
 *   only sees what the previous one chose to pass along;
 * - `panoramaAt` draws the whole input as a strip above the row, and
 *   `sliceAt` narrows each stage's view of it to a keyhole;
 * - `mergeAt` closes the gaps and turns the boxes into one `merged` model,
 *   whose view of the strip is the whole strip;
 * - `flowAt` / `flowEvery` runs work through the line, denser with a smaller
 *   `flowEvery`.
 */
export const SpecialistMerge: React.FC<{
  stages: MergeStage[];
  input?: MergeEnd;
  output?: MergeEnd;
  merged?: MergeEnd;
  mergeAt?: number;
  badge?: string;
  badgeAt?: number;
  focus?: number;
  focusAt?: number;
  focusEnd?: number;
  scanAt?: number;
  scanEvery?: number;
  narrowAt?: number;
  panoramaAt?: number;
  panoramaLabel?: string;
  sliceAt?: number;
  flowAt?: number;
  flowEvery?: number;
  width?: number;
  boxHeight?: number;
  endWidth?: number;
  gap?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  stages,
  input,
  output,
  merged,
  mergeAt,
  badge,
  badgeAt,
  focus,
  focusAt,
  focusEnd,
  scanAt,
  scanEvery = 18,
  narrowAt,
  panoramaAt,
  panoramaLabel,
  sliceAt,
  flowAt,
  flowEvery = 14,
  width = 1640,
  boxHeight = 150,
  endWidth = 210,
  gap = 54,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ramp = (at: number | undefined, len = 18) =>
    at === undefined ? 0 : interpolate(frame, [at, at + len], [0, 1], { ...clamp, easing: EASE });

  const n = stages.length;
  const m = ramp(mergeAt, 26);
  const endGap = gap;
  const leftEdge = input ? endWidth + endGap : 0;
  const rightEdge = output ? endWidth + endGap : 0;
  const span = width - leftEdge - rightEdge;
  const g = gap * (1 - m);
  const boxW = (span - g * (n - 1)) / n;
  const boxX = (i: number) => leftEdge + i * (boxW + g);

  const panoTop = 0;
  const panoH = panoramaAt === undefined ? 0 : 86;
  const coneH = panoramaAt === undefined ? 0 : 110;
  const rowTop = panoTop + panoH + coneH;
  const midY = rowTop + boxHeight / 2;
  const height = rowTop + boxHeight + 70;

  const narrow = ramp(narrowAt, 30);
  const slice = ramp(sliceAt, 22);
  const pano = ramp(panoramaAt, 20);
  const foc = focus === undefined ? 0 : ramp(focusAt, 14) * (1 - ramp(focusEnd, 14));
  // Long stage names have to fit narrow boxes in a five- or six-stage row.
  const labelSize = Math.min(28, boxW / 6.6);

  // Handoff thickness: the k-th handoff from the left, 0 = input → first stage.
  const thick = (k: number) => {
    const base = 16;
    const lossy = base * (1 - (k / (n + 1)) * 0.8);
    return interpolate(narrow, [0, 1], [base, lossy]) * (1 - m) + base * m;
  };

  const scanOf = (i: number) => {
    if (scanAt === undefined) return 0;
    const at = scanAt + i * scanEvery;
    return interpolate(frame, [at, at + 6, at + scanEvery + 4, at + scanEvery + 12], [0, 1, 1, 0], clamp);
  };

  // Strip of raw signals the stages look at.
  const bars = 120;
  const sliceW = 70;

  const connectors: { x1: number; x2: number; k: number }[] = [];
  if (input) connectors.push({ x1: endWidth, x2: boxX(0), k: 0 });
  for (let i = 0; i < n - 1; i++) connectors.push({ x1: boxX(i) + boxW, x2: boxX(i + 1), k: i + 1 });
  if (output) connectors.push({ x1: boxX(n - 1) + boxW, x2: width - endWidth, k: n });

  const flowing = flowAt !== undefined && frame >= flowAt;
  const dots: { x: number; o: number }[] = [];
  if (flowing && flowAt !== undefined) {
    const speed = width / 75;
    const born = Math.floor((frame - flowAt) / flowEvery);
    for (let b = Math.max(0, born - Math.ceil(80 / flowEvery)); b <= born; b++) {
      const age = frame - flowAt - b * flowEvery;
      const x = age * speed;
      if (x < 0 || x > width) continue;
      dots.push({ x, o: interpolate(x, [0, 40, width - 40, width], [0, 1, 1, 0], clamp) });
    }
  }

  const endNode = (e: MergeEnd, x: number, at: number) => {
    const p = ramp(at, 16);
    return (
      <div
        style={{
          position: "absolute",
          left: x,
          top: rowTop,
          width: endWidth,
          height: boxHeight,
          borderRadius: 18,
          border: `1px dashed ${C.gray}66`,
          background: `${C.bgDeep}aa`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: p,
          translate: `0px ${(1 - p) * 16}px`,
        }}
      >
        {e.icon ? <Icon name={e.icon} size={34} color={C.gray} /> : null}
        <div style={{ fontFamily: F.bold, fontSize: 28, color: C.white, textAlign: "center" }}>{e.label}</div>
        {e.sub ? <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray, letterSpacing: 1.5 }}>{e.sub}</div> : null}
      </div>
    );
  };

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {panoramaAt !== undefined ? (
        <div style={{ position: "absolute", left: leftEdge, top: panoTop, width: span, height: panoH, opacity: pano }}>
          <svg width={span} height={panoH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <rect x={0} y={0} width={span} height={panoH} rx={12} fill={`${C.bgDeep}cc`} stroke={`${C.teal}66`} />
            {Array.from({ length: bars }, (_, b) => {
              const x = 10 + (b / (bars - 1)) * (span - 20);
              const hgt = 8 + rnd(b, 1) * (panoH - 26) * (0.4 + 0.6 * Math.abs(Math.sin(b * 0.17)));
              let lit = 1;
              if (slice > 0) {
                let inside = 0;
                for (let i = 0; i < n; i++) {
                  const c = boxX(i) - leftEdge + boxW / 2;
                  if (Math.abs(x - c) < sliceW / 2) inside = 1;
                }
                const sliced = 0.14 + inside * 0.86;
                lit = interpolate(slice, [0, 1], [1, sliced]) * (1 - m) + m;
              }
              return (
                <rect
                  key={b}
                  x={x - 2}
                  y={panoH / 2 - hgt / 2}
                  width={4}
                  height={hgt}
                  rx={2}
                  fill={rnd(b, 2) > 0.8 ? accent : C.white}
                  opacity={0.85 * lit}
                />
              );
            })}
          </svg>
          {panoramaLabel ? (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: -34,
                fontFamily: F.mono,
                fontSize: 18,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: C.gray,
              }}
            >
              {panoramaLabel}
            </div>
          ) : null}
        </div>
      ) : null}

      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* Keyhole cones from each stage up to its slice of the strip */}
        {panoramaAt !== undefined && slice > 0
          ? stages.map((s, i) => {
              const c = boxX(i) + boxW / 2;
              const o = slice * (1 - m) * 0.9;
              return (
                <polygon
                  key={s.label}
                  points={`${c - sliceW / 2},${panoH} ${c + sliceW / 2},${panoH} ${c + 8},${rowTop} ${c - 8},${rowTop}`}
                  fill={`${accent}22`}
                  stroke={`${accent}66`}
                  strokeWidth={1}
                  opacity={o}
                />
              );
            })
          : null}
        {panoramaAt !== undefined && m > 0 ? (
          <polygon
            points={`${leftEdge},${panoH} ${leftEdge + span},${panoH} ${boxX(n - 1) + boxW},${rowTop} ${boxX(0)},${rowTop}`}
            fill={`${accent}18`}
            stroke={`${accent}55`}
            strokeWidth={1}
            opacity={m}
          />
        ) : null}

        {connectors.map((c) => {
          const t = thick(c.k);
          const shown = c.k === 0 ? ramp(stages[0].at ?? delay, 16) : ramp(stages[Math.min(n - 1, c.k)].at ?? delay + c.k * stagger, 16);
          return (
            <g key={c.k} opacity={shown}>
              <rect x={c.x1} y={midY - t / 2} width={Math.max(0, c.x2 - c.x1)} height={t} rx={t / 2} fill={`${C.teal}55`} />
              {c.x2 - c.x1 > 20 ? (
                <polygon
                  points={`${c.x2 - 14},${midY - t / 2 - 8} ${c.x2},${midY} ${c.x2 - 14},${midY + t / 2 + 8}`}
                  fill={C.teal}
                  opacity={1 - m}
                />
              ) : null}
            </g>
          );
        })}

        {dots.map((d, i) => {
          // Dots are as wide as the handoff they are currently on.
          let k = 0;
          for (const c of connectors) if (d.x >= c.x1) k = c.k;
          const r = Math.max(3, thick(k) / 2 - 1);
          return <circle key={i} cx={d.x} cy={midY} r={r} fill={accent} opacity={d.o} style={{ filter: `drop-shadow(0 0 6px ${accent})` }} />;
        })}
      </svg>

      {input ? endNode(input, 0, delay) : null}
      {output ? endNode(output, width - endWidth, (stages[n - 1].at ?? delay + (n - 1) * stagger) + 8) : null}

      {stages.map((s, i) => {
        const at = s.at ?? delay + i * stagger;
        const p = ramp(at, 16);
        const sc = scanOf(i);
        const dim = foc > 0 && i !== focus ? 1 - foc * 0.7 : 1;
        const lit = Math.max(sc, foc > 0 && i === focus ? foc : 0);
        const b = badge ? ramp((badgeAt ?? at) + i * 6, 12) : 0;
        return (
          <div
            key={s.label}
            style={{
              position: "absolute",
              left: boxX(i),
              top: rowTop,
              width: boxW,
              height: boxHeight,
              borderRadius: 18,
              background: `linear-gradient(160deg, ${C.panel}f2, ${C.bg}ee)`,
              border: `${1 + lit}px solid ${
                m > 0
                  ? `${C.teal}${Math.round((1 - m) * 136).toString(16).padStart(2, "0")}`
                  : lit > 0.05
                    ? accent
                    : `${C.teal}88`
              }`,
              boxShadow: lit > 0.05 ? glow(accent, lit) : "0 18px 40px rgba(0,0,0,0.45)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              opacity: p * dim,
              translate: `0px ${(1 - p) * 20}px`,
            }}
          >
            <div style={{ opacity: 1 - m, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              {s.icon ? <Icon name={s.icon} size={34} color={lit > 0.05 ? accent : C.gray} /> : null}
              <div style={{ fontFamily: F.bold, fontSize: labelSize, color: C.white, textAlign: "center", lineHeight: 1.1 }}>{s.label}</div>
              {s.sub ? <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray, letterSpacing: 1.5 }}>{s.sub}</div> : null}
            </div>
            {badge && b > 0 ? (
              <div
                style={{
                  position: "absolute",
                  top: -16,
                  right: 14,
                  padding: "3px 12px",
                  borderRadius: 999,
                  background: accent,
                  color: C.bg,
                  fontFamily: F.mono,
                  fontSize: 17,
                  fontWeight: 700,
                  letterSpacing: 1.5,
                  opacity: b * (1 - m),
                  translate: `0px ${(1 - b) * 8}px`,
                }}
              >
                {badge}
              </div>
            ) : null}
          </div>
        );
      })}

      {merged && m > 0 ? (
        <div
          style={{
            position: "absolute",
            left: boxX(0) - 6,
            top: rowTop - 6,
            width: boxX(n - 1) + boxW - boxX(0) + 12,
            height: boxHeight + 12,
            borderRadius: 22,
            border: `2px solid ${accent}`,
            background: `linear-gradient(160deg, ${accent}26, ${C.bgDeep}e6)`,
            boxShadow: glow(accent, 1.3 * m),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            // A row that arrives already merged still enters with its stages.
            opacity: m * ramp(stages[0].at ?? delay, 16),
          }}
        >
          {/* Faint seams where the old boxes used to end */}
          {stages.slice(1).map((s, i) => (
            <div
              key={s.label}
              style={{
                position: "absolute",
                left: boxX(i + 1) - boxX(0) + 6,
                top: 18,
                bottom: 18,
                borderLeft: `1px dashed ${accent}33`,
              }}
            />
          ))}
          {merged.icon ? <Icon name={merged.icon} size={46} color={accent} /> : null}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white, textShadow: textGlow(accent, 0.8), whiteSpace: "nowrap" }}>
              {merged.label}
            </div>
            {merged.sub ? (
              <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: accent, textTransform: "uppercase" }}>{merged.sub}</div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};
