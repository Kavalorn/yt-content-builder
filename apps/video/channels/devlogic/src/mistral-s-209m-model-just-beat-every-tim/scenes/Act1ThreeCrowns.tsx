import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AreaCompare } from "../../shared/AreaCompare";
import { ForecastFan, fanGeometry } from "../../shared/ForecastFan";
import { Icon, type IconName } from "../../shared/Icons";
import { ModelName } from "../../shared/ModelName";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Boards } from "../components/Boards";
import { Crown } from "../components/Crown";
import { Mark, type MarkName } from "../components/Mark";
import { makeSeries, smooth, splitAt } from "../components/series";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ── WordsToNumbers ──────────────────────────────────────────────

const WORDS = [
  "Sure!",
  "Here's",
  "a",
  "short",
  "summary",
  "of",
  "your",
  "report:",
  "revenue",
  "grew",
  "in",
  "every",
  "region,",
  "and",
  "costs",
  "fell.",
];
const CHAT = { left: 300, top: 360, width: 1320, pad: 54, avatar: 96, font: 54 };
const FAN = { left: 210, top: 330, width: 1500, height: 560 };
const OPEN_SERIES = makeSeries({ n: 58, seed: 3, trend: 0.16, season: 0.22, period: 11, noise: 0.08 });
const OPEN = splitAt(OPEN_SERIES, 41);
const OPEN_GEO = fanGeometry(FAN.width, FAN.height, OPEN_SERIES.length);

/** Where each word roughly sits in the bubble — the origin of the dots it breaks into. */
const WORD_POS = (() => {
  const charW = CHAT.font * 0.5;
  const space = CHAT.font * 0.3;
  const lineH = CHAT.font * 1.32;
  const innerW = CHAT.width - CHAT.pad * 2 - CHAT.avatar;
  let cx = 0;
  let line = 0;
  return WORDS.map((w) => {
    const ww = w.length * charW;
    if (cx + ww > innerW) {
      line++;
      cx = 0;
    }
    const o = {
      x: CHAT.left + CHAT.pad + CHAT.avatar + cx,
      w: ww,
      y: CHAT.top + CHAT.pad + line * lineH + lineH / 2,
    };
    cx += ww + space;
    return o;
  });
})();
const CHAT_H = Math.max(...WORD_POS.map((w) => w.y)) - CHAT.top + CHAT.font * 0.66 + CHAT.pad;

const Dot: React.FC<{ i: number; start: number; fade: number }> = ({ i, start, fade }) => {
  const frame = useCurrentFrame();
  const h = OPEN.history.length;
  const pos = (i * WORDS.length) / h;
  const w = WORD_POS[Math.min(WORDS.length - 1, Math.floor(pos))];
  const ox = w.x + (pos % 1) * w.w;
  const oy = w.y;
  const fx = FAN.left + OPEN_GEO.x(i);
  const fy = FAN.top + OPEN_GEO.y(OPEN.history[i]);
  const s = start + i * 0.55;
  const t = interpolate(frame, [s, s + 26], [0, 1], { ...clamp, easing: EASE_IO });
  const show = interpolate(frame, [s, s + 4, fade, fade + 10], [0, 1, 1, 0], clamp);
  const lift = Math.sin(t * Math.PI) * 60;
  return (
    <div
      style={{
        position: "absolute",
        left: ox + (fx - ox) * t - 6,
        top: oy + (fy - oy) * t - 6 - lift,
        width: 12,
        height: 12,
        borderRadius: 999,
        background: t < 0.98 ? C.neon : C.white,
        boxShadow: glow(C.neon, 0.8),
        opacity: show,
      }}
    />
  );
};

