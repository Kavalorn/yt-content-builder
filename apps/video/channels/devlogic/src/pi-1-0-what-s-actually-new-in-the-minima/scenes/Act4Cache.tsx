import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AgentTui } from "../../shared/AgentTui";
import { CacheTTL } from "../../shared/CacheTTL";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { ResendLadder } from "../../shared/ResendLadder";
import { Reveal } from "../../shared/Reveal";
import { Transcript } from "../../shared/Transcript";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FeatureLog } from "../components/FeatureLog";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const VIOLET = C.minimax;

/* ── Prompt cache ───────────────────────────────────────────────── */

const PROMPT: { label: string; w: number; t: number; cached: boolean }[] = [
  { label: "Instructions", w: 320, t: 224.9, cached: true },
  { label: "Tool list", w: 400, t: 226.0, cached: true },
  { label: "Long history", w: 600, t: 227.0, cached: true },
  { label: "New turn", w: 180, t: 223.4, cached: false },
];

const PriceBar: React.FC<{ label: string; share: number; display: string; color: string; at: number }> = ({ label, share, display, color, at }) => {
  const frame = useCurrentFrame();
  const g = interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: Math.min(1, g * 3) }}>
      <span style={{ width: 200, fontFamily: F.bold, fontSize: 34, color: C.white }}>{label}</span>
      <div style={{ width: 1000, height: 54, borderRadius: 10, background: `${C.bgDeep}cc`, border: `1px solid ${C.gray}33`, position: "relative" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 1000 * share,
            borderRadius: 10,
            background: `linear-gradient(90deg, ${color}cc, ${color}66)`,
            boxShadow: glow(color, 0.4),
            transform: `scaleX(${g})`,
            transformOrigin: "left",
          }}
        />
      </div>
      <span style={{ fontFamily: F.display, fontSize: 52, color, width: 140 }}>{display}</span>
    </div>
  );
};

export const PromptCache: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bracket = interpolate(frame, [r(224.4), r(224.4) + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 56 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Logo name="anthropic" dir="yt-video-44" plate size={110} delay={r(218.79)} label="Anthropic" />
        <Logo name="claude" dir="yt-video-44" size={110} delay={r(218.79) + 4} label="Claude" />
        <Reveal delay={r(219.2)} y={18}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginLeft: 20 }}>
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 4 }}>NEW IN 1.0</span>
            <span style={{ fontFamily: F.display, fontSize: 92, color: C.white, textShadow: textGlow(C.neon, 0.5) }}>Cache warming</span>
          </div>
        </Reveal>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", gap: 10, opacity: bracket }}>
          <div style={{ width: 320 + 400 + 600 + 20, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon }}>stays the same · cacheable</span>
            <div
              style={{
                width: "100%",
                height: 14,
                borderLeft: `2px solid ${C.neon}`,
                borderRight: `2px solid ${C.neon}`,
                borderTop: `2px solid ${C.neon}`,
                transform: `scaleX(${bracket})`,
              }}
            />
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {PROMPT.map((b) => {
            const e = interpolate(frame, [r(b.t), r(b.t) + 12], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={b.label}
                style={{
                  width: b.w,
                  height: 110,
                  borderRadius: 12,
                  border: `1px solid ${b.cached ? C.neon : C.gray}`,
                  background: b.cached ? `${C.neon}1e` : `${C.gray}1a`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: 32,
                  color: b.cached ? C.white : C.gray,
                  opacity: e,
                  translate: `0px ${(1 - e) * 24}px`,
                }}
              >
                {b.label}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <Reveal delay={r(228.27)} y={10}>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>INPUT PRICE · ANTHROPIC</span>
        </Reveal>
        <PriceBar label="Fresh" share={1} display="1×" color={C.qwen} at={r(228.4)} />
        <PriceBar label="Cached" share={0.1} display="0.1×" color={C.neon} at={r(229.0)} />
      </div>
    </AbsoluteFill>
  );
};

/* ── Goes cold ──────────────────────────────────────────────────── */

export const GoesCold: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 80 }}>
      <Kicker delay={r(232.6)}>the cache has a clock</Kicker>
      <CacheTTL
        span={20}
        ttl={5}
        turns={[0.4, 3, 6, 15, 17.6]}
        warms={[9.5, 13]}
        warmAt={r(239.5)}
        drawAt={r(232.9)}
        drawDuration={r(238.7) - r(232.9)}
        ticks={["0", "5 min", "10 min", "15 min", "20 min"]}
        ttlLabel="TTL · 5 min"
        width={1640}
      />
    </AbsoluteFill>
  );
};

/* ── Resend ─────────────────────────────────────────────────────── */

const Effect: React.FC<{ icon: IconName; label: string; at: number }> = ({ icon, label, at }) => (
  <Reveal delay={at} y={14}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "12px 26px",
        borderRadius: 999,
        border: `1px solid ${C.neon}`,
        background: `${C.neon}14`,
        fontFamily: F.bold,
        fontSize: 32,
        color: C.white,
      }}
    >
      <Icon name={icon} size={34} color={C.neon} />
      {label}
      <span style={{ color: C.neon }}>↓</span>
    </div>
  </Reveal>
);

export const Resend: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 36 }}>
      <Kicker delay={r(243.8)}>an agent · turn after turn</Kicker>
      <ResendLadder
        blocks={[
          { label: "Instructions", size: 2 },
          { label: "Tool list", size: 3 },
        ]}
        history={{ label: "History", per: 1 }}
        fresh={{ label: "New turn", size: 1 }}
        steps={7}
        stepAt={r(244.3)}
        stepEvery={11}
        cachedAt={r(247.4)}
        cacheRate={0.1}
        cachedLabel="warm cache"
        meterLabel="billed"
        width={1640}
        height={600}
        delay={r(243.8)}
      />
      <div style={{ display: "flex", gap: 30 }}>
        <Effect icon="dollar" label="the bill" at={r(248.6)} />
        <Effect icon="clock" label="the wait" at={r(249.4)} />
      </div>
    </AbsoluteFill>
  );
};

