import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type ThresholdZone = {
  /** Caption across the top of the zone. */
  label: string;
  sub?: string;
  accent?: string;
  /** Cards stacked inside the zone — the routes or terms that side gets. */
  routes?: { label: string; icon?: IconName; at?: number }[];
};

export type ThresholdItem = {
  label: string;
  icon?: IconName;
  /** Position on the axis, in axis units. */
  value: number;
  /** 0 = just above the axis, 1 = one row higher. Keeps neighbours apart. */
  lane?: number;
  at?: number;
};

/**
 * One quantity axis, one hard line on it, and what each side of the line
 * gets — the shape of every threshold license (revenue caps, user caps), tax
 * band or quota tier.
 *
 * `ConfidenceRouter` is the nearest neighbour, but its axis is a 0–100 %
 * score and its zones are actions a model takes; `BranchFork` has two
 * outcomes and no axis at all. A threshold claim is about *where* the line
 * sits on a scale the viewer already has a place on, so the axis is real
 * (log by default — revenue spans orders of magnitude), the line is the
 * brightest object in the frame, and the people it sorts stand on the axis
 * at their own position. `probe` walks a "you?" marker back and forth across
 * the line, for the beat where the viewer is told to find their side.
 */
export const ThresholdLine: React.FC<{
  min: number;
  max: number;
  ticks?: number[];
  format?: (v: number) => string;
  log?: boolean;
  threshold: number;
  thresholdLabel: string;
  axisLabel?: string;
  below: ThresholdZone;
  above: ThresholdZone;
  items?: ThresholdItem[];
  probe?: { label: string; path: number[]; at: number; every?: number };
  lineAt?: number;
  zonesAt?: number;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  min,
  max,
  ticks = [],
  format = (v) => String(v),
  log = true,
  threshold,
  thresholdLabel,
  axisLabel,
  below,
  above,
  items = [],
  probe,
  lineAt,
  zonesAt,
  width = 1600,
  height = 620,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const t = (v: number) =>
    log ? (Math.log10(v) - Math.log10(min)) / (Math.log10(max) - Math.log10(min)) : (v - min) / (max - min);
  const x = (v: number) => t(v) * width;
  const axisY = height - 90;
  const tx = x(threshold);

  const enter = interpolate(frame, [delay, delay + 18], [0, 1], { ...clamp, easing: EASE });
  const lineK = interpolate(frame, [lineAt ?? delay + 10, (lineAt ?? delay + 10) + 18], [0, 1], {
    ...clamp,
    easing: EASE,
  });
  const zoneK = interpolate(frame, [zonesAt ?? delay + 24, (zonesAt ?? delay + 24) + 16], [0, 1], {
    ...clamp,
    easing: EASE,
  });

  const zone = (z: ThresholdZone, left: number, w: number, accentDefault: string) => {
    const a = z.accent ?? accentDefault;
    return (
      <div
        style={{
          position: "absolute",
          left,
          top: 0,
          width: w,
          height: axisY,
          background: `linear-gradient(180deg, ${a}16, ${a}04)`,
          opacity: zoneK,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: 26,
          gap: 8,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 38, color: a, letterSpacing: 1, textAlign: "center" }}>
          {z.label}
        </div>
        {z.sub ? <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>{z.sub}</div> : null}
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
          {(z.routes ?? []).map((rt) => {
            const k = interpolate(frame, [rt.at ?? 0, (rt.at ?? 0) + 12], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={rt.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "12px 24px",
                  borderRadius: 14,
                  border: `1px solid ${a}`,
                  background: `${C.panel}dd`,
                  opacity: k,
                  translate: `0px ${(1 - k) * 12}px`,
                }}
              >
                {rt.icon ? <Icon name={rt.icon} size={30} color={a} /> : null}
                <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white, whiteSpace: "nowrap" }}>
                  {rt.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Probe: hops along `path`, one hop every `every` frames.
  let probeX = 0;
  let probeK = 0;
  if (probe) {
    const every = probe.every ?? 26;
    const s = Math.max(0, (frame - probe.at) / every);
    const i = Math.min(probe.path.length - 1, Math.floor(s));
    const j = Math.min(probe.path.length - 1, i + 1);
    const f = EASE_IO(Math.min(1, s - i));
    probeX = x(probe.path[i]) + (x(probe.path[j]) - x(probe.path[i])) * f;
    probeK = interpolate(frame, [probe.at - 10, probe.at], [0, 1], clamp);
  }

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      {zone(below, 0, tx, C.neon)}
      {zone(above, tx, width - tx, C.qwen)}

      {/* axis */}
      <div style={{ position: "absolute", left: 0, top: axisY, width, height: 3, background: C.teal }} />
      {ticks.map((v) => (
        <div key={v} style={{ position: "absolute", left: x(v) - 60, top: axisY + 12, width: 120, textAlign: "center" }}>
          <div style={{ width: 2, height: 12, background: C.teal, margin: "-12px auto 6px" }} />
          <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>{format(v)}</span>
        </div>
      ))}
      {axisLabel ? (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: axisY + 56,
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 3,
            color: C.teal,
            textTransform: "uppercase",
          }}
        >
          {axisLabel}
        </div>
      ) : null}

      {/* people standing on the axis */}
      {items.map((it) => {
        const k = interpolate(frame, [it.at ?? 0, (it.at ?? 0) + 12], [0, 1], { ...clamp, easing: EASE });
        const lift = (it.lane ?? 0) * 96;
        const side = it.value < threshold ? (below.accent ?? C.neon) : (above.accent ?? C.qwen);
        return (
          <div
            key={it.label}
            style={{
              position: "absolute",
              left: x(it.value),
              top: axisY - 84 - lift,
              translate: `-50% ${(1 - k) * 16}px`,
              opacity: k,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 20px",
                borderRadius: 999,
                background: `${C.bgDeep}ee`,
                border: `1px solid ${side}`,
                whiteSpace: "nowrap",
              }}
            >
              {it.icon ? <Icon name={it.icon} size={30} color={side} /> : null}
              <span style={{ fontFamily: F.bold, fontSize: 26, color: C.white }}>{it.label}</span>
            </div>
            <div style={{ width: 2, height: 22 + lift, background: `${side}88` }} />
          </div>
        );
      })}

      {/* the line */}
      <div
        style={{
          position: "absolute",
          left: tx - 3,
          top: axisY - (axisY + 20) * lineK,
          width: 6,
          height: (axisY + 20) * lineK,
          background: C.white,
          boxShadow: glow(C.white, 0.8),
          borderRadius: 3,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: tx,
          top: axisY + 50,
          translate: "-50% 0px",
          padding: "8px 22px",
          borderRadius: 999,
          background: C.white,
          fontFamily: F.bold,
          fontSize: 32,
          color: C.bg,
          opacity: lineK,
          whiteSpace: "nowrap",
        }}
      >
        {thresholdLabel}
      </div>

      {probe ? (
        <div
          style={{
            position: "absolute",
            left: probeX,
            top: axisY - 40,
            translate: "-50% 0px",
            opacity: probeK,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              padding: "6px 16px",
              borderRadius: 10,
              background: C.neon,
              fontFamily: F.bold,
              fontSize: 24,
              color: C.bg,
              boxShadow: glow(C.neon, 1),
            }}
          >
            {probe.label}
          </div>
          <div style={{ width: 0, height: 0, borderLeft: "10px solid transparent", borderRight: "10px solid transparent", borderTop: `12px solid ${C.neon}` }} />
        </div>
      ) : null}
    </div>
  );
};