const Word: React.FC<{ text: string; k: number; typeAt: number; breakAt: number }> = ({ text, k, typeAt, breakAt }) => {
  const frame = useCurrentFrame();
  const t = typeAt + k * 2;
  const b = breakAt + k * 1.6;
  const typed = interpolate(frame, [t, t + 3], [0, 1], clamp);
  const gone = interpolate(frame, [b, b + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <span
      style={{
        display: "inline-block",
        marginRight: CHAT.font * 0.3,
        opacity: typed * (1 - gone),
        translate: `0 ${gone * -18}px`,
        color: gone > 0.05 ? C.neon : C.white,
      }}
    >
      {text}
    </span>
  );
};

const TABS: { icon: IconName; label: string; t: number }[] = [
  { icon: "sliders", label: "sensor readings", t: 7.4 },
  { icon: "server", label: "server metrics", t: 8.3 },
  { icon: "bolt", label: "energy demand", t: 9.2 },
];

/**
 * The hook: an LLM-style answer streams into a chat bubble, then breaks into
 * dots that fly down onto a chart and become a sensor line — which then runs
 * past "now" into a forecast. A language lab's newest model reads numbers.
 */
export const WordsToNumbers: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const bubble = interpolate(frame, [r(0.5), r(0.9), r(3.6), r(4.8)], [0, 1, 1, 0], { ...clamp, easing: EASE });
  const flip = interpolate(frame, [r(5.4), r(5.9)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      {/* header: who, and what goes in */}
      <div
        style={{
          position: "absolute",
          top: 150,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 26,
        }}
      >
        <Mark name="mistralai" size={64} delay={r(0.55)} />
        <Reveal delay={r(0.8)} y={10}>
          <div
            style={{
              position: "relative",
              height: 60,
              width: 360,
              borderRadius: 999,
              border: `1.5px solid ${flip > 0.5 ? C.neon : C.gray}88`,
              background: C.bgDeep,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 3,
              textTransform: "uppercase",
            }}
          >
            <span
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: C.gray,
                opacity: 1 - flip,
              }}
            >
              input · words
            </span>
            <span
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: C.neon,
                opacity: flip,
                textShadow: textGlow(C.neon, 0.5),
              }}
            >
              input · numbers
            </span>
          </div>
        </Reveal>
      </div>

      {/* the chat bubble */}
      <div
        style={{
          position: "absolute",
          left: CHAT.left,
          top: CHAT.top,
          width: CHAT.width,
          minHeight: CHAT_H,
          borderRadius: 30,
          border: `1px solid rgba(15, 138, 131, ${0.4 * bubble})`,
          boxShadow: `0 30px 80px rgba(0,0,0,${0.5 * bubble})`,
          padding: CHAT.pad,
          paddingLeft: CHAT.pad + CHAT.avatar,
          fontFamily: F.bold,
          fontSize: CHAT.font,
          lineHeight: 1.32,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 30,
            background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
            opacity: bubble,
          }}
        />
        {/* The bubble fades on its own; the words inside break apart on their own clocks. */}
        <div style={{ position: "relative" }}>
          {WORDS.map((w, k) => (
            <Word key={`${w}-${k}`} text={w} k={k} typeAt={r(0.75)} breakAt={r(3.0)} />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            left: CHAT.pad - 6,
            top: CHAT.pad + 4,
            width: 64,
            height: 64,
            borderRadius: 16,
            background: C.bgDeep,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: bubble,
          }}
        >
          <Mark name="mistralai" size={40} />
        </div>
      </div>

      {/* the numbers it reads instead */}
      <div style={{ position: "absolute", left: FAN.left, top: FAN.top }}>
        <ForecastFan
          history={OPEN.history}
          forecast={smooth(OPEN.future, 2)}
          quantiles={7}
          spread={0.13}
          width={FAN.width}
          height={FAN.height}
          delay={r(4.4)}
          drawAt={r(4.5)}
          drawOver={30}
          forecastAt={r(10.3)}
          forecastOver={34}
          fanAt={r(10.7)}
          strokeWidth={4}
        />
      </div>
      {OPEN.history.map((_, i) => (
        <Dot key={i} i={i} start={r(3.3)} fade={r(5.6)} />
      ))}

      {/* the kinds of numbers */}
      <div
        style={{
          position: "absolute",
          top: 244,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 22,
        }}
      >
        {TABS.map((tab) => (
          <Reveal key={tab.label} delay={r(tab.t)} y={12}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 24px",
                borderRadius: 999,
                border: `1px solid ${C.teal}`,
                background: `${C.teal}22`,
                fontFamily: F.regular,
                fontSize: 26,
                color: C.white,
              }}
            >
              <Icon name={tab.icon} size={28} color={C.neon} />
              {tab.label}
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ── WhatItDecides ───────────────────────────────────────────────

const DECIDE: { icon: IconName; title: string; act: string; actIcon: IconName; t: number; seed: number }[] = [
  { icon: "bolt", title: "Power grid", act: "capacity planned", actIcon: "chart", t: 13.3, seed: 11 },
  { icon: "box", title: "Factory", act: "spare parts stocked", actIcon: "layers", t: 15.5, seed: 23 },
  { icon: "server", title: "Cluster", act: "scale up", actIcon: "server", t: 17.7, seed: 37 },
];

const DecideCard: React.FC<{ d: (typeof DECIDE)[number]; at: number }> = ({ d, at }) => {
  const s = makeSeries({ n: 34, seed: d.seed, trend: 0.3, season: 0.16, period: 7, noise: 0.07 });
  const { history, future } = splitAt(s, 23);
  return (
    <Panel delay={at} width={500} padding={34} accent={C.teal}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 14 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: `${C.neon}14`,
            border: `1.5px solid ${C.neon}88`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={d.icon} size={38} color={C.neon} />
        </div>
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{d.title}</span>
      </div>
      <ForecastFan
        history={history}
        forecast={smooth(future, 1)}
        quantiles={5}
        spread={0.16}
        width={432}
        height={240}
        delay={at + 4}
        drawAt={at + 6}
        drawOver={22}
        forecastAt={at + 26}
        forecastOver={18}
        nowLabel=""
        strokeWidth={3}
      />
      <Reveal delay={at + 40} y={10}>
        <div
          style={{
            marginTop: 16,
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "12px 20px",
            borderRadius: 12,
            background: C.bgDeep,
            border: `1px solid ${C.neon}55`,
            fontFamily: F.regular,
            fontSize: 26,
            color: C.white,
          }}
        >
          <Icon name={d.actIcon} size={30} color={C.neon} />
          {d.act}
        </div>
      </Reveal>
    </Panel>
  );
};

/** Three places a forecast quietly turns into a decision. */
export const WhatItDecides: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
        <Kicker delay={r(12.0)}>forecast → decision</Kicker>
        <div style={{ display: "flex", gap: 48, alignItems: "flex-start" }}>
          {DECIDE.map((d) => (
            <DecideCard key={d.title} d={d} at={r(d.t)} />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── TinyOnCpu ───────────────────────────────────────────────────

const LOG_TICKS = ["1M", "10M", "100M", "1B", "10B", "100B", "1T"];
const LOG_W = 1560;
const logX = (v: number) => ((Math.log10(v) - 6) / 6) * LOG_W;

const HardwareTile: React.FC<{ icon: IconName; label: string; ok: boolean; at: number; strikeAt?: number }> = ({
  icon,
  label,
  ok,
  at,
  strikeAt,
}) => {
  const frame = useCurrentFrame();
  const strike = strikeAt === undefined ? 0 : interpolate(frame, [strikeAt, strikeAt + 10], [0, 1], { ...clamp, easing: EASE });
  const a = ok ? C.neon : C.danger;
  return (
    <Panel delay={at} width={300} padding={30} accent={ok ? C.neon : C.gray} active={ok}>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
        <Icon name={icon} size={110} color={ok ? C.neon : C.gray} strokeWidth={1.2} />
        <span style={{ fontFamily: F.bold, fontSize: 34, color: ok ? C.white : C.gray }}>{label}</span>
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 999,
            background: `${a}22`,
            border: `2px solid ${a}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: ok ? 1 : strike,
          }}
        >
          <Icon name={ok ? "check" : "cross"} size={30} color={a} strokeWidth={2.4} />
        </div>
        {!ok ? (
          <div
            style={{
              position: "absolute",
              left: -10,
              right: -10,
              top: 70,
              height: 5,
              borderRadius: 4,
              background: C.danger,
              boxShadow: glow(C.danger, 0.6),
              transformOrigin: "left center",
              scale: `${strike} 1`,
              rotate: "-14deg",
            }}
          />
        ) : null}
      </div>
    </Panel>
  );
};

/** The name, the size, where 209M sits among language models, and the hardware it needs. */
export const TinyOnCpu: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const axis = interpolate(frame, [r(23.9), r(24.5)], [0, 1], { ...clamp, easing: EASE });
  const pin = interpolate(frame, [r(24.2), r(24.7)], [0, 1], { ...clamp, easing: EASE });
  const pinX = logX(209e6);

  return (
    <AbsoluteFill>
      {/* name + size */}
      <div style={{ position: "absolute", left: 170, top: 190, display: "flex", flexDirection: "column", gap: 10 }}>
        <Reveal delay={r(19.3)} y={10}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Mark name="mistralai" size={44} />
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>MISTRAL AI</span>
          </div>
        </Reveal>
        <Reveal delay={r(19.6)} y={18}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 132,
              lineHeight: 1,
              color: C.white,
              textShadow: textGlow(C.neon, 0.7),
            }}
          >
            Timestral
          </div>
        </Reveal>
        <Reveal delay={r(21.4)} y={14}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 14 }}>
            <span style={{ fontFamily: F.bold, fontSize: 120, color: C.neon, textShadow: textGlow(C.neon, 0.9) }}>
              <CountUp to={209} delay={r(21.6)} duration={36} suffix="M" />
            </span>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>
              parameters
              <br />
              largest size
            </span>
          </div>
        </Reveal>
      </div>

      {/* hardware */}
      <div style={{ position: "absolute", right: 170, top: 170, display: "flex", gap: 36 }}>
        <HardwareTile icon="cpu" label="server CPU" ok at={r(26.2)} />
        <HardwareTile icon="gpu" label="GPU" ok={false} at={r(28.4)} strikeAt={r(28.9)} />
      </div>

      {/* where 209M sits */}
      <div style={{ position: "absolute", left: (1920 - LOG_W) / 2, top: 760, width: LOG_W, opacity: axis }}>
        <div
          style={{
            position: "absolute",
            left: logX(1e9),
            width: LOG_W - logX(1e9),
            top: -64,
            height: 50,
            borderRadius: 10,
            background: `repeating-linear-gradient(135deg, ${C.gray}30 0 10px, ${C.gray}10 10px 20px)`,
            border: `1px solid ${C.gray}66`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.gray,
            textTransform: "uppercase",
          }}
        >
          billions and up · LLM territory
        </div>
        <div style={{ height: 3, background: C.teal, width: LOG_W * axis }} />
        {LOG_TICKS.map((t, i) => (
          <div
            key={t}
            style={{
              position: "absolute",
              left: (i / 6) * LOG_W,
              top: 0,
              translate: "-50% 0",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div style={{ width: 2, height: 16, background: C.teal }} />
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{t}</span>
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            left: pinX,
            top: -110,
            translate: `-50% ${(1 - pin) * -16}px`,
            opacity: pin,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <span
            style={{
              padding: "6px 18px",
              borderRadius: 10,
              background: C.bgDeep,
              border: `1.5px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.6),
              fontFamily: F.bold,
              fontSize: 30,
              color: C.neon,
            }}
          >
            209M
          </span>
          <div style={{ width: 3, height: 96, background: C.neon, boxShadow: glow(C.neon, 0.8) }} />
          <div style={{ width: 18, height: 18, borderRadius: 999, background: C.neon, marginTop: -9 }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── ThreeBoards ─────────────────────────────────────────────────

const METRICS = [["GMean MASE", "GMean WQL"], ["GMean MASE", "GMean CRPS"], ["SQL skill score"]];

/** The three public leaderboards; Timestral drops into first on all three, then the crowns. */
export const ThreeBoards: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
        <div style={{ width: 1588, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Kicker delay={r(30.6)}>public forecasting benchmarks</Kicker>
          <Reveal delay={r(40.4)} y={8}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>REPORTED BY</span>
              <Mark name="mistralai" size={40} />
            </div>
          </Reveal>
        </div>
        <Boards
          delay={r(31.0)}
          nameAt={[r(34.6), r(35.3), r(35.9)]}
          leadAt={r(36.9)}
          crownAt={r(40.5)}
          boardWidth={500}
        />
        <div style={{ display: "flex", gap: 44 }}>
          {METRICS.map((m, i) => (
            <div key={i} style={{ width: 500, display: "flex", gap: 12, flexWrap: "wrap" }}>
              {m.map((name, k) => (
                <Reveal key={name} delay={r(41.0) + i * 6 + k * 4} y={10}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 16px",
                      borderRadius: 999,
                      border: `1px solid ${C.neon}88`,
                      background: `${C.neon}14`,
                      fontFamily: F.mono,
                      fontSize: 20,
                      color: C.white,
                    }}
                  >
                    <Icon name="check" size={22} color={C.neon} strokeWidth={2.4} />
                    {name}
                  </div>
                </Reveal>
              ))}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── WhosBehind ──────────────────────────────────────────────────

const RIVALS: { mark?: MarkName; company: string; model: string; t: number }[] = [
  { mark: "google", company: "Google", model: "TimesFM-3", t: 45.3 },
  { company: "Amazon", model: "Chronos-2", t: 46.9 },
  { company: "IBM", model: "Granite-PatchTST-FM-r2", t: 48.7 },
  { company: "Huawei", model: "QiYao-M", t: 49.3 },
  { mark: "alibabadotcom", company: "Alibaba", model: "Lingjiang2.0", t: 49.9 },
  { company: "LG", model: "EXAONE-Forecast", t: 50.7 },
];

const RivalCard: React.FC<{ rv: (typeof RIVALS)[number]; at: number }> = ({ rv, at }) => (
  <Panel delay={at} width={500} padding={28} accent={C.gray}>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ height: 60, display: "flex", alignItems: "center" }}>
        {rv.mark ? (
          <Mark name={rv.mark} size={56} delay={at} />
        ) : (
          <span style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 4, color: C.gray }}>
            {rv.company.toUpperCase()}
          </span>
        )}
      </div>
      <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, whiteSpace: "nowrap" }}>{rv.model}</span>
      {rv.mark ? (
        <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2 }}>
          {rv.company.toUpperCase()}
        </span>
      ) : null}
    </div>
  </Panel>
);

