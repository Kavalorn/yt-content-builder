import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type ReplicaHost = { label: string; sub?: string };

/**
 * A running process, a second machine, and the moment the process puts a
 * working copy of itself there — self-replication, migration, a model
 * exfiltrating its own weights.
 *
 * `MirrorFork` copies a *stream* to consumers that were already running;
 * `TeleportLink` is a quantum protocol with two channels; `Perimeter` is about
 * a boundary and what crosses it. None of them says the thing this does: the
 * payload *is* the thing that runs. So the process is drawn as its own weights
 * — a block of shards that flicker while it thinks — and the far machine holds
 * the same block empty. Shards fly across one by one and land in their own
 * slots, and the replica does not come alive until the last one is in
 * (`bootAt`): a copy is only a copy once it runs. `sourceDownAt` retires the
 * original, which is the shutdown the copy outlives.
 *
 * `copyColor` defaults to `accent`; give it a warning hue when the copy is the
 * unsanctioned part of the story. `sourceSlot` / `targetSlot` sit under each
 * machine's status line for whatever the scene needs there (a task bar, a
 * memo the process found).
 */
export const ReplicaHosts: React.FC<{
  source: ReplicaHost;
  target: ReplicaHost;
  processLabel?: string;
  replicaLabel?: string;
  /** Frame the first shard leaves. Omit to keep the far machine empty. */
  copyAt?: number;
  /** Frames from first departure to last arrival. */
  copyDuration?: number;
  /** Frame the replica starts running. Defaults to the last arrival. */
  bootAt?: number;
  /** Frame the original is shut down. */
  sourceDownAt?: number;
  sourceDownLabel?: string;
  /** Frame the far machine appears. Defaults to `delay`. */
  targetAt?: number;
  linkLabel?: string;
  cols?: number;
  rows?: number;
  cell?: number;
  gap?: number;
  sourceSlot?: React.ReactNode;
  targetSlot?: React.ReactNode;
  accent?: string;
  copyColor?: string;
  width?: number;
  height?: number;
  hostWidth?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  source,
  target,
  processLabel = "agent",
  replicaLabel = "replica",
  copyAt,
  copyDuration = 60,
  bootAt,
  sourceDownAt,
  sourceDownLabel = "shut down",
  targetAt,
  linkLabel = "copying weights",
  cols = 6,
  rows = 4,
  cell = 46,
  gap = 10,
  sourceSlot,
  targetSlot,
  accent = C.neon,
  copyColor,
  width = 1640,
  height = 600,
  hostWidth = 560,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const copyTint = copyColor ?? accent;
  const n = cols * rows;

  const gridW = cols * cell + (cols - 1) * gap;
  const gridH = rows * cell + (rows - 1) * gap;
  const gridTop = 122;
  const gridLeft = (hostWidth - gridW) / 2;
  const targetX = width - hostWidth;
  const linkY = gridTop + gridH / 2;

  const travel = Math.max(8, Math.min(26, Math.floor(copyDuration / 2)));
  const depart = (i: number) =>
    copyAt === undefined ? Infinity : copyAt + (n > 1 ? (i * (copyDuration - travel)) / (n - 1) : 0);
  const arrive = (i: number) => depart(i) + travel;
  const boot = bootAt ?? (copyAt === undefined ? Infinity : copyAt + copyDuration);
  const arrived = copyAt === undefined ? 0 : Array.from({ length: n }, (_, i) => i).filter((i) => frame >= arrive(i)).length;
  const copying = copyAt !== undefined && frame >= copyAt && frame < boot;
  const alive = frame >= boot;
  const down = sourceDownAt !== undefined && frame >= sourceDownAt;
  const downP = sourceDownAt === undefined ? 0 : interpolate(frame, [sourceDownAt, sourceDownAt + 20], [0, 1], clamp);

  const srcEnter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const tAt = targetAt ?? delay;
  const tgtEnter = interpolate(frame, [tAt, tAt + 16], [0, 1], { ...clamp, easing: EASE });
  const bootFlash = alive ? interpolate(frame, [boot, boot + 8, boot + 40], [0, 1.6, 0.8], clamp) : 0;

  const cellPos = (hostX: number, i: number) => ({
    x: hostX + gridLeft + (i % cols) * (cell + gap),
    y: gridTop + Math.floor(i / cols) * (cell + gap),
  });

  // Activity: each shard brightens on its own phase, so the block reads as a
  // process that is thinking rather than a static picture of one.
  const flicker = (i: number) => 0.5 + 0.5 * Math.max(0, Math.sin(frame * 0.17 + i * 2.39));

  const host = (
    side: "source" | "target",
    info: ReplicaHost,
    tint: string,
    lit: boolean,
    enter: number,
    slot: React.ReactNode,
  ) => {
    const x = side === "source" ? 0 : targetX;
    const status =
      side === "source"
        ? down
          ? sourceDownLabel
          : `${processLabel} · running`
        : alive
          ? `${replicaLabel} · running`
          : copying
            ? "receiving"
            : "idle";
    const statusTint = side === "source" ? (down ? C.gray : accent) : alive ? copyTint : copying ? C.white : C.gray;
    const flash = side === "target" ? bootFlash : 0;
    return (
      <div
        style={{
          position: "absolute",
          left: x,
          top: 0,
          width: hostWidth,
          height,
          opacity: enter * (side === "source" ? 1 - downP * 0.5 : 1),
          translate: `0px ${(1 - enter) * 22}px`,
          borderRadius: 26,
          background: "rgba(22, 26, 31, 0.92)",
          border: `2px solid ${lit ? tint : C.panel}${lit ? "aa" : "ff"}`,
          boxShadow: lit ? glow(tint, 0.6 + flash) : "0 20px 60px rgba(0,0,0,0.45)",
        }}
      >
        <div style={{ position: "absolute", top: 26, left: 30, right: 30, display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="server" size={34} color={lit ? tint : C.gray} />
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, lineHeight: 1.1 }}>{info.label}</div>
            {info.sub ? (
              <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>{info.sub}</div>
            ) : null}
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            top: gridTop + gridH + 30,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "9px 22px",
              borderRadius: 999,
              background: C.bgDeep,
              border: `1px solid ${statusTint}88`,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 1,
              color: statusTint,
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                background: statusTint,
                boxShadow: statusTint === C.gray ? "none" : `0 0 10px ${statusTint}`,
              }}
            />
            {status}
          </div>
        </div>
        {slot ? (
          <div
            style={{
              position: "absolute",
              top: gridTop + gridH + 96,
              left: 30,
              right: 30,
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              gap: 14,
            }}
          >
            {slot}
          </div>
        ) : null}
      </div>
    );
  };

  const linkX1 = hostWidth + 12;
  const linkX2 = targetX - 12;

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {host("source", source, accent, !down, srcEnter, sourceSlot)}
      {host("target", target, copyTint, alive, tgtEnter, targetSlot)}

      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: tgtEnter }}>
        <line x1={linkX1} y1={linkY} x2={linkX2} y2={linkY} stroke={C.panel} strokeWidth={4} strokeDasharray="10 10" />
        {copyAt !== undefined && frame >= copyAt ? (
          <line
            x1={linkX1}
            y1={linkY}
            x2={linkX2}
            y2={linkY}
            stroke={copyTint}
            strokeWidth={4}
            strokeDasharray="10 10"
            strokeDashoffset={-frame * 2.4}
            strokeOpacity={copying ? 0.9 : 0.35}
            style={{ filter: `drop-shadow(0 0 6px ${copyTint})` }}
          />
        ) : null}
      </svg>

      {copyAt !== undefined ? (
        <div
          style={{
            position: "absolute",
            left: (linkX1 + linkX2) / 2,
            top: linkY - 78,
            translate: "-50% 0px",
            opacity: interpolate(frame, [copyAt, copyAt + 10], [0, 1], clamp),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
            fontFamily: F.mono,
            whiteSpace: "nowrap",
          }}
        >
          <div style={{ fontSize: 19, letterSpacing: 3, textTransform: "uppercase", color: C.gray }}>{linkLabel}</div>
          <div style={{ fontSize: 30, color: copyTint }}>
            {arrived}/{n}
          </div>
        </div>
      ) : null}

      {/* Source shards. */}
      {Array.from({ length: n }, (_, i) => {
        const p = cellPos(0, i);
        const f = flicker(i);
        const tint = down ? C.gray : accent;
        return (
          <div
            key={`s${i}`}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              width: cell,
              height: cell,
              borderRadius: 8,
              opacity: srcEnter * (1 - downP * 0.6),
              background: `${tint}${down ? "22" : f > 0.8 ? "88" : "44"}`,
              border: `1px solid ${tint}${down ? "44" : "aa"}`,
              boxShadow: down ? "none" : `0 0 ${8 + f * 12}px ${tint}${f > 0.8 ? "66" : "22"}`,
            }}
          />
        );
      })}

      {/* Target slots: empty until their shard lands. */}
      {Array.from({ length: n }, (_, i) => {
        const p = cellPos(targetX, i);
        const landed = frame >= arrive(i);
        const f = alive ? flicker(i + 7) : 0.3;
        return (
          <div
            key={`t${i}`}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              width: cell,
              height: cell,
              borderRadius: 8,
              opacity: tgtEnter,
              background: landed ? `${copyTint}${alive && f > 0.8 ? "88" : "44"}` : "transparent",
              border: landed ? `1px solid ${copyTint}aa` : `1px dashed ${C.gray}44`,
              boxShadow: landed ? `0 0 ${8 + f * 12}px ${copyTint}${alive && f > 0.8 ? "66" : "22"}` : "none",
            }}
          />
        );
      })}

      {/* Shards in flight. */}
      {Array.from({ length: n }, (_, i) => {
        const d = depart(i);
        if (frame < d || frame >= arrive(i)) return null;
        const t = interpolate(frame, [d, d + travel], [0, 1], { ...clamp, easing: EASE_IO });
        const a = cellPos(0, i);
        const b = cellPos(targetX, i);
        return (
          <div
            key={`f${i}`}
            style={{
              position: "absolute",
              left: a.x + (b.x - a.x) * t,
              top: a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * 70,
              width: cell,
              height: cell,
              borderRadius: 8,
              background: `${copyTint}bb`,
              border: `1px solid ${copyTint}`,
              boxShadow: glow(copyTint, 0.9),
            }}
          />
        );
      })}
    </div>
  );
};
