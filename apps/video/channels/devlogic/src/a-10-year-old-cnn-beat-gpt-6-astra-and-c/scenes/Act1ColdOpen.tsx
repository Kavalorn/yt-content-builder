import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { CoverageGrid } from "../../shared/CoverageGrid";
import { Icon } from "../../shared/Icons";
import { Lesion } from "../../shared/Lesion";
import { Logo } from "../../shared/Logo";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { TimedCode } from "../../shared/TimedCode";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { BAD, CNN, DIR, DX, HUE, Mark, NAME, Name, WRONG, type Who } from "../components/cast";
import { SealedCard } from "../components/SealedCard";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useIn = (at: number, over = 14) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });
};

const mono = (size: number, color: string = C.gray): React.CSSProperties => ({
  fontFamily: F.mono,
  fontSize: size,
  letterSpacing: 3,
  textTransform: "uppercase",
  color,
});

const card: React.CSSProperties = {
  background: `linear-gradient(160deg, ${C.panel}EE, ${C.bg}EE)`,
  border: "1px solid rgba(255,255,255,0.10)",
  borderRadius: 22,
  boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
};

const Dots: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 10, height: 44, alignItems: "center" }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 14,
            height: 14,
            borderRadius: 7,
            background: C.gray,
            opacity: 0.3 + 0.7 * Math.max(0, Math.sin(frame / 5 - i * 0.9)),
          }}
        />
      ))}
    </div>
  );
};

