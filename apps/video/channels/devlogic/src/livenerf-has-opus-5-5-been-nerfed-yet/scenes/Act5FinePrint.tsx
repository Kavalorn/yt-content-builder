import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { DailyRuns } from "../../shared/DailyRuns";
import { Icon, type IconName } from "../../shared/Icons";
import { IntervalPlot } from "../../shared/IntervalPlot";
import { Logo } from "../../shared/Logo";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ModelTag, OPUS55, RES } from "../components/ModelTag";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Top: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 130 }) => (
  <div style={{ position: "absolute", top, width: "100%", display: "flex", justifyContent: "center" }}>
    {children}
  </div>
);

const useE = (r: (t: number) => number) => {
  const frame = useCurrentFrame();
  return (at: number, d = 12) => interpolate(frame, [r(at), r(at) + d], [0, 1], { ...clamp, easing: EASE });
};

/* ── 4:58 · Claude Code on a Max plan, not the raw API ───────────── */

export const FinePrint: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const e = useE(r);
  const frame = useCurrentFrame();

  const node = (active: boolean): React.CSSProperties => ({
    position: "absolute",
    left: 1000,
    width: 480,
    padding: "28px 34px",
    borderRadius: 22,
    background: active ? `${C.neon}12` : `${C.panel}88`,
    border: `3px solid ${active ? C.neon : `${C.gray}55`}`,
    boxShadow: active ? glow(C.neon, 0.8) : "none",
    display: "flex",
    alignItems: "center",
    gap: 24,
  });

  return (
    <AbsoluteFill>
      <Top>
        <Kicker delay={r(298.4)}>the fine print</Kicker>
      </Top>
      <div style={{ position: "absolute", left: 180, top: 490 }}>
        <ModelTag name="Opus 5.5" size={72} delay={r(300.9)} color={OPUS55} />
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path
          d="M 720 540 C 860 540, 860 350, 1000 350"
          fill="none"
          stroke={C.neon}
          strokeWidth={5}
          opacity={e(302.0)}
        />
        <path
          d="M 720 540 C 860 540, 860 740, 1000 740"
          fill="none"
          stroke={`${C.gray}88`}
          strokeWidth={4}
          strokeDasharray="12 10"
          opacity={e(305.6)}
        />
      </svg>

      <div style={{ ...node(true), top: 270, opacity: e(302.4), translate: `${interpolate(e(302.4), [0, 1], [-20, 0])}px 0px` }}>
        <Logo name="claude" dir={RES} size={70} delay={r(302.4)} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>Claude Code</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>Max subscription</div>
        </div>
        <div
          style={{
            padding: "8px 16px",
            borderRadius: 10,
            background: C.neon,
            fontFamily: F.bold,
            fontSize: 22,
            color: C.bgDeep,
            opacity: e(304.2),
          }}
        >
          MEASURED
        </div>
      </div>

      <div style={{ ...node(false), top: 660, opacity: e(305.7), translate: `${interpolate(e(305.7), [0, 1], [-20, 0])}px 0px` }}>
        <Icon name="server" size={60} color={C.gray} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: F.bold, fontSize: 42, color: C.gray }}>Raw API</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>not in scope</div>
        </div>
        <Icon name="cross" size={40} color={C.danger} />
      </div>

      {/* where the complaints come from */}
      {[
        { x: 1630, y: 210, s: 1 },
        { x: 1760, y: 290, s: 0.8 },
        { x: 1640, y: 390, s: 0.9 },
        { x: 1780, y: 460, s: 0.7 },
      ].map((b, i) => {
        const pop = interpolate(frame, [r(308.3) + i * 5, r(308.3) + i * 5 + 10], [0, 1], { ...clamp, easing: EASE });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: b.x,
              top: b.y,
              width: 90 * b.s,
              height: 70 * b.s,
              borderRadius: `${20 * b.s}px ${20 * b.s}px ${20 * b.s}px 4px`,
              background: `${C.danger}22`,
              border: `2px solid ${C.danger}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: pop,
              scale: `${interpolate(pop, [0, 1], [0.5, 1])}`,
            }}
          >
            <Icon name="chat" size={36 * b.s} color={C.danger} />
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 1600,
          top: 550,
          fontFamily: F.bold,
          fontSize: 26,
          color: C.danger,
          opacity: e(309.2),
          whiteSpace: "nowrap",
        }}
      >
        most nerf complaints
      </div>
    </AbsoluteFill>
  );
};

/* ── 5:11 · it budgets itself in plan terms ──────────────────────── */

const Meter: React.FC<{
  label: string;
  sub: string;
  from: number;
  to: number;
  moveAt: number;
  threshold: number;
  thresholdAt: number;
  delay: number;
}> = ({ label, sub, from, to, moveAt, threshold, thresholdAt, delay }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  const v = interpolate(frame, [moveAt, moveAt + 40], [from, to], { ...clamp, easing: EASE });
  const th = interpolate(frame, [thresholdAt, thresholdAt + 12], [0, 1], { ...clamp, easing: EASE });
  const over = v >= threshold && th > 0.5;
  const fill = over ? C.danger : C.neon;

  return (
    <div style={{ width: 1000, opacity: e, translate: `0px ${interpolate(e, [0, 1], [20, 0])}px` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
        <div>
          <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{label}</span>
          <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginLeft: 16 }}>{sub}</span>
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 34, fontWeight: 700, color: fill }}>{Math.round(v)}%</div>
      </div>
      <div style={{ position: "relative", height: 34, borderRadius: 17, background: C.panel }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            height: 34,
            width: `${v}%`,
            borderRadius: 17,
            background: fill,
            boxShadow: glow(fill, 0.6),
          }}
        />
        <div
          style={{
            position: "absolute",
            left: `${threshold}%`,
            top: -16,
            width: 4,
            height: 66,
            marginLeft: -2,
            background: C.white,
            opacity: th,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: `${threshold}%`,
            top: 58,
            translate: "-50% 0px",
            fontFamily: F.mono,
            fontSize: 22,
            color: C.white,
            whiteSpace: "nowrap",
            opacity: th,
          }}
        >
          skip at {threshold}%
        </div>
      </div>
    </div>
  );
};

export const Budget: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const e = useE(r);
  const frame = useCurrentFrame();
  const retry = r(320.8);
  const spin = interpolate(frame, [retry, retry + 90], [0, 360], clamp);

  return (
    <AbsoluteFill>
      <Top>
        <Kicker delay={r(311.4)}>budgeted in plan terms</Kicker>
      </Top>
      <div
        style={{
          position: "absolute",
          left: 130,
          top: 260,
          width: 1000,
          padding: "46px 60px 70px",
          borderRadius: 26,
          background: `${C.bgDeep}ee`,
          border: `2px solid ${C.teal}88`,
          display: "flex",
          flexDirection: "column",
          gap: 90,
          opacity: e(314.0),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: -50 }}>
          <Icon name="chart" size={32} color={C.gray} />
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>PLAN USAGE</div>
        </div>
        <Meter label="Weekly" sub="all models" from={52} to={77} moveAt={r(316.4)} threshold={75} thresholdAt={r(316.9)} delay={r(314.2)} />
        <Meter label="5-hour" sub="current session" from={24} to={31} moveAt={r(319.0)} threshold={60} thresholdAt={r(319.3)} delay={r(314.6)} />
      </div>

      {/* skip + hourly retry */}
      <div
        style={{
          position: "absolute",
          left: 1420,
          top: 300,
          width: 400,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 30,
        }}
      >
        <div
          style={{
            padding: "16px 30px",
            borderRadius: 14,
            border: `3px solid ${C.danger}`,
            background: `${C.danger}18`,
            fontFamily: F.display,
            fontSize: 44,
            color: C.danger,
            letterSpacing: 3,
            opacity: e(318.4),
            scale: `${interpolate(e(318.4), [0, 1], [1.3, 1])}`,
          }}
        >
          RUN SKIPPED
        </div>
        <div style={{ position: "relative", width: 200, height: 200, opacity: e(320.8) }}>
          <svg width={200} height={200} style={{ position: "absolute", inset: 0, rotate: `${spin}deg` }}>
            <circle cx={100} cy={100} r={88} fill="none" stroke={`${C.teal}55`} strokeWidth={6} />
            <path d="M 100 12 A 88 88 0 0 1 188 100" fill="none" stroke={C.neon} strokeWidth={8} strokeLinecap="round" />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="clock" size={90} color={C.white} strokeWidth={1.6} />
          </div>
        </div>
        <div style={{ textAlign: "center", opacity: e(321.2) }}>
          <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>retry</div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.neon }}>every hour</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── 5:24 · what that budget can and can't see ───────────────────── */

export const Sensitivity: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const e = useE(r);
  const cost = e(324.6, 30);

  return (
    <AbsoluteFill>
      {/* cost */}
      <div style={{ position: "absolute", left: 180, top: 140, width: 1560, opacity: e(324.0) }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginBottom: 20 }}>
          <div style={{ fontFamily: F.display, fontSize: 90, color: C.neon, textShadow: textGlow(C.neon, 1), lineHeight: 1 }}>
            ≈3.6%
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>of the weekly plan · whole schedule</div>
        </div>
        <div style={{ position: "relative", height: 40, borderRadius: 20, background: C.panel, overflow: "hidden" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              height: 40,
              width: `${3.6 * cost}%`,
              background: C.neon,
              boxShadow: glow(C.neon, 1),
            }}
          />
        </div>
      </div>

      {/* sensitivity */}
      <div style={{ position: "absolute", left: 180, top: 460 }}>
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.white, letterSpacing: 3, marginBottom: 10, opacity: e(327.8) }}>
          ACCURACY CHANGE · ONE 10-DAY WINDOW
        </div>
        <IntervalPlot
          rows={[
            {
              label: "A smaller change",
              value: -4,
              accent: C.gray,
              at: r(333.9),
              verdict: "silence ≠ innocence",
              verdictAt: r(334.8),
              verdictColor: C.danger,
            },
          ]}
          min={-12}
          max={12}
          ticks={[-12, -7.5, 0, 7.5, 12]}
          unit="pts"
          band={{ from: -7.5, to: 7.5, label: "under ≈7.5 pts · may go unseen", at: r(330.0) }}
          width={1560}
          rowHeight={150}
          labelWidth={320}
          delay={r(327.8)}
        />
      </div>
    </AbsoluteFill>
  );
};

/* ── 5:37 · launch week is a reference, not ground truth ─────────── */

export const LaunchWeek: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const e = useE(r);
  const frame = useCurrentFrame();
  const split = r(345.91);

  const HAZARDS: { icon: IconName; text: string; at: number }[] = [
    { icon: "server", text: "Brand-new serving stack", at: 342.2 },
    { icon: "gpu", text: "Capacity strain", at: 343.4 },
    { icon: "alert", text: "Launch bugs", at: 344.4 },
  ];

  const verdictCard = (ok: boolean, title: string, at: number) => {
    const v = e(at);
    const color = ok ? C.neon : C.gray;
    return (
      <div
        style={{
          width: 620,
          padding: "44px 40px",
          borderRadius: 24,
          border: `3px solid ${ok ? C.neon : `${C.gray}55`}`,
          background: ok ? `${C.neon}12` : `${C.panel}88`,
          boxShadow: ok ? glow(C.neon, 0.8) : "none",
          display: "flex",
          alignItems: "center",
          gap: 30,
          opacity: v,
          translate: `0px ${interpolate(v, [0, 1], [26, 0])}px`,
        }}
      >
        <div
          style={{
            width: 90,
            height: 90,
            borderRadius: 45,
            background: ok ? C.neon : "transparent",
            border: ok ? "none" : `3px solid ${C.danger}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon name={ok ? "check" : "cross"} size={54} color={ok ? C.bgDeep : C.danger} strokeWidth={3} />
        </div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 50,
            color,
            lineHeight: 1.1,
            textDecoration: ok ? "none" : "line-through",
            textDecorationColor: C.danger,
          }}
        >
          {title}
        </div>
      </div>
    );
  };

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 4}>
        <div style={{ position: "absolute", left: 150, top: 200, display: "flex", flexDirection: "column", gap: 40 }}>
          <DailyRuns
            days={10}
            filled={10}
            fillFrom={r(337.3)}
            fillTo={r(338.3)}
            width={760}
            cellHeight={84}
            delay={r(337.2)}
            phases={[{ from: 1, to: 10, label: "Launch-week baseline", color: C.teal, at: r(337.4) }]}
          />
          <div style={{ display: "flex", gap: 26 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 24px",
                borderRadius: 14,
                border: `2px solid ${C.neon}`,
                fontFamily: F.bold,
                fontSize: 32,
                color: C.neon,
                opacity: e(338.0),
              }}
            >
              <Icon name="check" size={30} color={C.neon} strokeWidth={3} />
              reference
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 24px",
                borderRadius: 14,
                border: `2px solid ${C.gray}55`,
                fontFamily: F.bold,
                fontSize: 32,
                color: C.gray,
                textDecoration: "line-through",
                textDecorationColor: C.danger,
                opacity: e(339.0),
              }}
            >
              ground truth
            </div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 1060, top: 240, display: "flex", flexDirection: "column", gap: 40 }}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 64,
              color: C.white,
              opacity: e(340.3),
            }}
          >
            Worst week<span style={{ color: C.qwen }}>?</span>
          </div>
          <BulletList
            items={HAZARDS.map((h) => ({ text: h.text, icon: <Icon name={h.icon} size={36} color={C.qwen} /> }))}
            delays={HAZARDS.map((h) => r(h.at))}
            accent={C.qwen}
            size={40}
            gap={34}
          />
        </div>
      </Phase>

      <Phase from={split} to={r(352.19) + 10}>
        <Top top={200}>
          <Kicker delay={split}>2025 · quality incidents</Kicker>
        </Top>
        <div
          style={{
            position: "absolute",
            top: 380,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            gap: 60,
            opacity: interpolate(frame, [split, split + 6], [0, 1], clamp),
          }}
        >
          {verdictCard(true, "Infrastructure bugs", 348.3)}
          {verdictCard(false, "Deliberate downgrades", 350.0)}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── 5:52 · both directions, equally loud ────────────────────────── */

