import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AccessMap } from "../../shared/AccessMap";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { DualUse } from "../../shared/DualUse";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { LeadRace } from "../../shared/LeadRace";
import { Phase } from "../../shared/Scene";
import { SocialPost } from "../../shared/SocialPost";
import { CountUp } from "../../shared/Stat";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { Kicker } from "../../shared/Type";
import { AnthropicMark, ClaudeMark, Lit, Stamp } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const MythosLabel: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 16 }}>
    <ClaudeMark size={size} />
    Mythos
  </span>
);

// ── 0.00 · "In February, Anthropic had a model … months ahead … didn't ship it."
export const Ahead: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Kicker delay={r(0.7)}>February 2026</Kicker>
      <LeadRace
        leader={{ label: "Anthropic", sub: "Mythos-class model", mark: <AnthropicMark size={54} />, at: 0.86 }}
        rivals={[
          { label: "every other lab", from: 0.55, to: 0.55 },
          { from: 0.5, to: 0.5 },
          { from: 0.46, to: 0.46 },
          { from: 0.41, to: 0.41 },
          { from: 0.36, to: 0.36 },
        ]}
        delay={r(0.5)}
        gapLabel="months ahead"
        gapAt={r(3.6)}
        held
        heldAt={r(7.0)}
        heldLabel="not shipped"
        runAt={r(60)}
      />
    </AbsoluteFill>
  );
};

// ── 8.20 · "Not to developers, not to paying customers, not to the public … partners … June."
export const Held: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const wait = interpolate(frame, [r(13.9), r(13.9) + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <AccessMap
        models={[{ label: <MythosLabel />, sub: "ANTHROPIC · FEB 2026", at: 0 }]}
        routes={[
          { label: "Developers", sub: "API", icon: "cpu", at: r(8.3) },
          { label: "Paying customers", sub: "APPS & PLANS", icon: "dollar", at: r(9.4) },
          { label: "The public", sub: "EVERYONE", icon: "globe", at: r(10.8) },
          { label: "Partners", sub: "SHORT LIST", icon: "shield", at: r(12.2) },
        ]}
        links={[
          { from: 0, to: 0, locked: true, at: r(8.4) },
          { from: 0, to: 1, locked: true, at: r(9.6) },
          { from: 0, to: 2, locked: true, at: r(11.0) },
          { from: 0, to: 3, at: r(12.5) },
        ]}
        focus={3}
        focusAt={r(12.8)}
        focusLabel="first in"
        height={600}
        nodeHeight={112}
      />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "14px 30px",
          borderRadius: 14,
          border: `1.5px solid ${C.gray}66`,
          fontFamily: F.mono,
          fontSize: 28,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: C.gray,
          opacity: wait,
          translate: `0px ${(1 - wait) * 16}px`,
        }}
      >
        <Icon name="clock" size={34} color={C.gray} />
        everyone else · until <span style={{ color: C.white }}>June</span>
      </div>
    </AbsoluteFill>
  );
};

/** One leaderboard row: a name pill and a bar. */
const BoardRow: React.FC<{
  y: number;
  value: number;
  color: string;
  label?: React.ReactNode;
  glowing: number;
}> = ({ y, value, color, label, glowing }) => (
  <div style={{ position: "absolute", left: 0, top: y, height: 72, width: 1400, display: "flex", alignItems: "center", gap: 30 }}>
    <div
      style={{
        width: 300,
        height: 64,
        borderRadius: 14,
        background: "rgba(42, 50, 58, 0.85)",
        border: `1.5px solid ${color}66`,
        display: "flex",
        alignItems: "center",
        padding: "0 22px",
        boxSizing: "border-box",
        fontFamily: F.bold,
        fontSize: 32,
        color: C.white,
      }}
    >
      {label ?? <div style={{ width: "70%", height: 12, borderRadius: 6, background: `${C.gray}44` }} />}
    </div>
    <div
      style={{
        width: value * 900,
        height: 34,
        borderRadius: 8,
        background: `linear-gradient(90deg, ${color}33, ${color})`,
        boxShadow: glowing > 0 ? glow(color, glowing) : "none",
      }}
    />
  </div>
);