/** One chatbot's answer to the lesion: thinking, then a confident wrong verdict. */
const ChatVerdict: React.FC<{
  who: Who;
  at: number;
  verdictAt: number;
  dischargeAt: number;
  strikeAt: number;
}> = ({ who, at, verdictAt, dischargeAt, strikeAt }) => {
  const frame = useCurrentFrame();
  const e = useIn(at, 16);
  const v = useIn(verdictAt, 12);
  const d = useIn(dischargeAt, 12);
  const s = useIn(strikeAt, 10);
  return (
    <div
      style={{
        ...card,
        width: 540,
        padding: "30px 34px",
        display: "flex",
        flexDirection: "column",
        gap: 24,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [30, 0])}px`,
        borderColor: s > 0.5 ? `${BAD}aa` : "rgba(255,255,255,0.10)",
        boxShadow: s > 0.5 ? glow(BAD, 0.7) : card.boxShadow,
      }}
    >
      <Name who={who} size={32} delay={at} />
      <div style={{ display: "flex", alignItems: "center", gap: 12, ...mono(19) }}>
        <Icon name="image" size={24} color={C.gray} />
        clinical + dermoscopy
      </div>
      <div style={{ minHeight: 120, display: "flex", flexDirection: "column", gap: 16 }}>
        {frame < verdictAt ? <Dots /> : null}
        <div
          style={{
            opacity: v,
            translate: `0px ${interpolate(v, [0, 1], [12, 0])}px`,
            display: frame < verdictAt ? "none" : "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white, lineHeight: 1.1 }}>Seborrhoeic keratosis</div>
          <div style={{ ...mono(20, C.gray) }}>benign · warty growth</div>
        </div>
      </div>
      <div
        style={{
          alignSelf: "flex-start",
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 24px",
          borderRadius: 999,
          background: `${C.teal}33`,
          border: `2px solid ${s > 0.5 ? BAD : C.teal}`,
          fontFamily: F.bold,
          fontSize: 30,
          color: s > 0.5 ? BAD : C.white,
          opacity: d,
          translate: `0px ${interpolate(d, [0, 1], [12, 0])}px`,
        }}
      >
        <Icon name={s > 0.5 ? "cross" : "check"} size={28} color={s > 0.5 ? BAD : C.neon} />
        Discharge
        <div
          style={{
            position: "absolute",
            left: 14,
            right: 14,
            top: "50%",
            height: 4,
            background: BAD,
            transformOrigin: "left",
            scale: `${s} 1`,
          }}
        />
      </div>
    </div>
  );
};

// ── 0.00 · Two frontier models, one melanoma ───────────────────
export const ShownAMelanoma: SceneComponent = ({ start }) => {
  const r = rel(start);
  const k = useIn(r(0.3));
  const cnn = useIn(r(14.16), 16);
  const fine = useIn(r(16.6));
  const right = useIn(r(18.2), 12);
  const stamp = useIn(r(18.6), 10);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 960 - 270,
          top: 70,
          width: 540,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
        }}
      >
        <div style={{ ...mono(22), opacity: k }}>Case 001 · dermoscopy</div>
        <div style={{ position: "relative" }}>
          <Lesion kind="melanoma" view="dermoscopic" size={540} seed={4} />
          <div
            style={{
              position: "absolute",
              left: 40,
              bottom: 40,
              rotate: "-8deg",
              padding: "12px 26px",
              border: `4px solid ${BAD}`,
              borderRadius: 10,
              background: "rgba(14,17,21,0.82)",
              ...mono(32, BAD),
              fontFamily: F.bold,
              letterSpacing: 4,
              opacity: stamp,
              translate: `0px ${interpolate(stamp, [0, 1], [-30, 0])}px`,
              boxShadow: glow(BAD, 0.9),
            }}
          >
            Biopsy · melanoma
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", left: 90, top: 210 }}>
        <ChatVerdict who="gpt" at={r(3.4)} verdictAt={r(9.8)} dischargeAt={r(12.1)} strikeAt={r(18.9)} />
      </div>
      <div style={{ position: "absolute", right: 90, top: 210 }}>
        <ChatVerdict who="claude" at={r(5.3)} verdictAt={r(10.5)} dischargeAt={r(12.5)} strikeAt={r(19.1)} />
      </div>

      <div
        style={{
          position: "absolute",
          left: 960 - 430,
          top: 760,
          width: 860,
          ...card,
          padding: "26px 36px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 30,
          opacity: cnn,
          translate: `0px ${interpolate(cnn, [0, 1], [40, 0])}px`,
          borderColor: `${CNN}${right > 0.5 ? "cc" : "55"}`,
          boxShadow: right > 0.5 ? glow(CNN, 1) : card.boxShadow,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Name who="cnn" size={36} delay={r(14.16)} sub="2015 · fine-tuned" />
          <div
            style={{
              alignSelf: "flex-start",
              padding: "6px 16px",
              borderRadius: 999,
              border: `1.5px solid ${CNN}88`,
              ...mono(19, CNN),
              opacity: fine,
            }}
          >
            ≈ 20 min of training
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            opacity: right,
            translate: `0px ${interpolate(right, [0, 1], [14, 0])}px`,
          }}
        >
          <Icon name="check" size={46} color={CNN} />
          <div style={{ fontFamily: F.bold, fontSize: 56, color: CNN, textShadow: textGlow(CNN, 0.8) }}>Melanoma</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 19.82 · If you have ever asked a chatbot about a mole ──────
export const AskedAboutAMole: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const photo = useIn(r(19.9), 12);
  const q = useIn(r(20.6), 12);
  const reply = useIn(r(22.0), 12);
  const cold = useIn(r(23.1), 14);
  const bubble = (mine: boolean): React.CSSProperties => ({
    alignSelf: mine ? "flex-end" : "flex-start",
    maxWidth: "86%",
    padding: "18px 22px",
    borderRadius: 24,
    background: mine ? `${C.teal}55` : C.panel,
    fontFamily: F.regular,
    fontSize: 27,
    lineHeight: 1.3,
    color: C.white,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <PhoneFrame width={470} accent={cold > 0.5 ? BAD : C.teal} lit={0.5 + 0.7 * cold}>
        <div style={{ display: "flex", flexDirection: "column", gap: 20, padding: "64px 8px 0" }}>
          <div style={{ ...mono(18), textAlign: "center", marginBottom: 14 }}>Chat</div>
          <div style={{ ...bubble(true), padding: 10, opacity: photo, translate: `0px ${interpolate(photo, [0, 1], [16, 0])}px` }}>
            <Lesion kind="melanoma" view="clinical" size={230} seed={4} />
          </div>
          <div style={{ ...bubble(true), opacity: q, translate: `0px ${interpolate(q, [0, 1], [16, 0])}px` }}>
            Should I worry about this mole?
          </div>
          {frame >= r(21.2) && frame < r(22.0) ? (
            <div style={{ ...bubble(false), padding: "6px 22px" }}>
              <Dots />
            </div>
          ) : null}
          <div
            style={{
              ...bubble(false),
              opacity: reply,
              translate: `0px ${interpolate(reply, [0, 1], [16, 0])}px`,
              border: `2px solid ${cold > 0.5 ? BAD : "transparent"}`,
              boxShadow: cold > 0.5 ? glow(BAD, 0.8) : "none",
            }}
          >
            Looks harmless. No need to see a doctor.
          </div>
        </div>
      </PhoneFrame>
    </AbsoluteFill>
  );
};

/** One contender's 200 answers: header, grid, running count, share. */
const ScoreColumn: React.FC<{
  who: Who;
  correct: number;
  at: number;
  resolveAt: number;
  sweep: number;
  pctAt: number;
  pct: string;
  seed: number;
}> = ({ who, correct, at, resolveAt, sweep, pctAt, pct, seed }) => {
  const e = useIn(at, 16);
  const p = useIn(pctAt, 12);
  const hue = HUE[who];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 26,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [24, 0])}px`,
      }}
    >
      <Name who={who} size={34} delay={at} />
      <CoverageGrid
        cols={20}
        rows={10}
        correct={correct}
        wrong={200 - correct}
        resolveAt={resolveAt}
        sweep={sweep}
        cell={22}
        gap={4}
        seed={seed}
        accent={hue}
        wrongColor={WRONG}
        legend={false}
        delay={at}
      />
      <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
        <div style={{ fontFamily: F.bold, fontSize: 84, color: hue, textShadow: textGlow(hue, 0.6), lineHeight: 1 }}>
          <CountUp to={correct} delay={resolveAt} duration={sweep} />
        </div>
        <div style={{ ...mono(24) }}>/ 200</div>
        <div
          style={{
            marginLeft: 16,
            padding: "6px 18px",
            borderRadius: 999,
            border: `2px solid ${hue}`,
            fontFamily: F.bold,
            fontSize: 38,
            color: hue,
            opacity: p,
            translate: `0px ${interpolate(p, [0, 1], [10, 0])}px`,
          }}
        >
          {pct}
        </div>
      </div>
    </div>
  );
};

