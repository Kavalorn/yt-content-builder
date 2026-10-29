import React from "react";
import { useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, F, glow } from "../../shared/theme";
import { ramp } from "./kit";

const hash = (i: number) => {
  const s = Math.sin(i * 78.233 + 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

type Rates = { every: number; rollback: number };

/**
 * Where the time goes when an agent writes the code: changes arrive far faster
 * than one reviewer clears them, so they queue in front of review. Each change
 * that clears review either merges or bounces back as a rollback. From
 * `switchAt` the review step runs on `after` rates — shorter review, rarer
 * rollbacks — and the queue grows more slowly, but it still grows: review is
 * still the bottleneck.
 */
export const ReviewQueue: React.FC<{
  startAt: number;
  arriveEvery: number;
  before: Rates;
  after: Rates;
  switchAt: number;
  width?: number;
  height?: number;
  reviewLabel?: string;
  gateMark?: React.ReactNode;
}> = ({ startAt, arriveEvery, before, after, switchAt, width = 1600, height = 420, reviewLabel = "human review", gateMark }) => {
  const frame = useCurrentFrame();
  const t = frame - startAt;
  const gateX = width * 0.6;
  const laneY = height / 2;
  const cardW = 56;
  const cardH = 76;

  if (t < 0) return <div style={{ width, height }} />;

  const arrived = Math.floor(t / arriveEvery) + 1;

  // Completion times, piecewise: one review every `before.every` frames, then
  // `after.every` once the switch lands.
  const done: { j: number; at: number; back: boolean }[] = [];
  let clock = startAt + before.every;
  for (let j = 0; clock <= frame && j < arrived; j++) {
    const r = clock >= switchAt ? after : before;
    done.push({ j, at: clock, back: hash(j) < r.rollback });
    clock += clock >= switchAt ? after.every : before.every;
  }
  const processed = done.length;
  const queue = arrived - processed;
  const merged = done.filter((d) => !d.back).length;
  const rolled = processed - merged;

  const card = (key: string, x: number, y: number, color: string, op = 1) => (
    <div
      key={key}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: cardW,
        height: cardH,
        borderRadius: 8,
        border: `1.5px solid ${color}`,
        background: "rgba(26,30,35,0.95)",
        boxShadow: glow(color, 0.4),
        opacity: op,
        padding: 8,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      {[0.8, 0.55, 0.7, 0.4].map((w, k) => (
        <div key={k} style={{ width: `${w * 100}%`, height: 5, borderRadius: 3, background: `${color}88` }} />
      ))}
    </div>
  );

  const nodes: React.ReactNode[] = [];
  // Waiting changes, newest furthest from the gate; the last one slides in.
  const visible = Math.min(queue, 16);
  for (let k = 0; k < visible; k++) {
    const idx = processed + k;
    const slot = gateX - 30 - cardW - k * 40;
    const born = startAt + idx * arriveEvery;
    const slide = ramp(frame, born, 10);
    const x = 170 + (slot - 170) * slide;
    nodes.push(card(`q${idx}`, x, laneY - cardH / 2, C.gray));
  }
  // The latest reviewed changes leaving the gate.
  for (const d of done.slice(-3)) {
    const p = (frame - d.at) / 22;
    if (p > 1) continue;
    const x = d.back ? gateX - p * (gateX - 240) : gateX + 20 + p * (width - gateX - 140);
    const y = d.back ? laneY + 90 + Math.sin(p * Math.PI) * 40 : laneY - cardH / 2;
    nodes.push(card(`d${d.j}`, x, y, d.back ? C.danger : C.neon, 1 - Math.max(0, p - 0.7) / 0.3));
  }

  const counter = (label: string, value: number | string, color: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontFamily: F.display, fontSize: 52, color }}>{value}</div>
      <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>{label}</div>
    </div>
  );

  return (
    <div style={{ position: "relative", width, height }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: laneY - 70,
          width: 150,
          height: 140,
          borderRadius: 16,
          border: `1.5px solid ${C.neon}88`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          background: "rgba(26,30,35,0.9)",
        }}
      >
        <Icon name="sparkle" size={44} color={C.neon} />
        <div style={{ fontFamily: F.bold, fontSize: 24, color: C.white }}>agent</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: gateX - 6,
          top: laneY - 110,
          width: 12,
          height: 220,
          borderRadius: 6,
          background: C.white,
          boxShadow: glow(C.white, 0.6),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: gateX,
          top: laneY - 190,
          translate: "-50% 0px",
          display: "flex",
          alignItems: "center",
          gap: 12,
          whiteSpace: "nowrap",
        }}
      >
        <Icon name="eye" size={38} color={C.white} />
        <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{reviewLabel}</span>
        {gateMark}
      </div>
      {nodes}
      <div
        style={{
          position: "absolute",
          right: 0,
          top: laneY - 70,
          display: "flex",
          gap: 40,
        }}
      >
        {counter("merged", merged, C.neon)}
      </div>
      <div style={{ position: "absolute", left: 170, bottom: 0, display: "flex", gap: 60 }}>
        {counter("waiting", queue, C.white)}
        {counter("rolled back", rolled, C.danger)}
      </div>
    </div>
  );
};
