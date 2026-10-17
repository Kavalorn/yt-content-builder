import React from "react";
import { useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, F, glow } from "../../shared/theme";
import { GIT, GIT_LIGHT, ramp } from "./kit";

type Box = { x: number; y: number; w: number; h: number; label: string; sub?: string; icon?: IconName };

const JOBS: Box[] = [
  { x: 0, y: 30, w: 310, h: 84, label: "CI jobs", icon: "bolt" },
  { x: 0, y: 134, w: 310, h: 84, label: "Dev environments", icon: "terminal" },
  { x: 0, y: 238, w: 310, h: 84, label: "Agent sandboxes", icon: "box" },
  { x: 0, y: 342, w: 310, h: 84, label: "Research jobs", icon: "flask" },
];

const PACK: Box = { x: 410, y: 60, w: 290, h: 110, label: "Packfile cache", sub: "per cluster" };
const REPLICAS: Box = { x: 790, y: 60, w: 290, h: 110, label: "Mirror replicas" };
const PRIMARIES: Box = { x: 1170, y: 60, w: 290, h: 110, label: "Mirror primaries" };
const UPSTREAM: Box = { x: 1550, y: 60, w: 190, h: 110, label: "Upstream" };
const BLOB: Box = { x: 790, y: 420, w: 290, h: 110, label: "Blob storage", sub: "seed snapshot" };
const SEED: Box = { x: 410, y: 420, w: 290, h: 110, label: "Node seed", sub: "per machine" };

export const PIPE_W = 1740;
export const PIPE_H = 560;

/**
 * The git-era checkout path at Anthropic as the source draws it: jobs fetch
 * through a per-cluster packfile cache from mirror replicas, which pull from
 * mirror primaries and upstream; a second path seeds machines from repo
 * snapshots parked in blob storage. `seedAt` lights that second path,
 * `mirrorsAt` multiplies the mirrors into "several hundred" — no exact count,
 * because the source gives none.
 */
export const GitPipeline: React.FC<{
  at: number;
  hatchAt?: [number, number];
  seedAt?: number;
  mirrorsAt?: number;
}> = ({ at, hatchAt, seedAt, mirrorsAt }) => {
  const frame = useCurrentFrame();
  const seed = seedAt === undefined ? 0 : ramp(frame, seedAt, 14);
  const mirrors = mirrorsAt === undefined ? 0 : ramp(frame, mirrorsAt, 40);
  const flow = -frame * 2.2;

  const box = (b: Box, k: number, lit = 0) => {
    const o = ramp(frame, at + k * 4, 12);
    return (
      <div
        key={b.label}
        style={{
          position: "absolute",
          left: b.x,
          top: b.y,
          width: b.w,
          height: b.h,
          boxSizing: "border-box",
          borderRadius: 14,
          background: lit > 0 ? "rgba(255,255,255,0.08)" : C.panelSoft,
          border: `2px solid ${lit > 0 ? C.white : GIT_LIGHT}`,
          boxShadow: lit > 0 ? glow(C.white, 0.35 * lit) : "none",
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "0 20px",
          opacity: o,
          translate: `0px ${(1 - o) * 14}px`,
        }}
      >
        {b.icon ? <Icon name={b.icon} size={36} color={GIT_LIGHT} /> : null}
        <div>
          <div style={{ fontFamily: F.bold, fontSize: 25, color: C.white, whiteSpace: "nowrap" }}>{b.label}</div>
          {b.sub ? (
            <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, marginTop: 4 }}>{b.sub}</div>
          ) : null}
        </div>
      </div>
    );
  };

  const wire = (d: string, k: number, lit = 0) => (
    <path
      key={d}
      d={d}
      fill="none"
      stroke={lit > 0 ? C.white : GIT_LIGHT}
      strokeOpacity={ramp(frame, at + k * 4, 12) * (0.5 + lit * 0.5)}
      strokeWidth={3}
      strokeDasharray="10 8"
      strokeDashoffset={flow}
    />
  );

  const mid = (b: Box) => b.y + b.h / 2;

  return (
    <div style={{ position: "relative", width: PIPE_W, height: PIPE_H }}>
      {/* several hundred mirrors: a fleet behind the two mirror tiers */}
      <div
        style={{
          position: "absolute",
          left: 1110,
          top: 210,
          display: "grid",
          gridTemplateColumns: "repeat(30, 12px)",
          gap: 5,
          opacity: mirrors > 0 ? 1 : 0,
        }}
      >
        {Array.from({ length: 300 }, (_, i) => (
          <div
            key={i}
            style={{
              width: 12,
              height: 12,
              borderRadius: 2,
              background: GIT,
              border: `1px solid ${GIT_LIGHT}`,
              opacity: Math.max(0, Math.min(1, mirrors * 300 - i)),
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: 1110,
          top: 400,
          fontFamily: F.bold,
          fontSize: 34,
          color: C.white,
          opacity: ramp(frame, (mirrorsAt ?? 0) + 30, 12) * (mirrorsAt === undefined ? 0 : 1),
        }}
      >
        several hundred mirrors
      </div>

      {[REPLICAS, PRIMARIES].map((b) =>
        Array.from({ length: 5 }, (_, k) => (
          <div
            key={`${b.label}-${k}`}
            style={{
              position: "absolute",
              left: b.x + (k + 1) * 9,
              top: b.y - (k + 1) * 9,
              width: b.w,
              height: b.h,
              borderRadius: 14,
              border: `1.5px solid ${GIT_LIGHT}`,
              opacity: mirrors * (0.5 - k * 0.08),
            }}
          />
        )),
      )}

      <svg width={PIPE_W} height={PIPE_H} style={{ position: "absolute", inset: 0 }}>
        {wire(`M310,${mid(JOBS[1]) + 52} H360 V${mid(PACK)} H${PACK.x}`, 1)}
        {wire(`M${PACK.x + PACK.w},${mid(PACK)} H${REPLICAS.x}`, 2)}
        {wire(`M${REPLICAS.x + REPLICAS.w},${mid(PACK)} H${PRIMARIES.x}`, 3)}
        {wire(`M${PRIMARIES.x + PRIMARIES.w},${mid(PACK)} H${UPSTREAM.x}`, 4)}
        {wire(`M${REPLICAS.x + REPLICAS.w / 2},${REPLICAS.y + REPLICAS.h} V${BLOB.y}`, 5, seed)}
        {wire(`M${BLOB.x},${mid(BLOB)} H${SEED.x + SEED.w}`, 6, seed)}
        {wire(`M${SEED.x},${mid(SEED)} H360 V${mid(JOBS[3])} H310`, 7, seed)}
      </svg>

      {JOBS.map((b, i) => box(b, i * 0.5))}
      {box(PACK, 2)}
      {box(REPLICAS, 3)}
      {box(PRIMARIES, 4)}
      {box(UPSTREAM, 5)}
      {box(BLOB, 6, seed)}
      {box(SEED, 7, seed)}

      {hatchAt
        ? ["shallow clones", "sparse checkouts"].map((t, i) => {
            const o = ramp(frame, hatchAt[i], 10);
            return (
              <div
                key={t}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 450 + i * 56,
                  padding: "8px 20px",
                  borderRadius: 999,
                  border: `2px solid ${C.white}`,
                  background: "rgba(255,255,255,0.07)",
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.white,
                  opacity: o,
                  translate: `${(1 - o) * -16}px 0px`,
                }}
              >
                {t}
              </div>
            );
          })
        : null}
    </div>
  );
};
