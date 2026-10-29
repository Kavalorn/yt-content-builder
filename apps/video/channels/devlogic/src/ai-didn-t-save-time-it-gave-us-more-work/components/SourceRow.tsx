import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F, glow } from "../../shared/theme";
import { BrandMark, type MarkName, ramp, Tag } from "./kit";

type Source = {
  marks: MarkName[];
  name: string;
  method: string;
  value: string;
  sub: string;
};

/** The six sources, in the order act 1 introduces them. */
export const SOURCES: Source[] = [
  { marks: ["haas"], name: "UC Berkeley Haas", method: "field study", value: "8 months", sub: "inside 1 company" },
  { marks: ["bcg"], name: "BCG", method: "survey", value: "1,488", sub: "workers" },
  { marks: ["harvard", "jellyfish"], name: "Harvard × Jellyfish", method: "dataset", value: "300M", sub: "work events" },
  { marks: ["multitudes"], name: "Multitudes", method: "analytics", value: "500+", sub: "engineers" },
  { marks: ["metr"], name: "METR", method: "randomized trial", value: "RCT", sub: "controlled experiment" },
  { marks: ["github"], name: "Orestis Ioannou", method: "own GitHub", value: "n = 1", sub: "since 2019" },
];

const CARD_W = 272;
const GAP = 22;
const LEFT = (1920 - (CARD_W * 6 + GAP * 5)) / 2;

/**
 * Six unlike sources in one row, and the wires that bring them to one
 * verdict. Each card fills in on its own frame (`ats`); before that its slot
 * is a dashed, numbered placeholder from `slotsAt`, so the viewer sees "six"
 * before the narration has named them. `compact` keeps only the marks and
 * names — the reprise in the last act.
 */
export const SourceRow: React.FC<{
  ats: number[];
  slotsAt?: number;
  convergeAt?: number;
  verdict?: React.ReactNode;
  compact?: boolean;
  top?: number;
}> = ({ ats, slotsAt = 0, convergeAt, verdict, compact = false, top = 170 }) => {
  const frame = useCurrentFrame();
  const h = compact ? 250 : 440;
  const wireTop = top + h + 6;
  const verdictY = compact ? 820 : 880;
  const conv = convergeAt !== undefined ? ramp(frame, convergeAt, 24) : 0;
  const vIn = convergeAt !== undefined ? ramp(frame, convergeAt + 18, 16) : 0;

  return (
    <>
      {convergeAt !== undefined ? (
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          {SOURCES.map((_, i) => {
            const x = LEFT + i * (CARD_W + GAP) + CARD_W / 2;
            const d = `M ${x} ${wireTop} C ${x} ${wireTop + 120}, 960 ${verdictY - 150}, 960 ${verdictY - 40}`;
            return (
              <g key={i}>
                <path
                  d={d}
                  fill="none"
                  stroke={C.teal}
                  strokeWidth={2}
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={1 - conv}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={C.neon}
                  strokeWidth={2.5}
                  pathLength={100}
                  strokeDasharray="4 16"
                  strokeDashoffset={-frame * 0.9}
                  opacity={vIn * 0.9}
                />
              </g>
            );
          })}
        </svg>
      ) : null}

      {SOURCES.map((s, i) => {
        const x = LEFT + i * (CARD_W + GAP);
        const slot = ramp(frame, slotsAt + i * 3, 12);
        const e = ramp(frame, ats[i], 14);
        return (
          <div key={i} style={{ position: "absolute", left: x, top, width: CARD_W, height: h }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 18,
                border: `1.5px dashed ${C.gray}44`,
                opacity: slot * (1 - e),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.display,
                fontSize: 96,
                color: `${C.gray}33`,
              }}
            >
              {i + 1}
            </div>
            <div
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 18,
                background: `linear-gradient(180deg, ${C.panel}EE, ${C.bg}EE)`,
                border: `1.5px solid ${C.teal}`,
                boxShadow: glow(C.neon, 0.25 + vIn * 0.4),
                opacity: e,
                translate: `0px ${(1 - e) * 26}px`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: compact ? "30px 16px" : "34px 18px",
                gap: compact ? 18 : 16,
              }}
            >
              <div style={{ display: "flex", gap: 14, height: compact ? 84 : 96, alignItems: "center" }}>
                {s.marks.map((m) => (
                  <BrandMark key={m} name={m} size={compact ? 76 : 88} delay={ats[i]} />
                ))}
              </div>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: s.name.length > 16 ? 25 : 28,
                  color: C.white,
                  textAlign: "center",
                  lineHeight: 1.15,
                  minHeight: compact ? 0 : 66,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {s.name}
              </div>
              {compact ? null : (
                <>
                  <Tag color={C.neon} size={18}>
                    {s.method}
                  </Tag>
                  <div style={{ flex: 1 }} />
                  <div
                    style={{
                      fontFamily: F.display,
                      fontSize: 54,
                      color: C.white,
                      lineHeight: 1,
                    }}
                  >
                    {s.value}
                  </div>
                  <div style={{ fontFamily: F.regular, fontSize: 22, color: C.gray, textAlign: "center" }}>
                    {s.sub}
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })}

      {verdict ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: verdictY - 40,
            display: "flex",
            justifyContent: "center",
            opacity: vIn,
            translate: `0px ${(1 - vIn) * 20}px`,
          }}
        >
          {verdict}
        </div>
      ) : null}
    </>
  );
};