// ── 15.52 · "Four months." → "the model everyone measures against … one more name on the chart."
export const FourMonths: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const drop = interpolate(frame, [r(20.6), r(20.6) + 30], [0, 1], { ...clamp, easing: EASE_IO });
  const rowH = 96;
  // the leader keeps its bar; three rivals grow past it
  const rivals = [0.78, 0.74, 0.7, 0.62, 0.55];
  const passed = [1.08, 1.04, 1.02];
  const refIn = interpolate(frame, [r(18.2), r(18.2) + 16], [0, 1], { ...clamp, easing: EASE });
  const lead = mixHex(C.neon, C.gray, drop);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(17.3)} style={{ gap: 40 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
          <span style={{ fontFamily: F.bold, fontSize: 300, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon, 1.2) }}>
            <CountUp to={4} delay={r(15.55)} duration={22} />
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 64, letterSpacing: 10, color: C.white, textTransform: "uppercase" }}>
            months
          </span>
        </div>
        <CalendarStrip
          from={{ year: 2026, month: 2 }}
          months={5}
          filled={4}
          fillFrom={r(15.6)}
          fillTo={r(16.6)}
          marks={[
            { at: 0, label: "ready", color: C.neon },
            { at: 4, label: "everyone", color: C.white, strong: true, delay: r(16.3) },
          ]}
          width={1300}
          years={false}
        />
      </Phase>

      <Phase from={r(16.85)} to={r(23.72) + 10} style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ position: "relative", width: 1400, height: rowH * 6 }}>
          {/* the bar everyone measures against */}
          <div
            style={{
              position: "absolute",
              left: 330 + 900,
              top: -50,
              width: 0,
              height: rowH * 6 + 40,
              borderLeft: `3px dashed ${C.neon}`,
              opacity: refIn * (1 - drop),
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 330 + 900 - 200,
              width: 400,
              textAlign: "center",
              top: -94,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: C.neon,
              opacity: refIn * (1 - drop),
            }}
          >
            the reference
          </div>
          {rivals.map((v, i) => {
            const slot = i < 3 ? i + 1 - drop : i + 1;
            const value = i < 3 ? v + (passed[i] - v) * drop : v;
            return <BoardRow key={i} y={slot * rowH} value={value} color={C.gray} glowing={0} />;
          })}
          <BoardRow
            y={drop * 3 * rowH}
            value={1}
            color={lead}
            glowing={1 - drop}
            label={<MythosLabel size={40} />}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A claim about the source, either ruled out or confirmed. */
const SourceChip: React.FC<{ label: string; ok: boolean; at: number }> = ({ label, ok, at }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  const strike = ok ? 0 : interpolate(frame, [at + 8, at + 20], [0, 1], { ...clamp, easing: EASE });
  const color = ok ? C.neon : C.danger;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "18px 32px",
        borderRadius: 16,
        border: `2px solid ${color}${ok ? "" : "88"}`,
        background: ok ? `${C.neon}14` : "rgba(26, 30, 35, 0.8)",
        boxShadow: ok ? glow(C.neon, e) : "none",
        opacity: e,
        translate: `0px ${(1 - e) * 18}px`,
      }}
    >
      <Icon name={ok ? "check" : "cross"} size={38} color={color} />
      <span style={{ position: "relative", fontFamily: F.bold, fontSize: 40, color: ok ? C.white : C.gray }}>
        {label}
        {!ok ? (
          <span
            style={{
              position: "absolute",
              left: -6,
              right: -6,
              top: "54%",
              height: 4,
              background: C.danger,
              scale: `${strike} 1`,
              transformOrigin: "left center",
            }}
          />
        ) : null}
      </span>
    </div>
  );
};