// ── 24.28 · Not one lucky case: 200 biopsied lesions ──────────
export const TwoHundredLesions: SceneComponent = ({ start }) => {
  const r = rel(start);
  const head = useIn(r(26.5), 14);
  const one = useIn(r(24.3), 12);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(26.9)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: one }}>
          <Lesion kind="melanoma" view="clinical" size={300} seed={4} />
          <div style={{ ...mono(24, C.white) }}>1 case</div>
        </div>
      </Phase>
      <Phase from={r(26.46)} to={r(48.6)}>
        <div style={{ position: "absolute", top: 86, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 26, opacity: head }}>
            <div style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>200 lesions</div>
            <div style={{ ...mono(24, CNN) }}>every one biopsied</div>
            <div style={{ ...mono(22) }}>· consultant dermatologist · London</div>
          </div>
          <ChipRow items={DX.map((d) => d.label)} delay={r(34.2)} stagger={4} size={22} accent={C.gray} />
        </div>
        <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 74 }}>
          <ScoreColumn who="cnn" correct={125} at={r(27.0)} resolveAt={r(36.3)} sweep={48} pctAt={r(40.2)} pct="62%" seed={11} />
          <ScoreColumn who="gpt" correct={84} at={r(27.4)} resolveAt={r(41.9)} sweep={36} pctAt={r(45.9)} pct="42%" seed={23} />
          <ScoreColumn who="claude" correct={85} at={r(27.8)} resolveAt={r(44.4)} sweep={36} pctAt={r(46.1)} pct="42%" seed={37} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 48.48 · A decade-old Google architecture, small enough for a phone ──
