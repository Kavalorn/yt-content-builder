import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type LoopStage = {
  label: string;
  sub?: string;
  accent?: string;
};

/**
 * A closed control loop: the stages of one cycle, the rail that feeds the
 * result back into the next cycle, and the time budget one cycle gets.
 *
 * `FlowChain` and `StageRail` both draw a pipeline that ends — everything
 * enters at the left and leaves at the right, and nothing in the drawing says
 * the output comes back as the next input. For anything that runs at a rate
 * (a game agent, a robot, a trading loop, a scheduler) that return path is the
 * entire claim, and so is the number attached to it: a loop at 10 Hz means
 * every stage inside it has 100 ms, total, or the loop misses its deadline.
 * `ForwardBackward` has a return rail but says something else with it — its
 * lower path is a second, different traversal of the same stages, not the same
 * signal coming round again.
 *
 * The budget bar is the point of the component, not decoration: the cycle time
 * is drawn against the deadline, so "fast enough" is something the viewer sees
 * rather than something the voice asserts. A `spent` wider than `total` runs
 * over the deadline line on purpose — that is what a missed frame looks like.
 */
export const ControlLoop: React.FC<{
  stages: LoopStage[];
  /** Printed on the return rail — what closes the loop, and how often. */
  rateLabel?: string;
  returnLabel?: string;
  /** Frame the return rail draws. Defaults to just after the stages land. */
  returnAt?: number;
  /** Index of the stage that carries the argument. Lit in `accent`. */
  active?: number | null;
  /** One cycle's deadline against what the loop actually spends inside it. */
  budget?: {
    total: number;
    spent: number;
    totalLabel?: string;
    spentLabel?: string;
    at?: number;
  };
  /** Frame a signal starts running the circuit, and frames per lap. */
  runAt?: number;
  runEvery?: number;
  note?: string;
  noteAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  stages,
  rateLabel,
  returnLabel = "result becomes the next input",
  returnAt,
  active = null,
  budget,
  runAt,
  runEvery = 50,
  note,
  noteAt,
  width = 1500,
  height = 300,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();

  const n = stages.length;
  const gap = 26;
  const boxW = (width - gap * (n - 1)) / n;
  const boxH = 118;
  const railY = height - 52;

  const cx = (i: number) => i * (boxW + gap) + boxW / 2;

  // Perimeter of one cycle: across the boxes, down off the last one, back
  // along the rail, up into the first one.
  const pts: { x: number; y: number }[] = [
    { x: cx(0), y: boxH / 2 },
    { x: cx(n - 1), y: boxH / 2 },
    { x: cx(n - 1), y: railY },
    { x: cx(0), y: railY },
    { x: cx(0), y: boxH },
  ];
  const segs = pts.slice(1).map((p, i) => {
    const q = pts[i];
    return { from: q, to: p, len: Math.abs(p.x - q.x) + Math.abs(p.y - q.y) };
  });
  const total = segs.reduce((a, s) => a + s.len, 0);

  const lap = runAt === undefined ? -1 : ((frame - runAt) % runEvery) / runEvery;
  const walked = lap < 0 ? 0 : lap * total;
  let acc = 0;
  let dot = pts[0];
  for (const s of segs) {
    if (walked <= acc + s.len) {
      const t = s.len === 0 ? 0 : (walked - acc) / s.len;
      dot = { x: s.from.x + (s.to.x - s.from.x) * t, y: s.from.y + (s.to.y - s.from.y) * t };
      break;
    }
    acc += s.len;
  }

  const railFrom = returnAt ?? delay + 18;
  const railDraw = interpolate(frame, [railFrom, railFrom + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const bAt = budget?.at ?? delay + 40;
  const bGrow = interpolate(frame, [bAt, bAt + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const scale = budget ? Math.max(budget.total, budget.spent) * 1.12 : 1;

  return (
    <div style={{ width, ...style }}>
      <div style={{ position: "relative", width, height }}>
        <svg
          width={width}
          height={height}
          style={{ position: "absolute", inset: 0, overflow: "visible" }}
        >
          {/* forward arrows between the boxes */}
          {stages.slice(1).map((s, i) => {
            const x = (i + 1) * (boxW + gap) - gap / 2;
            const on = interpolate(
              frame,
              [delay + i * stagger + 10, delay + i * stagger + 24],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            );
            return (
              <path
                key={s.label}
                d={`M ${x - 9} ${boxH / 2 - 9} L ${x + 4} ${boxH / 2} L ${x - 9} ${boxH / 2 + 9}`}
                fill="none"
                stroke={C.gray}
                strokeWidth={2.4}
                strokeLinecap="round"
                opacity={on * 0.8}
              />
            );
          })}

          {/* return rail */}
          <path
            d={`M ${cx(n - 1)} ${boxH} L ${cx(n - 1)} ${railY} L ${cx(0)} ${railY} L ${cx(0)} ${boxH + 14}`}
            fill="none"
            stroke={accent}
            strokeWidth={2.4}
            strokeDasharray={1400}
            strokeDashoffset={1400 * (1 - railDraw)}
            opacity={0.75}
          />
          <path
            d={`M ${cx(0) - 8} ${boxH + 22} L ${cx(0)} ${boxH + 10} L ${cx(0) + 8} ${boxH + 22}`}
            fill="none"
            stroke={accent}
            strokeWidth={2.6}
            strokeLinecap="round"
            opacity={railDraw}
          />

          {lap >= 0 ? (
            <circle cx={dot.x} cy={dot.y} r={7} fill={accent} opacity={0.95} />
          ) : null}
        </svg>

        {stages.map((s, i) => {
          const on = active === i;
          const tone = s.accent ?? (on ? accent : C.gray);
          const e = interpolate(
            frame,
            [delay + i * stagger, delay + i * stagger + 14],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
          );
          return (
            <div
              key={s.label}
              style={{
                position: "absolute",
                left: i * (boxW + gap),
                top: 0,
                width: boxW,
                height: boxH,
                borderRadius: 14,
                background: on ? `${tone}18` : C.panelSoft,
                border: `1px solid ${tone}${on ? "cc" : "44"}`,
                boxShadow: on ? glow(tone, 0.5) : "none",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "0 16px",
                opacity: e,
                translate: `0px ${(1 - e) * 16}px`,
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: on ? C.white : C.white,
                  textAlign: "center",
                  textShadow: on ? textGlow(tone, 0.8) : "none",
                }}
              >
                {s.label}
              </div>
              {s.sub ? (
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 19,
                    color: on ? tone : C.gray,
                    textAlign: "center",
                  }}
                >
                  {s.sub}
                </div>
              ) : null}
            </div>
          );
        })}

        <div
          style={{
            position: "absolute",
            left: 0,
            top: railY + 8,
            width,
            display: "flex",
            justifyContent: "center",
            gap: 18,
            alignItems: "baseline",
            opacity: railDraw,
          }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>
            {returnLabel}
          </span>
          {rateLabel ? (
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 26,
                color: accent,
                textShadow: textGlow(accent, 0.7),
              }}
            >
              {rateLabel}
            </span>
          ) : null}
        </div>
      </div>

      {budget ? (
        <div style={{ marginTop: 54, width }}>
          <div
            style={{
              position: "relative",
              height: 58,
              borderRadius: 10,
              background: "rgba(42,50,58,0.45)",
              border: `1px solid ${C.panel}`,
              overflow: "visible",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: `${(budget.spent / scale) * bGrow * 100}%`,
                borderRadius: 10,
                background: `linear-gradient(90deg, ${accent}55, ${accent}22)`,
                border: `1px solid ${accent}88`,
                boxShadow: glow(accent, 0.4),
                display: "flex",
                alignItems: "center",
                paddingLeft: 18,
                overflow: "hidden",
              }}
            >
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 26,
                  color: C.white,
                  whiteSpace: "nowrap",
                  opacity: bGrow,
                }}
              >
                {budget.spentLabel}
              </span>
            </div>
            <div
              style={{
                position: "absolute",
                left: `${(budget.total / scale) * 100}%`,
                top: -12,
                bottom: -12,
                width: 2,
                background: C.white,
                opacity: bGrow * 0.85,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: `${(budget.total / scale) * 100}%`,
                top: -46,
                fontFamily: F.mono,
                fontSize: 21,
                color: C.white,
                whiteSpace: "nowrap",
                marginLeft: 12,
                opacity: bGrow,
              }}
            >
              {budget.totalLabel}
            </div>
          </div>
        </div>
      ) : null}

      {note ? (
        <div
          style={{
            marginTop: 26,
            fontFamily: F.regular,
            fontSize: 30,
            color: C.white,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 60, (noteAt ?? delay + 60) + 14],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