/* ── Mid-conversation system messages ───────────────────────────── */

const Note: React.FC<{ at: number; icon: IconName; title: string; accent: string; strikeAt?: number }> = ({ at, icon, title, accent, strikeAt }) => {
  const frame = useCurrentFrame();
  const strike = strikeAt === undefined ? 0 : interpolate(frame, [strikeAt, strikeAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <Reveal delay={at} y={18}>
      <div
        style={{
          position: "relative",
          width: 470,
          padding: "22px 26px",
          borderRadius: 16,
          border: `1px solid ${accent}${strike > 0.5 ? "44" : "aa"}`,
          background: `${accent}10`,
          display: "flex",
          alignItems: "center",
          gap: 18,
          opacity: 1 - strike * 0.45,
        }}
      >
        <Icon name={icon} size={40} color={accent} />
        <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{title}</span>
        <div
          style={{
            position: "absolute",
            left: 18,
            right: 18,
            top: "50%",
            height: 4,
            background: C.danger,
            transform: `scaleX(${strike})`,
            transformOrigin: "left",
          }}
        />
      </div>
    </Reveal>
  );
};

export const MidConversation: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Kicker delay={r(251.2)}>mid-conversation system messages</Kicker>
      <div style={{ display: "flex", gap: 50, alignItems: "center" }}>
        <Transcript
          title="session · transcript"
          width={1140}
          rowHeight={80}
          delay={r(251.4)}
          highlight={[4]}
          highlightAt={r(262.07)}
          rows={[
            { role: "system", text: "System prompt · tools: read, edit, bash", pinned: true, at: r(253.5) },
            { role: "user", text: "Refactor the auth module", at: r(254.2) },
            { role: "assistant", text: "Reading 4 files…", at: r(254.8) },
            { role: "tool", text: "edit src/auth.ts", at: r(255.4) },
            { role: "system", text: "Instructions updated · tool added: deploy", tag: "turn 4", at: r(258.3) },
            { role: "assistant", text: "Tests pass. Deploying to staging…", at: r(263.2) },
            { role: "tool", text: "deploy --staging", at: r(263.8) },
          ]}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <Note at={r(253.4)} icon="lock" title="Fixed at start" accent={C.gray} strikeAt={r(257.7)} />
          <Note at={r(257.9)} icon="sliders" title="Changes mid-task" accent={C.neon} />
          <Note at={r(260.0)} icon="file" title="Transcript-aware" accent={C.neon} />
          <Note at={r(265.4)} icon="download" title="+ deferred tools" accent={C.neon} />
          <Note at={r(268.6)} icon="check" title="No restart" accent={C.neon} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── New TUI ────────────────────────────────────────────────────── */

const Tag: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => (
  <Reveal delay={at} y={12}>
    <span
      style={{
        fontFamily: F.bold,
        fontSize: 30,
        color: C.bg,
        background: C.neon,
        padding: "8px 22px",
        borderRadius: 10,
        boxShadow: glow(C.neon, 0.6),
      }}
    >
      {children}
    </span>
  </Reveal>
);

export const NewTui: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 30, paddingTop: 40 }}>
      <div style={{ display: "flex", gap: 24, height: 54 }}>
        <Tag at={r(272.4)}>new theme</Tag>
        <Tag at={r(274.7)}>full-screen · on by default</Tag>
      </div>
      <AgentTui
        title="pi"
        model="claude"
        status="~/project · main"
        delay={r(271.4)}
        themeAt={r(272.4)}
        fullAt={r(274.7)}
        width={1600}
        height={830}
        lines={[
          { kind: "user", text: "add retry logic to the fetcher" },
          { kind: "agent", text: "Reading src/fetch.ts" },
          { kind: "tool", text: "edit src/fetch.ts   +14 −3" },
          { kind: "agent", text: "Done. Retries with backoff, capped at 3." },
        ]}
      />
    </AbsoluteFill>
  );
};

/* ── Seven, tested ──────────────────────────────────────────────── */

export const SevenTested: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const q = interpolate(frame, [r(279.4), r(279.4) + 12], [0, 1], { ...clamp, easing: EASE });
  const outAt = r(286.37);
  const out = interpolate(frame, [outAt, outAt + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 80 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: q, translate: `0px ${(1 - q) * 14}px` }}>
          <Icon name="target" size={40} color={C.qwen} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>earns its complexity?</span>
        </div>
        <FeatureLog
          shownAt={2}
          stagger={2}
          litAt={Array.from({ length: 7 }, () => 0)}
          checkAt={r(279.9)}
          checkEvery={6}
          dimAt={r(282.89)}
          width={1080}
          rowHeight={84}
        />
      </div>
      <div
        style={{
          width: 460,
          height: 420,
          borderRadius: 24,
          border: `3px dashed ${VIOLET}`,
          background: `${VIOLET}10`,
          boxShadow: glow(VIOLET, 0.6 * out),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
          opacity: out,
          translate: `0px ${(1 - out) * 30}px`,
        }}
      >
        <span style={{ fontFamily: F.display, fontSize: 200, lineHeight: 1, color: VIOLET, textShadow: textGlow(VIOLET, 0.8) }}>?</span>
        <span style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 28, color: C.white, letterSpacing: 2 }}>
          <Icon name="cross" size={30} color={VIOLET} />
          NOT IN PI
        </span>
      </div>
    </AbsoluteFill>
  );
};