export const BothWays: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const e = useE(r);
  const arrows = e(352.6, 24);

  const side = (dir: -1 | 1, label: string, color: string, at: number) => {
    const v = e(at);
    return (
      <div
        style={{
          position: "absolute",
          top: 540,
          left: 960 + dir * 560,
          translate: `-50% -50%`,
          width: 440,
          padding: "36px 30px",
          borderRadius: 24,
          border: `3px solid ${color}`,
          background: `${color}14`,
          boxShadow: glow(color, 0.8),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          opacity: v,
          scale: `${interpolate(v, [0, 1], [0.9, 1])}`,
        }}
      >
        <div style={{ fontFamily: F.display, fontSize: 56, color }}>{label}</div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 22px",
            borderRadius: 12,
            background: color,
            fontFamily: F.bold,
            fontSize: 28,
            color: C.bgDeep,
          }}
        >
          <Icon name="bell" size={28} color={C.bgDeep} strokeWidth={2.4} />
          PUBLISHED
        </div>
      </div>
    );
  };

  return (
    <AbsoluteFill>
      <Top top={160}>
        <Kicker delay={r(352.3)}>change in both directions</Kicker>
      </Top>
      {/* axis */}
      <div
        style={{
          position: "absolute",
          top: 538,
          left: 960 - 330 * arrows,
          width: 660 * arrows,
          height: 5,
          background: `linear-gradient(90deg, ${C.danger}, ${C.gray} 50%, ${C.neon})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 540,
          left: 960,
          translate: "-50% -50%",
          padding: "12px 26px",
          borderRadius: 999,
          background: C.bgDeep,
          border: `2px solid ${C.white}`,
          fontFamily: F.bold,
          fontSize: 28,
          color: C.white,
          opacity: e(352.4),
        }}
      >
        baseline
      </div>
      {side(1, "Improvement", C.neon, 356.2)}
      {side(-1, "Regression", C.danger, 357.8)}
    </AbsoluteFill>
  );
};

/* ── 5:58 · where it stands, and when to ask again ───────────────── */

export const Status: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const e = useE(r);
  const split = r(363.37);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 4}>
        <div style={{ position: "absolute", top: 180, width: "100%", display: "flex", justifyContent: "center" }}>
          <DailyRuns
            days={30}
            filled={6}
            fillFrom={r(359.6)}
            fillTo={r(360.8)}
            startLabel="Sep 24"
            endLabel="Oct 23"
            width={1640}
            cellHeight={84}
            delay={r(358.9)}
            stagger={0.5}
            pins={[{ day: 6, label: "Sep 29", sub: "today", at: r(359.0) }]}
          />
        </div>
        <div style={{ position: "absolute", top: 560, width: "100%", display: "flex", justifyContent: "center", gap: 160 }}>
          {[
            { v: "6 / 30", l: "days in", c: C.neon, at: 360.6 },
            { v: "0", l: "missed", c: C.white, at: 361.9 },
          ].map((s) => (
            <div key={s.l} style={{ textAlign: "center", opacity: e(s.at), translate: `0px ${interpolate(e(s.at), [0, 1], [20, 0])}px` }}>
              <div style={{ fontFamily: F.display, fontSize: 150, color: s.c, textShadow: s.c === C.neon ? textGlow(C.neon, 1) : "none", lineHeight: 1 }}>
                {s.v}
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, marginTop: 10 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </Phase>

      <Phase from={split} to={r(369.97) + 10}>
        <div
          style={{
            position: "absolute",
            top: 170,
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 50,
          }}
        >
          <ModelTag name="Opus 5.5" size={72} delay={split + 4} color={OPUS55} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 34,
              padding: "30px 44px",
              borderRadius: 24,
              background: `${C.bgDeep}ee`,
              border: `2px solid ${C.teal}`,
              opacity: e(363.9),
            }}
          >
            <div style={{ fontFamily: F.display, fontSize: 70, color: C.white }}>Nerfed?</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "16px 30px",
                borderRadius: 14,
                border: `3px solid ${C.neon}`,
                background: `${C.neon}14`,
                opacity: e(365.9),
              }}
            >
              <Icon name="clock" size={44} color={C.neon} />
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>late October</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 50, marginTop: 20 }}>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 90,
                color: C.gray,
                textDecoration: "line-through",
                textDecorationColor: C.danger,
                textDecorationThickness: 8,
                opacity: e(367.9),
              }}
            >
              VIBES
            </div>
            <div style={{ fontFamily: F.display, fontSize: 70, color: C.white, opacity: e(368.3) }}>→</div>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 110,
                color: C.neon,
                textShadow: textGlow(C.neon, 1.2),
                opacity: e(368.6),
                scale: `${interpolate(e(368.6), [0, 1], [1.2, 1])}`,
              }}
            >
              DATA
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
