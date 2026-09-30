/**
 * Act 1 · The Maze (0–61.92s): закидач. Перші сцени мають затягнути, тому тут
 * живий паперовий «weekly report» із печаткою OFF TRACK, нічний лабіринт, що
 * перемальовується, і промова про «тишу як зброю».
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { MazeRings } from "../../shared/Background";
import { inkIn, stampIn, wipeX } from "../../shared/motion";
import { Chip, InkIn, Kicker, PaperCard, RuleLine, Stamp } from "../../shared/paper";
import { BODY_FONT, DISPLAY_FONT, GOLD, PAPER, TEXT_FAINT } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/* ─────────────────────────── a1-1 · All Hands ─────────────────────────── */

const Smile: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <circle cx={12} cy={12} r={10.5} fill="none" stroke="currentColor" strokeWidth={1.6} />
    <circle cx={8.4} cy={9.8} r={1.15} fill="currentColor" />
    <circle cx={15.6} cy={9.8} r={1.15} fill="currentColor" />
    <path d="M7.4 14.4 C 9.4 17.2, 14.6 17.2, 16.6 14.4" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
  </svg>
);

/** Звіт тижня: «усе на часі» — а поверх, десь на 6.5-й секунді, печатка. */
export const AllHands: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const rows: Array<[string, string]> = [
    ["client delivery", "on time"],
    ["release 4.2", "shipped"],
    ["weekly review", "praised"],
  ];
  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative" }}>
        <PaperCard width={1060} frame={frame} at={t(0.44)} rotate={-0.4} style={{ padding: "40px 64px" }}>
          <Kicker>weekly report — w/k 04</Kicker>
          <div style={{ height: 2, background: "rgba(43,36,24,0.28)", ...wipeX(frame, off(0.6)) }} />
          {rows.map(([k, v], i) => (
            <div
              key={k}
              style={{
                ...inkIn(frame, off(1.4 + i * 1.7), 9),
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                padding: "20px 0",
                borderBottom: "1px solid rgba(43,36,24,0.15)",
              }}
            >
              <span style={{ fontFamily: BODY_FONT, fontSize: 42, fontWeight: 500 }}>{k}</span>
              <span style={{ fontFamily: DISPLAY_FONT, fontSize: 36, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: GOLD }}>
                {v} ✓
              </span>
            </div>
          ))}
        </PaperCard>
        {/* печатка поверх звіту */}
        <div style={{ position: "absolute", top: -34, right: -66, transform: "rotate(-9deg)" }}>
          <div style={{ ...stampIn(frame, t(6.52)) }}>
          <div style={{ border: "5px solid #A8502F", borderRadius: 8, padding: "14px 34px", boxShadow: "inset 0 0 0 2px #A8502F66, 0 0 0 2px #A8502F66" }}>
            <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 84, letterSpacing: "0.05em", color: "#A8502F" }}>OFF TRACK</span>
          </div>
          </div>
        </div>
      </div>
      {/* нижній ряд чіпів */}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 22, alignItems: "center" }}>
        <Chip frame={frame} at={t(9.06)} color={PAPER} bg="rgba(239,228,203,0.09)" size={27}>
          the reason: an overnight call
        </Chip>
        <Chip frame={frame} at={t(12.4)} color={PAPER} bg="rgba(239,228,203,0.09)" size={27}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <Smile size={22} /> he is smiling
          </span>
        </Chip>
        <Chip frame={frame} at={t(13.58)} color={PAPER} bg="rgba(239,228,203,0.09)" size={27}>
          he says “we” — like partners
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────── a1-2 · The maze, re-drawn ─────────────────────── */

export const MazeAtNight: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  // два лабіринти чергуються: «перемальовується вночі»
  const cycle = 168; // ~5.6s
  const idx = Math.floor(frame / cycle) % 2;
  const cross = 18;
  const local = frame % cycle;
  const w = Math.max(0, 1 - (cycle - local) / cross);
  const opA = idx === 0 ? 1 - w : w;
  const chips: Array<[string, number]> = [
    ["tue — new deadline", 23.12],
    ["thu — new team chart", 26.4],
    ["fri — your idea, his report", 29.4],
  ];
  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 90, padding: "0 120px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34, maxWidth: 760 }}>
        <InkIn frame={frame} at={off(0.3)}>
          <Kicker color={PAPER}>every week</Kicker>
        </InkIn>
        <InkIn frame={frame} at={off(0.6)}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 96, lineHeight: 1.04, color: PAPER }}>
            The maze,
            <br />
            every week.
          </div>
        </InkIn>
        <InkIn frame={frame} at={off(4.2)}>
          <div style={{ fontFamily: BODY_FONT, fontSize: 30, color: TEXT_FAINT, fontStyle: "italic" }}>
            different walls. same center.
          </div>
        </InkIn>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, alignItems: "flex-start", marginTop: 10 }}>
          {chips.map(([label, at]) => (
            <Chip key={label} frame={frame} at={t(at)} color={PAPER} bg="rgba(163,130,62,0.12)" size={26}>
              {label}
            </Chip>
          ))}
        </div>
      </div>
      <div style={{ position: "relative", width: 560, height: 560 }}>
        <div style={{ position: "absolute", inset: 0, opacity: opA * 0.5 }}>
          <MazeRings size={560} color={GOLD} opacity={1} gapSeed={0} />
        </div>
        <div style={{ position: "absolute", inset: 0, opacity: 1 - opA }}>
          <MazeRings size={560} color={GOLD} opacity={1} gapSeed={2} />
        </div>
        {/* місяць */}
        <div style={{ position: "absolute", top: -28, right: -10, ...inkIn(frame, off(0.8), 14) }}>
          <svg width={74} height={74} viewBox="0 0 24 24">
            <path d="M20.4 13.2 A 9.4 9.4 0 1 1 10.8 3.6 A 7.6 7.6 0 0 0 20.4 13.2 Z" fill={PAPER} opacity={0.85} />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────────── a1-3 · Stay ─────────────────────────── */

