/**
 * Act 3 · The Ask (132.94–209.41s): реальна розмова. Ключ руху — «відмовся
 * від рамки, а не від задачі»: коробка-вимога, судова зала, рядок, який
 * кажеш, два питання-лижі і «яка половина».
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { inkIn, stampIn, strikeX, wipeX } from "../../shared/motion";
import { Chip, InkIn, Kicker, PaperCard } from "../../shared/paper";
import { ACCENT, BODY_FONT, DISPLAY_FONT, GOLD, PAPER, TEXT_FAINT, TEXT_INK } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

const Gavel: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <g stroke="currentColor" strokeWidth={1.7} fill="none" strokeLinecap="round">
      <rect x={9.6} y={2.4} width={7} height={6} rx={1.2} transform="rotate(45 13.1 5.4)" />
      <line x1={12.4} y1={9.2} x2={17.6} y2={17.2} />
      <line x1={6.6} y1={19.4} x2={13.4} y2={19.4} />
    </g>
  </svg>
);

/* ───────────────────────── a3-1 · The Ask ───────────────────────── */

export const TheAsk: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  // memo плавно виходить, судова зала заходить на її місце
  const memoOut = Math.min(1, Math.max(0, 1 - (frame - t(144.2)) / 12));
  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: memoOut }}>
        <PaperCard width={920} frame={frame} at={off(0.6)} rotate={-0.4} style={{ gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Kicker>friday · the big ask</Kicker>
            <Chip frame={frame} at={off(1.4)} size={22} color={ACCENT} bg="rgba(180,69,46,0.09)">
              urgent
            </Chip>
          </div>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 92, lineHeight: 1.05 }}>
            the whole thing —
            <br />
            by monday.
          </div>
          <Chip frame={frame} at={t(139.34)} size={24} color={TEXT_FAINT} bg="rgba(43,36,24,0.06)">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <Gavel size={22} /> clock: loud
            </span>
          </Chip>
        </PaperCard>
      </div>
      {/* courtroom */}
      <div style={{ position: "absolute", display: "flex", flexDirection: "column", alignItems: "center", gap: 30, opacity: frame >= t(145.04) ? 1 : 0 }}>
        <div style={{ ...inkIn(frame, t(145.04), 8), display: "flex", alignItems: "center", gap: 18, color: PAPER }}>
          <Gavel size={54} />
          <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 64, letterSpacing: "0.05em", textTransform: "uppercase" }}>the meeting room</span>
        </div>
        <div style={{ display: "flex", gap: 26 }}>
          <Chip frame={frame} at={t(146.2)} color={PAPER} bg="rgba(239,228,203,0.09)" size={30}>
            judge — him
          </Chip>
          <Chip frame={frame} at={t(147.4)} color={PAPER} bg="rgba(239,228,203,0.09)" size={30}>
            defendant — you
          </Chip>
        </div>
        <div style={{ ...inkIn(frame, t(150.5), 6), fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 96, color: "#A8502F", letterSpacing: "0.06em", marginTop: 8 }}>
          don't.
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────── a3-2 · Refuse the Frame ─────────────────────── */

export const RefuseTheFrame: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
      <div style={{ ...inkIn(frame, t(153.52), 8), fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 30, color: TEXT_FAINT }}>the stoic move:</div>
      <div style={{ position: "relative", display: "inline-block", ...inkIn(frame, t(153.0), 10) }}>
        <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 132, color: PAPER, letterSpacing: "0.03em", textTransform: "uppercase" }}>
          refuse the frame
        </span>
        <div style={{ position: "absolute", left: -6, right: -6, top: "54%", height: 5, background: "#A8502F", ...strikeX(frame, t(154.2), 8) }} />
      </div>
      <div style={{ position: "relative", display: "inline-block", ...inkIn(frame, t(154.9), 10) }}>
        <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 104, color: PAPER, letterSpacing: "0.03em", textTransform: "uppercase" }}>
          not the task
        </span>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: -14, height: 4, background: GOLD, ...wipeX(frame, t(155.8), 10) }} />
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a3-3 · The Line ───────────────────────── */

export const TheLine: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34 }}>
      <div style={{ ...stampIn(frame, off(0.2)) }}>
        <div style={{ border: "3px solid " + GOLD, borderRadius: 999, padding: "10px 34px", transform: "rotate(-2deg)" }}>
          <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 40, letterSpacing: "0.1em", color: PAPER, textTransform: "uppercase" }}>wait — one breath</span>
        </div>
      </div>
      <PaperCard width={1080} frame={frame} at={off(1.3)} rotate={-0.3} style={{ gap: 18, padding: "52px 68px" }}>
        <Kicker>say this:</Kicker>
        <div style={{ fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: 58, lineHeight: 1.25 }}>
          “I want to get this right for you —
          <br />
          so walk me through what monday actually looks like.”
        </div>
      </PaperCard>
      <div style={{ display: "flex", gap: 26 }}>
        <Chip frame={frame} at={t(165.7)} size={26} color={PAPER} bg="rgba(180,69,46,0.16)">
          not permission — a set of questions
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────── a3-4 · Hand Me the Facts ─────────────────── */