// ── 23.72 · "Now Dario Amodei has said it out loud … in a long post on X …"
export const OnRecord: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const name = interpolate(frame, [r(23.9), r(23.9) + 16], [0, 1], { ...clamp, easing: EASE });
  const second = interpolate(frame, [r(38.44), r(38.44) + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(30.95)} style={{ gap: 70 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 40,
            opacity: name,
            translate: `0px ${(1 - name) * 24}px`,
          }}
        >
          <AnthropicMark size={150} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={{ fontFamily: F.bold, fontSize: 104, color: C.white, lineHeight: 1 }}>Dario Amodei</span>
            <span style={{ fontFamily: F.mono, fontSize: 30, letterSpacing: 6, color: C.gray, textTransform: "uppercase" }}>
              CEO · Anthropic
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 30 }}>
          <SourceChip label="Leak" ok={false} at={r(26.5)} />
          <SourceChip label="Anonymous source" ok={false} at={r(27.5)} />
          <SourceChip label="In writing" ok at={r(29.6)} />
        </div>
      </Phase>

      <Phase from={r(30.88)} to={r(43.78) + 10}>
        <SocialPost
          author="Dario Amodei"
          handle="CEO, Anthropic"
          date="on X"
          initials="DA"
          at={r(31.0)}
          width={1560}
          tag={
            <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <Icon name="chat" size={24} color={C.neon} />
              reply to a critic
            </span>
          }
          tagAt={r(32.6)}
          text={
            <div style={{ fontFamily: F.bold, fontSize: 52, lineHeight: 1.3 }}>
              <div>
                “It would have been <Lit at={r(34.6)}>much more economically rational</Lit> to simply release the model to
                everyone.”
              </div>
              <div
                style={{
                  marginTop: 34,
                  opacity: second,
                  translate: `0px ${(1 - second) * 18}px`,
                }}
              >
                “We likely sacrificed a <Lit at={r(40.4)} accent={C.qwen}>significant chunk</Lit> of a{" "}
                <Lit at={r(41.7)}>several-month model lead</Lit>.”
              </div>
            </div>
          }
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 43.78 · "Think about who is saying this … left a head start on the table. On purpose."
export const HeadStart: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const lanes = 5;
  const laneH = 92;
  const startX = 330;
  const headW = 520;
  const enter = interpolate(frame, [r(44.0), r(44.0) + 20], [0, 1], { ...clamp, easing: EASE });
  const header = interpolate(frame, [r(46.0), r(46.0) + 14], [0, 1], { ...clamp, easing: EASE });
  const leave = interpolate(frame, [r(48.9), r(48.9) + 30], [0, 1], { ...clamp, easing: EASE_IO });
  const tableY = lanes * laneH + 90;
  const leadY = laneH / 2;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "12px 28px",
          borderRadius: 14,
          border: `1.5px solid ${C.gray}55`,
          fontFamily: F.mono,
          fontSize: 28,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: C.white,
          opacity: header,
        }}
      >
        <Icon name="dollar" size={32} color={C.qwen} />
        the most expensive race in tech
      </div>

      <div style={{ position: "relative", width: 1500, height: tableY + 90, opacity: enter }}>
        {/* start line */}
        <div style={{ position: "absolute", left: startX - 2, top: -20, width: 4, height: lanes * laneH + 20, background: `${C.white}55` }} />
        {Array.from({ length: lanes }, (_, i) => {
          const y = i * laneH + laneH / 2;
          return (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: 0, top: y - 1, width: 1500, height: 2, background: `${C.gray}22` }} />
              {i > 0 ? (
                <div
                  style={{
                    position: "absolute",
                    left: startX - 14,
                    top: y - 14,
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: C.gray,
                  }}
                />
              ) : null}
            </React.Fragment>
          );
        })}

        {/* Anthropic's lane: the head start, then left on the table */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: leadY - 30,
            display: "flex",
            alignItems: "center",
            gap: 14,
            width: startX - 40,
            justifyContent: "flex-end",
          }}
        >
          <AnthropicMark size={60} delay={r(45.9)} />
        </div>
        <div
          style={{
            position: "absolute",
            left: startX,
            top: leadY - 22 + leave * (tableY - leadY),
            width: headW,
            height: 44,
            borderRadius: 10,
            background:
              leave > 0.5
                ? `repeating-linear-gradient(135deg, ${C.qwen}66 0 8px, transparent 8px 16px)`
                : `linear-gradient(90deg, ${C.neon}33, ${C.neon})`,
            border: `2px ${leave > 0.5 ? "dashed" : "solid"} ${leave > 0.5 ? C.qwen : C.neon}`,
            boxShadow: leave > 0.5 ? "none" : glow(C.neon, 0.8),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: leave > 0.5 ? C.qwen : C.bg,
          }}
        >
          head start
        </div>
        <div
          style={{
            position: "absolute",
            left: startX + headW * (1 - leave) - 18,
            top: leadY - 18,
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: C.neon,
            boxShadow: glow(C.neon, 1.2),
          }}
        />
        {/* the table */}
        <div
          style={{
            position: "absolute",
            left: startX - 60,
            top: tableY + 24,
            width: headW + 120,
            height: 6,
            borderRadius: 3,
            background: `${C.gray}66`,
            opacity: leave,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: startX + headW + 90,
            top: tableY - 30,
          }}
        >
          <Stamp at={r(51.4)} size={70}>
            on purpose
          </Stamp>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 52.36 · "The model class is called Mythos … Cyber." → the same holes, both ways.
