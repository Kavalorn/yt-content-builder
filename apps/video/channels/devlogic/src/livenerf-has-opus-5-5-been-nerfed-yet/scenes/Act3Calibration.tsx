import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Icon } from "../../shared/Icons";
import { IntervalPlot } from "../../shared/IntervalPlot";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { DailyTrace, noisy } from "../components/DailyTrace";
import { EffortDial } from "../components/EffortDial";
import { ModelTag, OPUS5, OPUS55 } from "../components/ModelTag";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Top: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 140 }) => (
  <div style={{ position: "absolute", top, width: "100%", display: "flex", justifyContent: "center" }}>
    {children}
  </div>
);

/* ── 2:35 · prove it can see a nerf: plant one ──────────────────── */

export const FakeNerf: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const planted = interpolate(frame, [r(161.1), r(161.6)], [0, 1], { ...clamp, easing: EASE });
  const rerun = r(164.6);

  return (
    <AbsoluteFill>
      <Top>
        <Kicker delay={r(156.0)}>calibration</Kicker>
      </Top>
      <div
        style={{
          position: "absolute",
          top: 230,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 30,
          opacity: interpolate(frame, [r(158.2), r(158.8)], [0, 1], clamp),
        }}
      >
        <div style={{ fontFamily: F.display, fontSize: 84, color: C.white }}>Can it see a nerf</div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 84,
            color: C.danger,
            textShadow: textGlow(C.danger, 0.8),
            opacity: planted,
          }}
        >
          we planted?
        </div>
      </div>

      <div style={{ position: "absolute", top: 440, width: "100%", display: "flex", justifyContent: "center" }}>
        <EffortDial
          label="thinking effort"
          delay={r(162.6)}
          steps={[
            { at: r(163.4), to: 1 },
            { at: r(164.0), to: 0 },
          ]}
          width={1200}
        />
      </div>

      {/* the panel, run again */}
      <div
        style={{
          position: "absolute",
          top: 760,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 30,
          opacity: interpolate(frame, [rerun, rerun + 10], [0, 1], clamp),
        }}
      >
        <Icon name="repeat" size={44} color={C.neon} />
        <div style={{ display: "flex", gap: 5 }}>
          {Array.from({ length: 78 }, (_, i) => {
            const on = interpolate(frame, [rerun + 4 + i * 0.5, rerun + 8 + i * 0.5], [0, 1], clamp);
            return (
              <div
                key={i}
                style={{
                  width: 12,
                  height: 44,
                  borderRadius: 3,
                  background: on > 0.5 ? C.neon : `${C.gray}44`,
                  boxShadow: on > 0.5 ? glow(C.neon, 0.3) : "none",
                }}
              />
            );
          })}
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>78 × again</div>
      </div>
    </AbsoluteFill>
  );
};

/* ── 2:46 · low and medium effort: tokens vs accuracy ────────────── */

export const EffortResults: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = (at: number) => interpolate(frame, [r(at), r(at) + 12], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 180, top: 130, width: 1560 }}>
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.neon, letterSpacing: 3, opacity: head(166.5), marginBottom: 26 }}>
          OUTPUT TOKENS
        </div>
        <BarCompare
          items={[
            { label: "High · baseline", value: 100, display: "100%", accent: C.teal },
            { label: "Low", value: 38, display: "−62%", accent: C.neon },
            { label: "Medium", value: 75, display: "−25%", accent: C.neon },
          ]}
          max={100}
          delays={[r(166.5), r(168.0), r(174.3)]}
          width={1560}
          barHeight={38}
        />
      </div>
      <div style={{ position: "absolute", left: 180, top: 560, width: 1560 }}>
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.white, letterSpacing: 3, opacity: head(170.0), marginBottom: 6 }}>
          ACCURACY CHANGE
        </div>
        <IntervalPlot
          rows={[
            { label: "Low", value: -8, display: "≈ −8", accent: C.danger, at: r(170.3) },
            {
              label: "Medium",
              value: -4,
              ci: 3.6,
              display: "≈ −4",
              accent: C.qwen,
              at: r(176.3),
              verdict: "error bar ≈ the drop",
              verdictAt: r(178.3),
              verdictColor: C.qwen,
            },
          ]}
          min={-14}
          max={6}
          ticks={[-12, -8, -4, 0, 4]}
          unit="pts"
          zeroLabel="baseline"
          width={1560}
          rowHeight={110}
          labelWidth={300}
          delay={r(170.0)}
        />
      </div>
    </AbsoluteFill>
  );
};