export const DecadeOld: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const axis = useIn(r(48.6), 16);
  const span = interpolate(frame, [r(52.4), r(53.6)], [0, 1], { ...clamp, easing: EASE_IO });
  const now = useIn(r(48.9), 14);
  const old = useIn(r(51.2), 14);
  const phone = useIn(r(54.0), 16);
  const years = Array.from({ length: 12 }, (_, i) => 2015 + i);
  const W = 1040;
  const x = (y: number) => ((y - 2015) / 11) * W;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, top: 300, width: W, height: 420, opacity: axis }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 230, height: 3, background: "rgba(160,170,178,0.35)" }} />
        <div
          style={{
            position: "absolute",
            left: 0,
            width: W,
            top: 228,
            height: 7,
            borderRadius: 4,
            background: CNN,
            boxShadow: glow(CNN, 0.8),
            transformOrigin: "right",
            scale: `${span} 1`,
          }}
        />
        {years.map((y) => (
          <div key={y} style={{ position: "absolute", left: x(y) - 40, width: 80, top: 250, textAlign: "center" }}>
            <div style={{ width: 2, height: 16, background: C.gray, margin: "0 auto 10px", opacity: 0.6 }} />
            <div style={{ fontFamily: F.mono, fontSize: 20, color: y === 2015 || y === 2026 ? C.white : C.gray }}>{y}</div>
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            left: x(2015) - 20,
            top: 40,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            opacity: old,
            translate: `0px ${interpolate(old, [0, 1], [20, 0])}px`,
          }}
        >
          <Logo name="google" dir={DIR} size={64} delay={r(51.2)} />
          <div style={{ fontFamily: F.bold, fontSize: 40, color: CNN, textShadow: textGlow(CNN, 0.5) }}>Inception v3</div>
          <div style={{ width: 3, height: 50, background: CNN, marginLeft: 30 }} />
        </div>
        <div
          style={{
            position: "absolute",
            right: -30,
            top: 70,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 14,
            opacity: now,
          }}
        >
          <div style={{ display: "flex", gap: 14 }}>
            <Mark who="gpt" size={50} delay={r(48.9)} />
            <Mark who="claude" size={50} delay={r(48.9)} />
          </div>
          <div style={{ ...mono(22, C.white) }}>frontier · general AI</div>
          <div style={{ width: 3, height: 70, background: C.gray, marginRight: 30 }} />
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 150,
          top: 120,
          opacity: phone,
          translate: `0px ${interpolate(phone, [0, 1], [40, 0])}px`,
        }}
      >
        <PhoneFrame width={380} accent={CNN} lit={0.8}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, padding: "56px 6px 0" }}>
            <div
              style={{
                alignSelf: "stretch",
                padding: "10px 16px",
                borderRadius: 14,
                background: C.bgDeep,
                display: "flex",
                alignItems: "center",
                gap: 10,
                ...mono(16),
                letterSpacing: 1,
              }}
            >
              <Icon name="globe" size={20} color={C.gray} />
              browser · WebGPU
            </div>
            <Lesion kind="melanoma" view="dermoscopic" size={290} seed={4} delay={r(54.3)} />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Mark who="cnn" size={36} />
              <div style={{ fontFamily: F.bold, fontSize: 36, color: CNN }}>Melanoma</div>
            </div>
            <div style={{ ...mono(16) }}>runs on the device</div>
          </div>
        </PhoneFrame>
      </div>
    </AbsoluteFill>
  );
};