/** The field below it, by name and logo — then one rival's size, read off its own name. */
export const WhosBehind: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const phaseA = interpolate(frame, [r(51.2), r(51.7)], [1, 0], clamp);
  const phaseB = interpolate(frame, [r(51.5), r(52.0)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: phaseA }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          <Reveal delay={r(43.8)} y={-14}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "16px 36px",
                borderRadius: 999,
                background: `${C.neon}1c`,
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.7),
              }}
            >
              <Crown size={46} at={r(43.9)} />
              <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>
                Timestral <span style={{ color: C.neon }}>209M</span>
              </span>
            </div>
          </Reveal>
          <Reveal delay={r(44.1)} y={-8}>
            <div style={{ width: 3, height: 40, background: `linear-gradient(${C.neon}, transparent)` }} />
          </Reveal>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 500px)", gap: 30 }}>
            {RIVALS.map((rv) => (
              <RivalCard key={rv.model} rv={rv} at={r(rv.t)} />
            ))}
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: phaseB }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <ModelName
            size={84}
            accent={C.qwen}
            delay={r(51.6)}
            parts={[{ text: "Toto-2.0-" }, { text: "2.5B", caption: "parameters", at: r(53.9) }]}
          />
          <AreaCompare
            maxSide={360}
            gap={110}
            items={[
              { label: "Toto-2.0-2.5B", value: 2500, display: "2.5B", accent: C.qwen, at: r(55.6) },
              { label: "Timestral", value: 209, display: "209M", accent: C.neon, at: r(56.4) },
            ]}
            ratio={{ label: "≈12×", sub: "on paper", at: r(58.1), color: C.qwen }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── TwoThirds ───────────────────────────────────────────────────

const Block: React.FC<{ at: number; color: string; ghost?: boolean }> = ({ at, color, ghost }) => {
  const frame = useCurrentFrame();
  const g = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 250,
        height: 130,
        borderRadius: 16,
        border: ghost ? `2px dashed ${color}88` : `2px solid ${color}`,
        background: ghost ? "transparent" : `linear-gradient(0deg, ${color}44, ${color}18)`,
        boxShadow: ghost || g < 0.98 ? "none" : glow(color, 0.5),
        transformOrigin: "left center",
        scale: `${g} 1`,
        opacity: g > 0 ? 1 : 0,
      }}
    />
  );
};

