import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Caps, ramp } from "./ui";

// ── DecisionSet ──────────────────────────────────────────────────
// JevBench's 534 decisions as the cells they are, one block per tier, each
// tier brighter than the last. Blocks are 8 cells tall so the counts stay
// true to the cell.

export type Tier = { label: string; count: number; color: string; at: number; strong?: boolean };

export const DecisionSet: React.FC<{ tiers: Tier[]; cell?: number; gap?: number; rows?: number }> = ({
  tiers,
  cell = 14,
  gap = 4,
  rows = 8,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 44, alignItems: "flex-start" }}>
      {tiers.map((t) => {
        const cols = Math.ceil(t.count / rows);
        const e = ramp(frame, t.at, 12);
        return (
          <div key={t.label} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div
              style={{
                display: "grid",
                gridTemplateRows: `repeat(${rows}, ${cell}px)`,
                gridAutoFlow: "column",
                gridAutoColumns: `${cell}px`,
                gap,
              }}
            >
              {Array.from({ length: t.count }).map((_, i) => {
                const col = Math.floor(i / rows);
                const ce = ramp(frame, t.at + (col / Math.max(1, cols)) * 14, 6);
                return (
                  <div
                    key={i}
                    style={{
                      width: cell,
                      height: cell,
                      borderRadius: 3,
                      background: t.color,
                      opacity: ce,
                      boxShadow: t.strong ? `0 0 6px ${t.color}88` : "none",
                    }}
                  />
                );
              })}
            </div>
            <div style={{ opacity: e, translate: `0px ${(1 - e) * 10}px` }}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 46,
                  lineHeight: 1,
                  color: t.strong ? C.white : C.gray,
                  textShadow: t.strong ? textGlow(C.white, 0.6) : "none",
                }}
              >
                {t.count}
              </div>
              <Caps size={19} style={{ marginTop: 8 }}>
                {t.label}
              </Caps>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── RankRail ─────────────────────────────────────────────────────
// Every system on the leaderboard as one tick, and pins on the two we care
// about. Where a pin lands along 52 ticks says "first" and "thirty-third"
// without a table.

export type RankPin = { index: number; label: string; accent: string; at: number };

export const RankRail: React.FC<{
  count: number;
  pins?: RankPin[];
  delay?: number;
  width?: number;
  lit?: number;
}> = ({ count, pins = [], delay = 0, width = 1500, lit = 1 }) => {
  const frame = useCurrentFrame();
  const pitch = width / count;
  const tickW = Math.min(12, pitch * 0.5);
  return (
    <div style={{ position: "relative", width, height: 150 }}>
      {Array.from({ length: count }).map((_, i) => {
        const e = ramp(frame, delay + i * 0.5, 8);
        const pinned = pins.find((p) => p.index === i);
        const on = pinned ? ramp(frame, pinned.at, 12) : 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: i * pitch + (pitch - tickW) / 2,
              top: 70,
              width: tickW,
              height: 56,
              borderRadius: tickW / 2,
              background: on > 0 && pinned ? pinned.accent : "rgba(160,170,178,0.35)",
              boxShadow: on > 0 && pinned ? glow(pinned.accent, on) : "none",
              opacity: e * (on > 0 ? 1 : lit),
              translate: `0px ${(1 - e) * 10}px`,
            }}
          />
        );
      })}
      {pins.map((p) => {
        const on = ramp(frame, p.at, 14);
        return (
          <div
            key={p.label}
            style={{
              position: "absolute",
              left: p.index * pitch + pitch / 2,
              top: 0,
              translate: `-50% ${(1 - on) * 12}px`,
              opacity: on,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 34,
                lineHeight: 1,
                color: p.accent,
                textShadow: textGlow(p.accent, 0.7),
                whiteSpace: "nowrap",
              }}
            >
              {p.label}
            </div>
            <div style={{ width: 2, height: 16, background: p.accent }} />
          </div>
        );
      })}
      <Caps
        size={18}
        style={{ position: "absolute", left: 0, top: 136, opacity: ramp(frame, delay + 10) }}
      >
        #1
      </Caps>
      <Caps
        size={18}
        style={{ position: "absolute", right: 0, top: 136, opacity: ramp(frame, delay + 10) }}
      >
        #{count}
      </Caps>
    </div>
  );
};

// ── MetricTable ──────────────────────────────────────────────────
// Head-to-head figures with the two marks standing over their own columns
// (channel rule for compared brands). Each figure lands on the phrase that
// says it and grows a bar on a 0–100 scale; the leading figure keeps its glow.

export type MetricRow = {
  label: string;
  sub?: string;
  a: string;
  b: string;
  av: number;
  bv: number;
  aAt: number;
  bAt: number;
};

export const MetricTable: React.FC<{
  headA: React.ReactNode;
  headB: React.ReactNode;
  accentA: string;
  accentB: string;
  rows: MetricRow[];
  width?: number;
  labelWidth?: number;
  rowHeight?: number;
  delay?: number;
}> = ({ headA, headB, accentA, accentB, rows, width = 1500, labelWidth = 420, rowHeight = 120, delay = 0 }) => {
  const frame = useCurrentFrame();
  const colW = (width - labelWidth) / 2;

  const cell = (text: string, v: number, other: number, accent: string, at: number) => {
    const e = ramp(frame, at, 14);
    const bar = ramp(frame, at, 24);
    const lead = v >= other;
    return (
      <div
        style={{
          width: colW,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          opacity: e,
        }}
      >
        <div
          style={{
            fontFamily: F.display,
            fontSize: 58,
            lineHeight: 1,
            color: lead ? accent : C.white,
            textShadow: lead ? textGlow(accent, 0.8) : "none",
            translate: `0px ${(1 - e) * 10}px`,
          }}
        >
          {text}
        </div>
        <div style={{ width: colW - 120, height: 8, borderRadius: 4, background: "rgba(160,170,178,0.15)" }}>
          <div
            style={{
              width: `${v}%`,
              height: 8,
              borderRadius: 4,
              background: accent,
              opacity: lead ? 1 : 0.6,
              boxShadow: lead ? glow(accent, 0.6) : "none",
              transformOrigin: "left center",
              scale: `${bar} 1`,
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div style={{ width, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "flex-end", height: 130, opacity: ramp(frame, delay) }}>
        <div style={{ width: labelWidth }} />
        <div style={{ width: colW, display: "flex", justifyContent: "center" }}>{headA}</div>
        <div style={{ width: colW, display: "flex", justifyContent: "center" }}>{headB}</div>
      </div>
      {rows.map((row) => {
        const e = ramp(frame, Math.min(row.aAt, row.bAt) - 8, 12);
        return (
          <div
            key={row.label}
            style={{
              display: "flex",
              alignItems: "center",
              height: rowHeight,
              borderTop: "1px solid rgba(160,170,178,0.18)",
              opacity: e,
            }}
          >
            <div style={{ width: labelWidth, display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{row.label}</div>
              {row.sub ? <Caps size={18}>{row.sub}</Caps> : null}
            </div>
            {cell(row.a, row.av, row.bv, accentA, row.aAt)}
            {cell(row.b, row.bv, row.av, accentB, row.bAt)}
          </div>
        );
      })}
    </div>
  );
};