/** A chatbot's answer menu with its habit lit: the favourite option and how far it overshoots. */
const Habit: React.FC<{ who: Who; fav: number; cells: number; ratio: string; at: number; fillAt: number }> = ({
  who,
  fav,
  cells,
  ratio,
  at,
  fillAt,
}) => {
  const frame = useCurrentFrame();
  const e = useIn(at, 16);
  const hue = HUE[who];
  const filled = interpolate(frame, [fillAt, fillAt + 80], [0, cells], clamp);
  const ratioIn = useIn(fillAt + 80, 12);
  return (
    <div
      style={{
        ...card,
        width: 760,
        padding: "32px 36px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [30, 0])}px`,
      }}
    >
      <div style={{ marginBottom: 10 }}>
        <Name who={who} size={32} delay={at} />
      </div>
      {DX.map((d, i) => {
        const on = i === fav;
        return (
          <div
            key={d.key}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              height: 58,
              padding: "0 18px",
              borderRadius: 12,
              background: on ? `${hue}22` : "transparent",
              border: `2px solid ${on ? hue : "rgba(255,255,255,0.06)"}`,
            }}
          >
            <div style={{ width: 290, fontFamily: on ? F.bold : F.regular, fontSize: 25, color: on ? C.white : C.gray }}>
              {d.label}
            </div>
            {on ? (
              <div style={{ position: "relative", display: "flex", gap: 3 }}>
                {Array.from({ length: cells }, (_, j) => (
                  <div
                    key={j}
                    style={{
                      width: 14,
                      height: 30,
                      borderRadius: 4,
                      background: hue,
                      opacity: Math.min(1, Math.max(0, filled - j)),
                      boxShadow: `0 0 8px ${hue}66`,
                    }}
                  />
                ))}
                <div
                  style={{
                    position: "absolute",
                    left: -5,
                    top: -5,
                    width: 5 * 17 + 7,
                    height: 40,
                    border: `2px dashed ${C.white}`,
                    borderRadius: 8,
                    opacity: interpolate(frame, [fillAt + 30, fillAt + 44], [0, 0.9], clamp),
                  }}
                />
              </div>
            ) : null}
            {on ? (
              <div
                style={{
                  marginLeft: "auto",
                  fontFamily: F.bold,
                  fontSize: 36,
                  color: hue,
                  opacity: ratioIn,
                  textShadow: textGlow(hue, 0.6),
                }}
              >
                {ratio}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

/** Three contenders that swap order in one move when the question changes. */
const FlipBoard: React.FC<{ before: Who[]; after: Who[]; at: number; flipAt: number }> = ({ before, after, at, flipAt }) => {
  const frame = useCurrentFrame();
  const flip = interpolate(frame, [flipAt, flipAt + 22], [0, 1], { ...clamp, easing: EASE_IO });
  const slot = 150;
  return (
    <div style={{ position: "relative", width: 900, height: slot * 3 }}>
      {[0, 1, 2].map((s) => (
        <div
          key={s}
          style={{
            position: "absolute",
            left: 0,
            top: s * slot,
            height: 120,
            display: "flex",
            alignItems: "center",
            fontFamily: F.bold,
            fontSize: 60,
            color: s === 0 ? C.white : `${C.gray}88`,
            opacity: ramp(frame, at + s * 6),
          }}
        >
          {s + 1}
        </div>
      ))}
      {before.map((w, i) => {
        const j = after.indexOf(w);
        const top = interpolate(flip, [0, 1], [i * slot, j * slot]);
        const e = ramp(frame, at + i * 6);
        const lead = (flip < 0.5 ? i : j) === 0;
        return (
          <div
            key={w}
            style={{
              position: "absolute",
              left: 110,
              top,
              width: 790,
              height: 120,
              ...card,
              padding: "0 34px",
              display: "flex",
              alignItems: "center",
              opacity: e,
              borderColor: lead ? `${HUE[w]}cc` : "rgba(255,255,255,0.10)",
              boxShadow: lead ? glow(HUE[w], 0.7) : card.boxShadow,
            }}
          >
            <Name who={w} size={38} />
          </div>
        );
      })}
    </div>
  );
};

const ramp = (frame: number, at: number) =>
  interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });

// ── 56.50 · How they lost: habits, the flip, the developer's view ──
export const StrangerFailure: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const qIn = useIn(r(65.4), 14);
  const toggled = frame >= r(67.6);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(65.3)}>
        <div style={{ display: "flex", gap: 70 }}>
          <Habit who="gpt" fav={1} cells={15} ratio="×3" at={r(57.2)} fillAt={r(59.6)} />
          <Habit who="claude" fav={3} cells={13} ratio="×2.6" at={r(57.6)} fillAt={r(60.2)} />
        </div>
      </Phase>
      <Phase from={r(65.28)} to={r(71.7)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <div
            style={{
              display: "flex",
              padding: 8,
              borderRadius: 999,
              background: C.bgDeep,
              border: "1px solid rgba(255,255,255,0.12)",
              opacity: qIn,
            }}
          >
            {["What is this?", "Can they go home?"].map((t, i) => {
              const on = toggled ? i === 1 : i === 0;
              return (
                <div
                  key={t}
                  style={{
                    padding: "16px 40px",
                    borderRadius: 999,
                    background: on ? C.neon : "transparent",
                    color: on ? C.bgDeep : C.gray,
                    fontFamily: F.bold,
                    fontSize: 34,
                  }}
                >
                  {t}
                </div>
              );
            })}
          </div>
          <FlipBoard before={["cnn", "claude", "gpt"]} after={["gpt", "claude", "cnn"]} at={r(65.4)} flipAt={r(68.6)} />
        </div>
      </Phase>
      <Phase from={r(71.64)} to={r(76.4)}>
        <TimedCode
          title="triage.ts"
          width={1500}
          size={34}
          lines={[
            { text: "const reply = await model.chat([photo, prompt]);", at: r(71.8) },
            { text: "// reply.diagnosis  → \"seborrhoeic keratosis\"", at: r(72.9) },
            { text: "// reply.discharge  → true", at: r(73.7), note: "biopsy: melanoma" },
            { text: "sendHome(patient);", at: r(74.6) },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 76.26 · One number scarier than the headline ──────────────
export const SealedNumber: SceneComponent = ({ start }) => {
  const r = rel(start);
  const head = useIn(r(76.4), 16);
  const fade = useIn(r(80.1), 14);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 130 }}>
      <div
        style={{
          ...card,
          width: 520,
          padding: "40px 44px",
          display: "flex",
          flexDirection: "column",
          gap: 26,
          opacity: head * (1 - 0.55 * fade),
          translate: `0px ${interpolate(head, [0, 1], [30, 0])}px`,
        }}
      >
        <div style={{ ...mono(22) }}>headline</div>
        {(["cnn", "gpt", "claude"] as Who[]).map((w) => (
          <div key={w} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Name who={w} size={30} />
            <div style={{ fontFamily: F.bold, fontSize: 48, color: HUE[w] }}>{w === "cnn" ? "62%" : "42%"}</div>
          </div>
        ))}
      </div>
      <SealedCard
        delay={r(76.6)}
        width={620}
        tagAt={r(80.0)}
        tag={
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Mark who="cnn" size={44} />
            <span style={{ fontFamily: F.bold, fontSize: 36, color: CNN }}>{NAME.cnn}</span>
          </div>
        }
      />
    </AbsoluteFill>
  );
};
