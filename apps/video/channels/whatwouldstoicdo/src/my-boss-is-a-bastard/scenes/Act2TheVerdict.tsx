/**
 * Act 2 · The Verdict (62.67–132.19s): ідея-фонд — «дві речі: факти і твій
 * вирок». Картки-«слова», лист «not good. redo by noon.», три плями
 * (похвала/страх/хаос) і пропозиція «одна хвилина».
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { inkIn, stampIn, wipeX } from "../../shared/motion";
import { Chip, InkIn, Kicker, PaperCard, Stamp } from "../../shared/paper";
import { ACCENT, BODY_FONT, DISPLAY_FONT, GOLD, PAPER, TEXT_FAINT, TEXT_INK } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/* ───────────────────────── a2-1 · Two Kinds ───────────────────────── */

export const TwoKinds: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 34 }}>
      <PaperCard width={820} frame={frame} at={off(0.3)} rotate={-0.3} style={{ alignItems: "center", gap: 12, padding: "30px 60px" }}>
        <Kicker>before the tricks — one idea</Kicker>
        <div style={{ ...inkIn(frame, t(66.37), 10), fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 64, letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Epictetus · slave · teacher
        </div>
        <div style={{ ...inkIn(frame, off(4.4), 8), fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 27, color: TEXT_FAINT }}>
          the whole system in one pair of words
        </div>
      </PaperCard>
      <div style={{ display: "flex", gap: 34 }}>
        <PaperCard width={480} frame={frame} at={t(72.13)} rotate={-0.6} style={{ alignItems: "center", gap: 14 }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 54, textAlign: "center" }}>things that happen</div>
          <div style={{ ...stampIn(frame, t(74.79), 5, -4), border: "3px solid #A8502F", borderRadius: 6, padding: "8px 24px", color: "#A8502F", fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 40, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            a fact.
          </div>
        </PaperCard>
        <PaperCard width={480} frame={frame} at={t(72.6)} dim rotate={0.6} style={{ alignItems: "center", gap: 14 }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 54, textAlign: "center" }}>your verdict on them</div>
          <div style={{ ...stampIn(frame, t(76.39), 5, 3), border: "3px solid #A8502F", borderRadius: 6, padding: "8px 24px", color: "#A8502F", fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 40, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            a choice.
          </div>
        </PaperCard>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────── a2-2 · Your Verdicts ─────────────────────── */

const Slip: React.FC<{ word: string; at: number; frame: number; tilt: number }> = ({ word, at, frame, tilt }) => (
  <div style={{ ...inkIn(frame, at, 10) }}>
    <div
      style={{
        width: 300,
        padding: "30px 34px 34px",
        background: "linear-gradient(170deg, #F4EBD6, #E4D7B8)",
        borderRadius: 6,
        boxShadow: "0 18px 44px rgba(0,0,0,0.42)",
        transform: `rotate(${tilt}deg)`,
        display: "flex",
        flexDirection: "column",
        gap: 18,
        alignItems: "center",
      }}
    >
      <Kicker size={19}>the story says</Kicker>
      <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 66, lineHeight: 1, color: TEXT_INK }}>{word}</div>
      <div style={{ border: "2.5px solid #A8502F", borderRadius: 999, padding: "6px 20px", color: "#A8502F", fontFamily: BODY_FONT, fontWeight: 600, fontSize: 19, letterSpacing: "0.28em", textTransform: "uppercase", opacity: 0.85 }}>
        verdict
      </div>
    </div>
  </div>
);

export const YourVerdicts: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 46 }}>
      <div style={{ display: "flex", gap: 44 }}>
        <Slip frame={frame} at={t(78.69)} word="doomed." tilt={-1.4} />
        <Slip frame={frame} at={t(81.2)} word="sand." tilt={0.8} />
        <Slip frame={frame} at={t(83.8)} word="unseen." tilt={-0.8} />
      </div>
      <div style={{ ...stampIn(frame, t(88.37)) }}>
        <div style={{ border: "3px solid #A8502F", borderRadius: 6, padding: "12px 30px", transform: "rotate(-2deg)", boxShadow: "inset 0 0 0 1.5px #A8502F55" }}>
          <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 52, letterSpacing: "0.06em", color: "#A8502F", textTransform: "uppercase" }}>
            but it is yours to make
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────── a2-3 · “Redo by noon” ─────────────────────── */

