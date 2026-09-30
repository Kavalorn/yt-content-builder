/**
 * Act 5 · The Fold (284.02–353.95s): весь шлях згорнутий в чотири правила,
 * «навчання чи клітка» і дві двері — «залишитись і бути спокійним» /
 * «вийти і бути спокійним». Фінал: «він не може перемалювати тебе».
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { inkIn, stampIn, wipeX } from "../../shared/motion";
import { Chip, InkIn, Kicker, PaperCard } from "../../shared/paper";
import { ACCENT, BODY_FONT, DISPLAY_FONT, GOLD, PAPER, TEXT_INK } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

const Rule: React.FC<{ n: string; text: string; at: number; frame: number; accent?: boolean }> = ({ n, text, at, frame, accent }) => (
  <div style={{ ...inkIn(frame, at, 9), display: "flex", gap: 24, alignItems: "center", justifyContent: "center" }}>
    <div style={{ width: 84, height: 84, borderRadius: "50%", border: `2px solid ${accent ? ACCENT : GOLD}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 44, color: accent ? ACCENT : GOLD, flexShrink: 0 }}>
      {n}
    </div>
    <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 56, color: PAPER, letterSpacing: "0.02em" }}>{text}</div>
  </div>
);

/* ───────────────────────── a5-1 · Folded Up ───────────────────────── */

export const FoldedUp: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
      <div style={{ ...inkIn(frame, off(0.2), 10), display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Kicker color={PAPER}>the whole thing — folded</Kicker>
        <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 104, letterSpacing: "0.05em", color: PAPER }}>FOUR MOVES.</div>
      </div>
      <Rule frame={frame} at={t(287.89)} n="1" text="the maze: stop auditing it" />
      <Rule frame={frame} at={t(291.55)} n="2" text="the verdict: 1 min, every morning" />
    </AbsoluteFill>
  );
};

/* ─────────────────── a5-2 · Meeting & Cruelty ─────────────────── */

export const MeetingAndCruelty: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
      <Rule frame={frame} at={t(295.61)} n="3" text="in the meeting: frame → facts → one breath" />
      <Rule frame={frame} at={t(302.33)} n="4" text="where it's cruel: paper + one sentence" accent />
      <InkIn frame={frame} at={t(305.5)}>
        <div style={{ fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 30, color: PAPER, opacity: 0.75 }}>never your dignity, at his rate</div>
      </InkIn>
    </AbsoluteFill>
  );
};

/* ─────────────────── a5-3 · The Hard Question ─────────────────── */

export const TheHardQuestion: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34 }}>
      <InkIn frame={frame} at={off(0.3)}>
        <Kicker color={PAPER}>the last · the hardest · the most stoic question</Kicker>
      </InkIn>
      <PaperCard width={1180} frame={frame} at={t(312.67)} rotate={-0.3} style={{ gap: 18, padding: "58px 78px", alignItems: "center" }}>
        <div style={{ fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: 60, lineHeight: 1.3, textAlign: "center", color: TEXT_INK }}>
          The price of a skill you still need —
          <br />
          or the price of staying somewhere you outgrew?
        </div>
        <div style={{ ...stampIn(frame, t(317.97), 5, -3) }}>
          <div style={{ border: "3px solid #A8502F", borderRadius: 6, padding: "8px 26px" }}>
            <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 38, letterSpacing: "0.08em", color: "#A8502F", textTransform: "uppercase" }}>ask it honestly</span>
          </div>
        </div>
      </PaperCard>
    </AbsoluteFill>
  );
};

/* ─────────────────── a5-4 · Tuition or Cage ─────────────────── */

export const TuitionOrCage: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 40, padding: "0 90px" }}>
      <PaperCard width={700} frame={frame} at={t(322.71)} rotate={-0.6} style={{ gap: 16, padding: "44px 52px" }}>
        <Kicker size={20}>if the answer is real</Kicker>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Chip frame={frame} at={t(324.2)} size={25}>negotiating under fire</Chip>
          <Chip frame={frame} at={t(327.5)} size={25}>staying calm</Chip>
          <Chip frame={frame} at={t(330.5)} size={25}>writing alone</Chip>
        </div>
        <div style={{ width: "100%", height: 2, background: "rgba(43,36,24,0.3)", ...wipeX(frame, t(333.5), 8) }} />
        <div style={{ ...inkIn(frame, t(334.2), 8), fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 46, letterSpacing: "0.04em", color: GOLD, textTransform: "uppercase" }}>
          tuition.
        </div>
      </PaperCard>
      <PaperCard width={700} frame={frame} at={t(334.53)} dim rotate={0.6} style={{ gap: 16, padding: "44px 52px" }}>
        <Kicker size={20}>if the answer is fear</Kicker>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Chip frame={frame} at={t(335.6)} size={25}>the gap</Chip>
          <Chip frame={frame} at={t(337.8)} size={25}>new people</Chip>
          <Chip frame={frame} at={t(340)} size={25}>starting over</Chip>
        </div>
        <div style={{ width: "100%", height: 2, background: "rgba(43,36,24,0.3)", ...wipeX(frame, t(340.6), 8) }} />
        <div style={{ ...inkIn(frame, t(340.49), 8), fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 46, letterSpacing: "0.04em", color: ACCENT, textTransform: "uppercase" }}>
          rented cage, new view.
        </div>
      </PaperCard>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a5-5 · Two Doors ───────────────────────── */

const Door: React.FC<{ label: string; sub: string; at: number; frame: number; accent?: boolean }> = ({ label, sub, at, frame, accent }) => {
  const c = accent ? ACCENT : GOLD;
  return (
    <div style={{ ...inkIn(frame, at, 12), display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
      <svg width={230} height={330} viewBox="0 0 60 86">
        <path d="M6 82 L6 24 A 24 24 0 0 1 54 24 L54 82" fill="rgba(239,228,203,0.05)" stroke={c} strokeWidth={2} />
        <path d="M10 82 L10 25 A 20 20 0 0 1 50 25 L50 82" fill="none" stroke={c} strokeWidth={0.8} opacity={0.6} />
        <circle cx={44} cy={48} r={2.2} fill={c} />
        <line x1={2} y1={82} x2={58} y2={82} stroke={c} strokeWidth={2} />
      </svg>
      <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 62, letterSpacing: "0.06em", textTransform: "uppercase", color: PAPER }}>{label}</div>
      <div style={{ fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 28, color: PAPER, opacity: 0.7 }}>{sub}</div>
    </div>
  );
};

export const TwoDoors: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
      <div style={{ display: "flex", gap: 150 }}>
        <Door frame={frame} at={t(343.15)} label="stay" sub="and be still" />
        <Door frame={frame} at={t(344.2)} accent label="walk" sub="and be still" />
      </div>
      <div style={{ ...stampIn(frame, t(348.79), 5, -2) }}>
        <div style={{ border: "3px solid #A8502F", borderRadius: 8, padding: "8px 28px" }}>
          <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 42, letterSpacing: "0.08em", color: PAPER, textTransform: "uppercase" }}>pick one.</span>
        </div>
      </div>
      <InkIn frame={frame} at={t(350.71)}>
        <div style={{ fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 32, color: PAPER, opacity: 0.75 }}>he can redraw the walls, at night.</div>
      </InkIn>
      <div style={{ ...inkIn(frame, t(352.79), 10), fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 108, letterSpacing: "0.03em", color: PAPER }}>
        HE CANNOT REDRAW YOU.
      </div>
    </AbsoluteFill>
  );
};
