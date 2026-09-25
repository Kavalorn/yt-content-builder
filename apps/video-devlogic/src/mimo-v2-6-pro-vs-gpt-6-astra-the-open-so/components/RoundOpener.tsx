import React from "react";
import { AbsoluteFill } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, F } from "../../shared/theme";

export type Bench = { label: string; sub: string };

/**
 * A round's chapter card, then the benchmarks the round is fought on.
 * The agenda is the part the voice does not read out — the narration names
 * the category, the screen names the tests — so a round never opens on a
 * card that just sits there for ten seconds.
 */
export const RoundOpener: React.FC<{
  index: string;
  title: string;
  benches: Bench[];
  /** Scene-local frame the chapter card hands over to the agenda. */
  switchAt: number;
}> = ({ index, title, benches, switchAt }) => (
  <AbsoluteFill>
    <Phase from={0} to={switchAt}>
      <ChapterCard index={index} kicker="Round" title={title} />
    </Phase>
    <Phase from={switchAt} to={100000}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <Kicker delay={switchAt + 2}>
          Round {index} · {title}
        </Kicker>
        <div style={{ display: "flex", gap: 30 }}>
          {benches.map((b, i) => (
            <Reveal key={b.label} delay={switchAt + 6 + i * 6} y={30}>
              <div
                style={{
                  width: benches.length > 3 ? 360 : 440,
                  height: 250,
                  padding: "36px 34px",
                  borderRadius: 20,
                  background: `linear-gradient(160deg, ${C.panel}ee, ${C.bgDeep}ee)`,
                  border: `1px solid ${C.teal}88`,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <span style={{ fontFamily: F.mono, fontSize: 22, color: C.teal, letterSpacing: 3 }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white, lineHeight: 1.1 }}>
                    {b.label}
                  </span>
                  <span
                    style={{
                      fontFamily: F.mono,
                      fontSize: 20,
                      color: C.gray,
                      letterSpacing: 2,
                      textTransform: "uppercase",
                    }}
                  >
                    {b.sub}
                  </span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Phase>
  </AbsoluteFill>
);