export const RedoByNoon: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
      <PaperCard width={860} frame={frame} at={off(0.2)} rotate={0.5} style={{ gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <Kicker>him — 09:04 · re: your draft</Kicker>
          <Chip frame={frame} at={off(0.5)} size={20} color={ACCENT} bg="rgba(180,69,46,0.08)">
            read once
          </Chip>
        </div>
        <div style={{ fontFamily: DISPLAY_FONT, fontStyle: "italic", fontWeight: 600, fontSize: 88, lineHeight: 1.08 }}>
          “not good.
          <br />
          redo by noon.”
        </div>
      </PaperCard>
      <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
        <Stamp frame={frame} at={t(90.73)} size={40} rotate={-3}>
          calm sunday ≠ monday 09:00
        </Stamp>
      </div>
      <PaperCard width={640} frame={frame} at={t(100.13)} dim rotate={-0.4} style={{ alignItems: "center" }}>
        <div style={{ fontFamily: BODY_FONT, fontSize: 30, fontStyle: "italic", textAlign: "center" }}>good bosses don't send this.</div>
      </PaperCard>
    </AbsoluteFill>
  );
};

/* ─────────────────── a2-4 · Praise · Fear · Chaos ─────────────────── */

const Blot: React.FC<{ word: string; at: number; frame: number; color: string }> = ({ word, at, frame, color }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, ...inkIn(frame, at, 10) }}>
    <svg width={92} height={92} viewBox="0 0 24 24">
      <path
        d="M12 2.6 C 16.5 3.4, 20.8 6.6, 21.4 11.2 C 22 15.8, 18.4 17.6, 15.8 20.4 C 13.4 23, 8.6 22.4, 5.8 19.4 C 3 16.4, 3.4 12.2, 6 9.4 C 8.6 6.6, 9.4 2.4, 12 2.6 Z"
        fill={color}
        opacity={0.9}
      />
      <circle cx={9.4} cy={8.6} r={1.7} fill="rgba(34,27,18,0.5)" />
    </svg>
    <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 54, letterSpacing: "0.1em", textTransform: "uppercase", color: PAPER }}>{word}</div>
  </div>
);

// сцену повністю тягне локальна хореографія, синхронізація з диктором не потрібна
export const PraiseFearChaos: SceneComponent = () => {
  const frame = useCurrentFrame();
  const o = off;
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 44 }}>
      <InkIn frame={frame} at={o(0.2)}>
        <Kicker color={PAPER}>all day, with —</Kicker>
      </InkIn>
      <div style={{ display: "flex", gap: 110 }}>
        <Blot frame={frame} at={o(0.8)} word="praise" color={GOLD} />
        <Blot frame={frame} at={o(2.2)} word="fear" color={ACCENT} />
        <Blot frame={frame} at={o(3.6)} word="chaos" color={PAPER} />
      </div>
      <div style={{ ...inkIn(frame, o(5.6), 8), fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 34, color: TEXT_FAINT }}>
        the engine: he decides · you react
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── a2-5 · One Minute ───────────────────────── */

export const OneMinute: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 36 }}>
      <PaperCard width={820} frame={frame} at={off(0.2)} rotate={-0.4} style={{ alignItems: "center", gap: 14 }}>
        <Kicker>discipline 01 · daily</Kicker>
        <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 118, letterSpacing: "0.03em", lineHeight: 1 }}>ONE MINUTE.</div>
        <div style={{ fontFamily: BODY_FONT, fontStyle: "italic", fontSize: 28, color: TEXT_FAINT }}>before the workday starts</div>
      </PaperCard>
      <div style={{ display: "flex", gap: 30 }}>
        <PaperCard width={440} frame={frame} at={t(117.83)} rotate={-0.8} style={{ alignItems: "center", border: "2px solid rgba(163,130,62,0.8)", borderRadius: 8 }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 48, textAlign: "center", color: TEXT_INK }}>Where am I at peace?</div>
        </PaperCard>
        <PaperCard width={440} frame={frame} at={t(118.4)} dim rotate={0.8} style={{ alignItems: "center" }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 48, textAlign: "center", color: ACCENT }}>Where am I on fire?</div>
        </PaperCard>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────── a2-6 · Fire ≠ Fact ─────────────────────── */

export const FireNotFact: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 90, padding: "0 120px" }}>
      <PaperCard width={640} frame={frame} at={off(0.2)} rotate={-1} style={{ gap: 18 }}>
        <Kicker size={20}>verdict #——</Kicker>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ height: 10, borderRadius: 5, background: "rgba(43,36,24,0.5)", width: i === 2 ? "58%" : "100%", ...wipeX(frame, off(0.8 + i * 0.7), 10) }} />
        ))}
        <div style={{ marginTop: 8 }}>
          <Stamp frame={frame} at={t(123.17)} size={34} rotate={-4}>
            write it down
          </Stamp>
        </div>
      </PaperCard>
      <div>
        <InkIn frame={frame} at={t(128.43)}>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 700, fontSize: 150, color: PAPER, letterSpacing: "0.02em", lineHeight: 0.95 }}>
            FIRE <span style={{ color: ACCENT }}>≠</span> FACT.
          </div>
        </InkIn>
        <div style={{ ...inkIn(frame, off(7), 8) }}>
          <div style={{ width: 460, height: 3, background: "rgba(163,130,62,0.8)", ...wipeX(frame, off(7.4), 12) }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
