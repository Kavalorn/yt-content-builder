import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const W = 700;
const ROW = 56;
const PILL_W = 380;

/**
 * One model served by several hosts, with requests failing over between
 * them: from `at` a request goes to the first host, which drops it; the same
 * request lands on the second host. After that, traffic keeps flowing to
 * the hosts that are up while the first one comes back.
 */
export const Failover: React.FC<{
  hosts: React.ReactNode[];
  at: number;
  accent?: string;
}> = ({ hosts, at, accent = C.neon }) => {
  const frame = useCurrentFrame();
  const H = hosts.length * ROW + (hosts.length - 1) * 14;
  const rx = 40;
  const ry = H / 2;
  const px = W - PILL_W;
  const yOf = (i: number) => i * (ROW + 14) + ROW / 2;

  const failAt = at + 16;
  const recoverAt = at + 90;
  const down = frame >= failAt && frame < recoverAt;
  const downP = interpolate(frame, [failAt, failAt + 4, recoverAt - 6, recoverAt], [0, 1, 1, 0], clamp);

  // The packets: the first goes to host 0 and dies, the retry goes to host 1,
  // then steady traffic round-robins over whichever hosts are up.
  type Packet = { start: number; host: number; dies?: boolean };
  const packets: Packet[] = [
    { start: at, host: 0, dies: true },
    { start: failAt + 2, host: 1 },
  ];
  for (let k = 0; k < 14; k++) {
    const start = failAt + 22 + k * 12;
    const up = start >= recoverAt ? [0, 1, 2] : [1, 2];
    packets.push({ start, host: up[k % up.length] % hosts.length });
  }
  const travel = 14;

  const okAt = failAt + 2 + travel;
  const okP = interpolate(frame, [okAt, okAt + 6, okAt + 30, okAt + 40], [0, 1, 1, 0], clamp);

  return (
    <div style={{ position: "relative", width: W, height: H }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {hosts.map((_, i) => (
          <path
            key={i}
            d={`M ${rx} ${ry} C ${rx + 120} ${ry}, ${px - 120} ${yOf(i)}, ${px} ${yOf(i)}`}
            fill="none"
            stroke={i === 0 && down ? C.danger : C.teal}
            strokeOpacity={0.6}
            strokeWidth={3}
            strokeDasharray={i === 0 && down ? "6 8" : undefined}
          />
        ))}
        {packets.map((p, j) => {
          const t = interpolate(frame, [p.start, p.start + travel], [0, 1], clamp);
          if (frame < p.start || t >= 1) return null;
          const u = 1 - t;
          const x = u * u * u * rx + 3 * u * u * t * (rx + 120) + 3 * u * t * t * (px - 120) + t * t * t * px;
          const y = u * u * u * ry + 3 * u * u * t * ry + 3 * u * t * t * yOf(p.host) + t * t * t * yOf(p.host);
          const color = p.dies ? C.danger : accent;
          return <circle key={j} cx={x} cy={y} r={8} fill={color} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />;
        })}
      </svg>

      {/* the router */}
      <div
        style={{
          position: "absolute",
          left: rx - 34,
          top: ry - 34,
          width: 68,
          height: 68,
          borderRadius: 34,
          background: C.bgDeep,
          border: `2px solid ${accent}`,
          boxShadow: glow(accent, 0.5),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="branch" size={34} color={accent} />
      </div>

      {hosts.map((h, i) => {
        const p = interpolate(frame, [at - 20 + i * 5, at - 8 + i * 5], [0, 1], { ...clamp, easing: EASE });
        const isDown = i === 0 ? downP : 0;
        const isOk = i === 1 ? okP : 0;
        const edge = isDown > 0.5 ? C.danger : isOk > 0.5 ? accent : `${C.gray}44`;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: px,
              top: i * (ROW + 14),
              width: PILL_W,
              height: ROW,
              boxSizing: "border-box",
              borderRadius: 16,
              background: C.panelSoft,
              border: `2px solid ${edge}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 20px",
              opacity: p,
            }}
          >
            {h}
            <div style={{ width: 36, display: "flex", justifyContent: "center" }}>
              {isDown > 0.5 ? (
                <Icon name="cross" size={30} color={C.danger} strokeWidth={2.4} />
              ) : isOk > 0.5 ? (
                <Icon name="check" size={30} color={accent} strokeWidth={2.4} />
              ) : (
                <div style={{ width: 12, height: 12, borderRadius: 6, background: C.teal }} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