export const Stay: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28, ...inkIn(frame, off(0.3), 12) }}>
        <div style={{ height: 2, width: 210, background: GOLD, opacity: 0.75, ...wipeX(frame, off(0.5)) }} />
        <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 218, color: PAPER, letterSpacing: "0.04em", lineHeight: 0.9 }}>STAY.</div>
        <div style={{ height: 2, width: 210, background: GOLD, opacity: 0.75, ...wipeX(frame, off(0.5)) }} />
      </div>
      <div style={{ display: "flex", gap: 20 }}>
        <Chip frame={frame} at={t(36.74)} color={PAPER} bg="rgba(239,228,203,0.08)" size={25}>
          not a rant
        </Chip>
        <Chip frame={frame} at={t(36.74)} color={PAPER} bg="rgba(239,228,203,0.08)" size={25}>
          not HR advice
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a1-4 · The System ───────────────────────── */

const Coin: React.FC<{ letter: string; name: string; role: string; at: number; frame: number }> = ({
  letter,
  name,
  role,
  at,
  frame,
}) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, ...inkIn(frame, at, 12) }}>
    <svg width={190} height={190} viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={47} fill="rgba(239,228,203,0.06)" stroke={GOLD} strokeWidth={2.6} />
      <circle cx={50} cy={50} r={38.5} fill="none" stroke={GOLD} strokeWidth={1} strokeDasharray="3 5" opacity={0.75} />
      <text x={50} y={63} textAnchor="middle" fontFamily={DISPLAY_FONT} fontWeight={700} fontSize={46} fill={PAPER}>
        {letter}
      </text>
    </svg>
    <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 30, letterSpacing: "0.08em", textTransform: "uppercase", color: PAPER }}>
      {name}
    </div>
    <div style={{ fontFamily: BODY_FONT, fontSize: 20, letterSpacing: "0.3em", textTransform: "uppercase", color: TEXT_FAINT }}>{role}</div>
  </div>
);

export const TheSystem: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 56 }}>
      <div style={{ ...inkIn(frame, off(0.2), 10), fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 130, color: PAPER, letterSpacing: "0.05em" }}>
        THE SYSTEM.
      </div>
      <div style={{ display: "flex", gap: 130, alignItems: "center" }}>
        <Coin frame={frame} at={t(41.82)} letter="Ε" name="Epictetus" role="a slave" />
        <div style={{ ...inkIn(frame, t(44.5), 10), fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 27, color: TEXT_FAINT, textAlign: "center" }}>
          two thousand
          <br />
          years apart
        </div>
        <Coin frame={frame} at={t(42.9)} letter="Μ" name="Marcus Aurelius" role="an emperor" />
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a1-5 · Stillness ───────────────────────── */

export const Stillness: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const breath = 0.5 + 0.5 * Math.sin(frame / 50);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
      <div style={{ position: "absolute", opacity: 0.09 + 0.05 * breath, display: "flex", flexDirection: "column", gap: 26 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 260 + i * 190, height: 260 + i * 190, border: `1px solid ${GOLD}`, borderRadius: "50%" }} />
        ))}
      </div>
      <InkIn frame={frame} at={off(0.2)}>
        <Kicker color={PAPER}>the one thing he can never take</Kicker>
      </InkIn>
      <div style={{ ...inkIn(frame, off(0.5), 14), fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 168, color: PAPER, letterSpacing: "0.04em", lineHeight: 1 }}>
        STILLNESS.
      </div>
      <div style={{ display: "flex", gap: 26, marginTop: 8 }}>
        <Stamp frame={frame} at={t(51)} size={38}>
          hold it — in meetings
        </Stamp>
        <Stamp frame={frame} at={t(53.5)} size={38} rotate={3} color={PAPER}>
          use it — as a weapon
        </Stamp>
      </div>
      <div style={{ marginTop: 6 }}>
        <Chip frame={frame} at={t(56)} color={PAPER} bg="rgba(239,228,203,0.08)" size={24}>
          this video: how
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────── a1-6 · The maze, from outside ─────────────────── */

export const OutsideTheMaze: SceneComponent = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 110, padding: "0 130px" }}>
      <div style={{ position: "relative" }}>
        <div style={{ ...inkIn(frame, off(0.2), 12) }}>
          <MazeRings size={430} color={GOLD} opacity={0.65} gapSeed={1} />
        </div>
        {/* людина поза лабіринтом */}
        <div style={{ position: "absolute", left: -58, top: "50%", transform: "translateY(-50%)" }}>
          <div style={{ ...inkIn(frame, off(0.9), 12) }}>
            <svg width={54} height={86} viewBox="0 0 24 40">
              <circle cx={12} cy={7} r={5.4} fill={PAPER} />
              <path d="M12 14 L12 30 M12 18 L6 24 M12 18 L18 24 M12 30 L7 39 M12 30 L17 39" stroke={PAPER} strokeWidth={2.4} strokeLinecap="round" fill="none" />
            </svg>
          </div>
        </div>
      </div>
      <div>
        <InkIn frame={frame} at={off(0.3)}>
          <Kicker color={PAPER}>the view</Kicker>
        </InkIn>
        <InkIn frame={frame} at={off(0.55)}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 92, color: PAPER, lineHeight: 1.05 }}>
            The maze,
            <br />
            from the outside.
          </div>
        </InkIn>
        <div style={{ marginTop: 26 }}>
          <RuleLine at={off(2)} frame={frame} width={420} color="rgba(163,130,62,0.7)" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

