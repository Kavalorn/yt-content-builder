import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type CloudProbe = {
  /** Position in cloud units: the boundary is the unit circle (rotated ellipse). */
  x: number;
  y: number;
  /** Frame the event arrives. */
  at: number;
  /** Override the inside/outside test. */
  flag?: boolean;
  /** Text on the flag, replacing the component-wide `flagLabel`. */
  label?: string;
};

const rnd = (i: number, k: number) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Anomaly detection as a picture: a dense cloud of ordinary examples the
 * model has learned, the boundary of what "ordinary" covers, and new events
 * landing on it — the ones inside settle into the cloud, the ones outside it
 * get a flag.
 *
 * A classifier picture (`SortBins`, `DecisionCard`) needs a named class for
 * every outcome, which is exactly what an anomaly does not have: there is no
 * bin for the unknown. Here nothing is named except "ordinary" — the cloud is
 * the training data (`fillAt` / `fillOver`, so the viewer watches it being
 * learned), the dashed contour is the learned sense of normal
 * (`boundaryAt`), and an event is interesting only by where it lands. The
 * flag says "look here", not what it is; `struck` puts a crossed-out claim
 * next to it ("discovery") for the "not proof, just a pointer" beat.
 */
export const OutlierCloud: React.FC<{
  points?: number;
  fillAt?: number;
  fillOver?: number;
  boundaryAt?: number;
  cloudLabel?: string;
  cloudSub?: string;
  cloudLabelAt?: number;
  probes?: CloudProbe[];
  flagLabel?: string;
  struck?: { label: string; at: number };
  width?: number;
  height?: number;
  accent?: string;
  flagColor?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  points = 460,
  fillAt = 0,
  fillOver = 90,
  boundaryAt,
  cloudLabel,
  cloudSub,
  cloudLabelAt,
  probes = [],
  flagLabel = "look here",
  struck,
  width = 1500,
  height = 760,
  accent = C.neon,
  flagColor = C.qwen,
  seed = 3,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const cx = width * 0.44;
  const cy = height / 2;
  const rx = width * 0.27;
  const ry = height * 0.34;
  const rot = (-14 * Math.PI) / 180;
  const toPx = (u: number, v: number) => {
    const x = u * rx;
    const y = v * ry;
    return { x: cx + x * Math.cos(rot) - y * Math.sin(rot), y: cy + x * Math.sin(rot) + y * Math.cos(rot) };
  };

  const fill = interpolate(frame, [fillAt, fillAt + fillOver], [0, 1], clamp);
  const dots = Array.from({ length: points }, (_, i) => {
    // Box–Muller, clipped inside the boundary: the training set is ordinary.
    const a = Math.max(1e-6, rnd(seed + i, 1));
    const b = rnd(seed + i, 2);
    const mag = Math.min(0.94, Math.sqrt(-2 * Math.log(a)) * 0.36);
    const u = Math.cos(2 * Math.PI * b) * mag;
    const v = Math.sin(2 * Math.PI * b) * mag;
    return { ...toPx(u, v), order: rnd(seed + i, 3), size: 2.2 + rnd(seed + i, 4) * 2.4 };
  });

  const bound = boundaryAt === undefined ? 0 : interpolate(frame, [boundaryAt, boundaryAt + 30], [0, 1], { ...clamp, easing: EASE });
  const perim = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  const labelP = cloudLabel ? interpolate(frame, [cloudLabelAt ?? boundaryAt ?? fillAt, (cloudLabelAt ?? boundaryAt ?? fillAt) + 14], [0, 1], { ...clamp, easing: EASE }) : 0;

  const placed = probes.map((p) => ({ ...p, ...toPx(p.x, p.y), out: p.flag ?? Math.hypot(p.x, p.y) > 1 }));
  const firstFlag = placed.find((p) => p.out);

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id="outlier-cloud-core">
            <stop offset="0%" stopColor={accent} stopOpacity={0.22} />
            <stop offset="100%" stopColor={accent} stopOpacity={0} />
          </radialGradient>
        </defs>
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx * 0.9}
          ry={ry * 0.9}
          transform={`rotate(-14 ${cx} ${cy})`}
          fill="url(#outlier-cloud-core)"
          opacity={fill}
        />
        {dots.map((d, i) =>
          d.order <= fill ? (
            <circle key={i} cx={d.x} cy={d.y} r={d.size} fill={accent} opacity={0.55} />
          ) : null,
        )}
        {bound > 0 ? (
          <ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            transform={`rotate(-14 ${cx} ${cy})`}
            fill="none"
            stroke={accent}
            strokeWidth={2.5}
            strokeDasharray={`${perim * bound} ${perim}`}
            style={{ filter: `drop-shadow(0 0 8px ${accent})` }}
          />
        ) : null}

        {placed.map((p, i) => {
          const land = interpolate(frame, [p.at, p.at + 18], [0, 1], { ...clamp, easing: EASE });
          if (land <= 0) return null;
          const x = interpolate(land, [0, 1], [width + 60, p.x]);
          const y = interpolate(land, [0, 1], [p.y - 80, p.y]);
          const settle = interpolate(frame, [p.at + 18, p.at + 30], [0, 1], clamp);
          const color = p.out ? flagColor : C.white;
          const pulse = p.out ? (((frame - p.at - 18) % 40) + 40) % 40 / 40 : 0;
          return (
            <g key={i}>
              {p.out && settle > 0 ? (
                <circle cx={x} cy={y} r={14 + pulse * 30} fill="none" stroke={flagColor} strokeWidth={2} opacity={(1 - pulse) * settle} />
              ) : null}
              <circle
                cx={x}
                cy={y}
                r={p.out ? 10 : 8}
                fill={color}
                opacity={p.out ? 1 : 1 - settle * 0.45}
                style={{ filter: `drop-shadow(0 0 10px ${color})` }}
              />
            </g>
          );
        })}
      </svg>

      {cloudLabel ? (
        <div
          style={{
            position: "absolute",
            left: cx,
            top: cy + ry + 36,
            translate: "-50% 0px",
            textAlign: "center",
            opacity: labelP,
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: accent, whiteSpace: "nowrap" }}>
            {cloudLabel}
          </div>
          {cloudSub ? <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, marginTop: 6, whiteSpace: "nowrap" }}>{cloudSub}</div> : null}
        </div>
      ) : null}

      {placed.map((p, i) => {
        if (!p.out) return null;
        const f = interpolate(frame, [p.at + 22, p.at + 36], [0, 1], { ...clamp, easing: EASE });
        if (f <= 0) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x + 22,
              top: p.y - 74,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 18px 8px 12px",
              borderRadius: 12,
              background: `${C.bgDeep}ee`,
              border: `2px solid ${flagColor}`,
              boxShadow: glow(flagColor, 0.8),
              opacity: f,
              translate: `0px ${(1 - f) * 12}px`,
            }}
          >
            <Icon name="flag" size={28} color={flagColor} strokeWidth={2} />
            <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white, whiteSpace: "nowrap" }}>{p.label ?? flagLabel}</span>
          </div>
        );
      })}

      {struck && firstFlag
        ? (() => {
            const s = interpolate(frame, [struck.at, struck.at + 12], [0, 1], { ...clamp, easing: EASE });
            const line = interpolate(frame, [struck.at + 14, struck.at + 26], [0, 100], { ...clamp, easing: EASE });
            return (
              <div
                style={{
                  position: "absolute",
                  left: firstFlag.x + 22,
                  top: firstFlag.y + 34,
                  padding: "6px 16px",
                  borderRadius: 999,
                  border: `1px solid ${C.danger}88`,
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: C.gray,
                  opacity: s,
                  whiteSpace: "nowrap",
                }}
              >
                <span style={{ position: "relative" }}>
                  {struck.label}
                  <span
                    style={{
                      position: "absolute",
                      left: 0,
                      top: "52%",
                      height: 3,
                      width: `${line}%`,
                      background: C.danger,
                      boxShadow: `0 0 8px ${C.danger}`,
                    }}
                  />
                </span>
              </div>
            );
          })()
        : null}
    </div>
  );
};