/** "Two thirds of the parameters", counted in thirds — then the three crowns turn into questions. */
export const TwoThirds: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const phaseA = interpolate(frame, [r(64.9), r(65.4)], [1, 0], clamp);
  const phaseB = interpolate(frame, [r(65.2), r(65.7)], [0, 1], clamp);
  const rowLabel: React.CSSProperties = {
    width: 430,
    fontFamily: F.bold,
    fontSize: 36,
    whiteSpace: "nowrap",
  };

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: phaseA }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <Reveal delay={r(60.2)} y={10}>
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 20 }}>
              <Mark name="mistralai" size={48} />
              <Kicker delay={r(60.3)}>Mistral&apos;s summary</Kicker>
            </div>
          </Reveal>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Reveal delay={r(61.6)} y={10}>
              <div style={{ ...rowLabel, color: C.gray }}>previous state of the art</div>
            </Reveal>
            {[0, 1, 2].map((k) => (
              <Block key={k} at={r(61.8) + k * 5} color={C.gray} />
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Reveal delay={r(63.3)} y={10}>
              <div style={{ ...rowLabel, color: C.white }}>
                Timestral <span style={{ color: C.neon }}>209M</span>
              </div>
            </Reveal>
            {[0, 1].map((k) => (
              <Block key={k} at={r(63.5) + k * 5} color={C.neon} />
            ))}
            <Block at={r(64.0)} color={C.gray} ghost />
          </div>
          <Reveal delay={r(64.1)} y={10} style={{ alignSelf: "flex-end" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <span style={{ fontFamily: F.bold, fontSize: 80, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>⅔</span>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>OF THE PARAMETERS</span>
            </div>
          </Reveal>
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: phaseB }}>
        <div style={{ display: "flex", gap: 170 }}>
          {["GIFT-Eval", "TIME", "fev-bench"].map((b, i) => (
            <div key={b} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
              <Crown size={190} at={r(65.4) + i * 5} doubtAt={r(68.9) + i * 5} />
              <Reveal delay={r(65.6) + i * 5} y={10}>
                <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{b}</span>
              </Reveal>
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