/* ── 3:00 · length tells before the score can ────────────────────── */

const LENGTH = noisy(24, 0.8, 0.035, "ln-len", { at: 12, drop: 0.46 });
const SCORE = noisy(24, 0.6, 0.15, "ln-score", { at: 12, drop: 0.08 });

export const LengthTells: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sig = (at: number) => interpolate(frame, [r(at), r(at) + 12], [0, 1], { ...clamp, easing: EASE });

  const readout = (e: number, big: string, small: string, color: string) => (
    <div style={{ opacity: e, translate: `${interpolate(e, [0, 1], [-16, 0])}px 0px` }}>
      <div style={{ fontFamily: F.display, fontSize: 76, color, textShadow: color === C.neon ? textGlow(C.neon, 1) : "none", lineHeight: 1 }}>
        {big}
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 8 }}>{small}</div>
    </div>
  );

  return (
    <AbsoluteFill>
      <Top top={120}>
        <Kicker delay={r(180.8)}>the key insight</Kicker>
      </Top>
      <div style={{ position: "absolute", left: 170, top: 260 }}>
        <DailyTrace
          values={LENGTH}
          width={1180}
          height={210}
          color={C.neon}
          drawAt={r(184.3)}
          drawDuration={24}
          label="answer length"
          marker={{ day: 11.5, label: "thinks less", at: r(182.6) }}
        />
      </div>
      <div style={{ position: "absolute", left: 1420, top: 330 }}>{readout(sig(185.2), "obvious", "step, no noise", C.neon)}</div>

      <div style={{ position: "absolute", left: 170, top: 600 }}>
        <DailyTrace
          values={SCORE}
          width={1180}
          height={210}
          color={C.gray}
          drawAt={r(186.1)}
          drawDuration={24}
          label="score"
          labelColor={C.white}
          marker={{ day: 11.5, at: r(182.6) }}
        />
      </div>
      <div style={{ position: "absolute", left: 1420, top: 660 }}>{readout(sig(187.2), "buried", "inside the noise", C.gray)}</div>

      <div
        style={{
          position: "absolute",
          bottom: 100,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          gap: 30,
        }}
      >
        {[
          { n: "Signal 1", t: "accuracy", on: false, at: 188.5 },
          { n: "Signal 2", t: "output tokens", on: true, at: 189.3 },
        ].map((s) => {
          const e = sig(s.at);
          return (
            <div
              key={s.n}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "14px 28px",
                borderRadius: 14,
                border: `2px solid ${s.on ? C.neon : `${C.gray}66`}`,
                background: s.on ? `${C.neon}16` : `${C.panel}aa`,
                boxShadow: s.on ? glow(C.neon, 0.8) : "none",
                opacity: e,
                translate: `0px ${interpolate(e, [0, 1], [16, 0])}px`,
              }}
            >
              {s.on ? <Icon name="eye" size={32} color={C.neon} /> : null}
              <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{s.n}</span>
              <span style={{ fontFamily: F.bold, fontSize: 32, color: s.on ? C.neon : C.white }}>{s.t}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ── 3:12 · the swap test: Opus 5 in place of Opus 5.5 ───────────── */

export const OpusFive: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ask = interpolate(frame, [r(196.6), r(197.0)], [0, 1], clamp);
  const no = interpolate(frame, [r(198.75), r(199.1)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Top top={120}>
        <Kicker delay={r(192.6)} accent={C.qwen}>
          the uncomfortable test
        </Kicker>
      </Top>
      <div
        style={{
          position: "absolute",
          top: 210,
          width: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 110,
        }}
      >
        <ModelTag name="Opus 5.5" sub="current" size={60} stack delay={r(193.4)} color={OPUS55} />
        <div style={{ position: "relative", width: 140, height: 140, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              position: "absolute",
              fontFamily: F.display,
              fontSize: 120,
              color: C.white,
              opacity: ask * (1 - no),
            }}
          >
            ?
          </div>
          <div
            style={{
              position: "absolute",
              fontFamily: F.display,
              fontSize: 120,
              color: C.qwen,
              opacity: no,
              scale: `${interpolate(no, [0, 1], [1.4, 1])}`,
            }}
          >
            ≈
          </div>
        </div>
        <ModelTag name="Opus 5" sub="previous" size={60} stack delay={r(195.5)} color={OPUS5} />
      </div>

      <div style={{ position: "absolute", left: 170, top: 580 }}>
        <IntervalPlot
          rows={[
            {
              label: "Opus 5 vs 5.5",
              sub: "accuracy",
              value: -3.8,
              ci: 6.3,
              display: "−3.8 ± 6.3",
              accent: C.qwen,
              at: r(199.7),
              verdict: "not distinguishable at 99%",
              verdictAt: r(203.1),
            },
          ]}
          min={-12}
          max={6}
          ticks={[-12, -8, -4, 0, 4]}
          unit="pts"
          zeroLabel="no difference"
          width={1580}
          rowHeight={170}
          labelWidth={330}
          delay={r(199.4)}
        />
      </div>
    </AbsoluteFill>
  );
};

/* ── 3:26 · a blind spot, printed at the top of the page ─────────── */

export const Honesty: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const e = (at: number) => interpolate(frame, [r(at), r(at) + 12], [0, 1], { ...clamp, easing: EASE });
  const glowOn = interpolate(frame, [r(214.0), r(214.5)], [0, 1], clamp);

  const line = (w: number, key: number) => (
    <div key={key} style={{ width: `${w}%`, height: 12, borderRadius: 6, background: `${C.gray}33` }} />
  );

  return (
    <AbsoluteFill>
      {/* the swap you can't see */}
      <div style={{ position: "absolute", left: 120, top: 200, width: 700, display: "flex", flexDirection: "column", gap: 34 }}>
        <div style={{ opacity: e(206.1) }}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, marginBottom: 14 }}>LABEL ON THE BOX</div>
          <ModelTag name="Opus 5.5" size={52} delay={r(206.1)} color={OPUS55} />
        </div>
        <div
          style={{
            padding: "26px 30px",
            borderRadius: 18,
            border: `2px dashed ${C.qwen}`,
            background: `${C.qwen}10`,
            opacity: e(208.2),
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.qwen, letterSpacing: 2, marginBottom: 14 }}>ACTUALLY SERVED</div>
          <ModelTag name="Opus 5" size={52} delay={r(208.2)} color={OPUS5} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: e(210.0) }}>
          <div
            style={{
              width: 70,
              height: 70,
              borderRadius: 35,
              border: `2px solid ${C.gray}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="bell" size={36} color={C.gray} />
          </div>
          <div>
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>LiveNerf</div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>might stay silent</div>
          </div>
        </div>
      </div>

      {/* the project page */}
      <div
        style={{
          position: "absolute",
          left: 900,
          top: 170,
          width: 900,
          borderRadius: 22,
          background: `${C.bgDeep}f2`,
          border: `2px solid ${C.teal}88`,
          overflow: "hidden",
          opacity: e(211.7),
          translate: `0px ${interpolate(e(211.7), [0, 1], [30, 0])}px`,
        }}
      >
        <div style={{ padding: "16px 24px", background: `${C.panel}aa`, fontFamily: F.mono, fontSize: 22, color: C.gray, display: "flex", gap: 12, alignItems: "center" }}>
          <Icon name="file" size={24} color={C.gray} />
          livenerf / README.md
        </div>
        <div style={{ padding: 40, display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontFamily: F.display, fontSize: 56, color: C.white }}>LiveNerf</div>
          <div
            style={{
              padding: "24px 26px",
              borderRadius: 14,
              borderLeft: `6px solid ${C.qwen}`,
              background: `${C.qwen}14`,
              boxShadow: glowOn > 0.5 ? glow(C.qwen, 1) : "none",
              display: "flex",
              gap: 20,
              alignItems: "center",
              opacity: e(212.4),
            }}
          >
            <Icon name="alert" size={44} color={C.qwen} />
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>Known blind spot</div>
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 6 }}>same-family swap → may go unseen</div>
            </div>
          </div>
          {[92, 80, 86, 60, 88, 72].map((w, i) => line(w, i))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── 3:35 · subscribe ─────────────────────────────────────────────── */

export const Subscribe: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
        <Kicker delay={r(216.0)}>data, not vibes</Kicker>
        <SubscribeCard delay={r(216.2)} pressAt={r(219.6)} />
      </div>
    </AbsoluteFill>
  );
};