export const Cyber: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const name = interpolate(frame, [r(52.5), r(52.5) + 18], [0, 1], { ...clamp, easing: EASE });
  const slot = interpolate(frame, [r(55.0), r(55.0) + 14], [0, 1], { ...clamp, easing: EASE });
  const word = interpolate(frame, [r(57.06), r(57.06) + 10], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(58.0)} style={{ gap: 60 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 44, opacity: name, translate: `0px ${(1 - name) * 26}px` }}>
          <ClaudeMark size={150} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: F.bold, fontSize: 190, lineHeight: 1, color: C.white, letterSpacing: 4 }}>Mythos</span>
            <span style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 8, color: C.gray, textTransform: "uppercase" }}>
              model class · Anthropic
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: slot }}>
          <Icon name="lock" size={50} color={C.gray} />
          <div
            style={{
              minWidth: 520,
              height: 130,
              borderRadius: 22,
              border: `3px ${word > 0 ? "solid" : "dashed"} ${word > 0 ? C.neon : `${C.gray}66`}`,
              boxShadow: word > 0 ? glow(C.neon, word * 1.2) : "none",
              background: word > 0 ? `${C.neon}12` : "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.bold,
              fontSize: 96,
              letterSpacing: 18,
              color: C.neon,
              textShadow: textGlow(C.neon, 1),
            }}
          >
            <span style={{ opacity: word, translate: `0px ${(1 - word) * 20}px` }}>CYBER</span>
          </div>
        </div>
      </Phase>

      <Phase from={r(57.9)} to={r(63.58) + 10}>
        <DualUse
          center={{ label: "Mythos", sub: "finds holes", mark: <ClaudeMark size={44} /> }}
          left={{ label: "Defenders", sub: "same findings", icon: "shield", verb: "patched", result: "check", accent: C.neon }}
          right={{ label: "Attackers", sub: "same findings", icon: "target", verb: "exploited", result: "bolt", accent: C.danger }}
          holes={[1, 4, 7]}
          scanAt={r(58.4)}
          scanOver={50}
          splitAt={r(60.5)}
          accent={C.teal}
          delay={r(57.9)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 63.58 · "The real question isn't why he waited. It's what four months of lead is worth …"
export const RealQuestion: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const q = interpolate(frame, [r(63.7), r(63.7) + 14], [0, 1], { ...clamp, easing: EASE });
  const strike = interpolate(frame, [r(65.0), r(65.0) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div
        style={{
          position: "relative",
          fontFamily: F.bold,
          fontSize: 64,
          color: mixHex(C.white, C.gray, strike),
          opacity: q * (1 - strike * 0.4),
          translate: `0px ${(1 - q) * 18}px`,
        }}
      >
        Why did he wait?
        <div
          style={{
            position: "absolute",
            left: -10,
            right: -10,
            top: "54%",
            height: 5,
            background: C.gray,
            scale: `${strike} 1`,
            transformOrigin: "left center",
          }}
        />
      </div>
      <div style={{ display: "flex", gap: 50 }}>
        <FeatureCard
          icon={<Icon name="clock" size={56} color={C.qwen} />}
          title="4 months of lead"
          value="worth?"
          accent={C.qwen}
          delay={r(66.3)}
          width={600}
        />
        <FeatureCard
          icon={<AnthropicMark size={64} />}
          title="What it bought"
          value="?"
          accent={C.neon}
          delay={r(68.3)}
          width={600}
        />
      </div>
    </AbsoluteFill>
  );
};