const QCard: React.FC<{ n: string; q: string; at: number; frame: number; accent?: boolean }> = ({ n, q, at, frame, accent }) => (
  <PaperCard width={880} frame={frame} at={at} rotate={accent ? 0.4 : -0.4} style={{ display: "flex", gap: 26, alignItems: "center" }}>
    <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 84, color: accent ? ACCENT : GOLD, lineHeight: 1 }}>{n}</div>
    <div style={{ fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: 44, lineHeight: 1.25, color: TEXT_INK }}>{q}</div>
  </PaperCard>
);

export const HandMeTheFacts: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const scope = 0.4 + 0.6 * Math.max(0, Math.min(1, 1 - (frame - t(185.12)) / 24));
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
      <InkIn frame={frame} at={off(0.3)}>
        <Kicker color={PAPER}>one line at a time — make him hand you the facts</Kicker>
      </InkIn>
      <QCard frame={frame} at={t(172.7)} n="1" q="What does the client actually see on monday morning?" />
      <QCard frame={frame} at={t(175.58)} n="2" q="What goes to the board — and what only to him?" accent />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, marginTop: 6 }}>
        <div style={{ ...stampIn(frame, t(179.62), 5, -2) }}>
          <div style={{ border: "3px dashed #A8502F", borderRadius: 8, padding: "10px 30px" }}>
            <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 40, letterSpacing: "0.06em", color: "#A8502F", textTransform: "uppercase" }}>
              impossible deadlines → dissolve
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, ...inkIn(frame, t(185.12), 8) }}>
          <span style={{ fontFamily: BODY_FONT, fontWeight: 600, fontSize: 24, letterSpacing: "0.2em", textTransform: "uppercase", color: TEXT_FAINT }}>the scope</span>
          <div style={{ width: 420, height: 10, borderRadius: 5, background: "rgba(239,228,203,0.15)" }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 5, background: GOLD, transform: `scaleX(${scope})`, transformOrigin: "left center", opacity: 0.9 }} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a3-5 · Which Half ───────────────────────── */

export const WhichHalf: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 38 }}>
      <InkIn frame={frame} at={off(0.3)}>
        <Kicker color={PAPER}>if the scope doesn't shrink — one more question</Kicker>
      </InkIn>
      <div style={{ display: "flex", gap: 34 }}>
        <PaperCard width={520} frame={frame} at={t(190.4)} rotate={-0.6} style={{ alignItems: "center", gap: 10, padding: "46px 40px" }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 54, textAlign: "center", lineHeight: 1.2 }}>which half saves the client?</div>
        </PaperCard>
        <PaperCard width={520} frame={frame} at={t(191.2)} dim rotate={0.6} style={{ alignItems: "center", gap: 10, padding: "46px 40px" }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 54, textAlign: "center", lineHeight: 1.2, color: ACCENT }}>which half saves his ego?</div>
        </PaperCard>
      </div>
      <div style={{ ...stampIn(frame, t(196.74)) }}>
        <div style={{ border: "3px solid #A8502F", borderRadius: 8, padding: "12px 34px", transform: "rotate(-2deg)", boxShadow: "inset 0 0 0 1.5px #A8502F55" }}>
          <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 46, letterSpacing: "0.05em", color: "#A8502F", textTransform: "uppercase" }}>two sentences · maze, apart</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────── a3-6 · Subscribe / Next ─────────────────────── */

// сцену тягне лише локальна хореографія
export const SubscribeNext: SceneComponent = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34 }}>
      <div style={{ ...inkIn(frame, off(0.2), 10), display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
        <Kicker color={PAPER}>if this is speaking to you</Kicker>
        <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 150, letterSpacing: "0.04em", color: PAPER }}>SUBSCRIBE.</div>
      </div>
      <PaperCard width={760} frame={frame} at={off(3.4)} rotate={-0.4} style={{ alignItems: "center", gap: 10 }}>
        <Kicker size={20}>next up</Kicker>
        <div style={{ fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: 48, textAlign: "center", lineHeight: 1.25 }}>
          the inner voice
          <br />
          that whispers “just be grateful”
        </div>
      </PaperCard>
    </AbsoluteFill>
  );
};
