import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChatUI } from "../../shared/ChatUI";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { BrandInline, BrandTile, type BrandId } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ── 76.67 · The paper ────────────────────────────────────────────
export const TheStudy: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const t = interpolate(frame, [r(83.67), r(83.67) + 12], [0, 1], { ...clamp, easing: EASE });
  const sting = interpolate(frame, [r(85.0), r(85.0) + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={r(77.0)} y={30}>
        <div
          style={{
            width: 1620,
            height: 760,
            boxSizing: "border-box",
            padding: "64px 84px",
            borderRadius: 30,
            background: "linear-gradient(170deg, rgba(42,50,58,0.95), rgba(14,17,21,0.95))",
            border: `2px solid ${C.panel}`,
            boxShadow: "0 40px 100px rgba(0,0,0,0.55)",
            display: "flex",
            flexDirection: "column",
            gap: 40,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Kicker delay={r(77.6)}>IMDEA Networks · Spain</Kicker>
            <Reveal delay={r(78.2)}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>
                <Icon name="file" size={30} color={C.gray} />
                RESEARCH PAPER
              </div>
            </Reveal>
          </div>

          <div style={{ position: "relative", height: 300 }}>
            {/* placeholder title bars until the voice reads it */}
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", gap: 34, justifyContent: "center", opacity: 1 - t }}>
              {[92, 70].map((w, i) => (
                <div key={i} style={{ height: 70, width: `${w}%`, borderRadius: 14, background: `${C.gray}26` }} />
              ))}
            </div>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 10,
                opacity: t,
                translate: `0px ${(1 - t) * 20}px`,
                fontFamily: F.bold,
                fontSize: 92,
                lineHeight: 1.05,
                whiteSpace: "nowrap",
                color: C.white,
              }}
            >
              <div>Prompt Like a Butterfly,</div>
              <div style={{ color: sting > 0.5 ? C.danger : C.white, textShadow: textGlow(C.danger, sting) }}>
                Sting Like a Tracker
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: "auto" }}>
            {[100, 96, 88, 60].map((w, i) => (
              <div key={i} style={{ height: 14, width: `${w}%`, borderRadius: 7, background: `${C.gray}22` }} />
            ))}
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

// ── 86.93 · The nine ─────────────────────────────────────────────
const NINE: { id: BrandId; at: number }[] = [
  { id: "chatgpt", at: 87.6 },
  { id: "claude", at: 88.3 },
  { id: "gemini", at: 88.9 },
  { id: "copilot", at: 89.6 },
  { id: "grok", at: 90.3 },
  { id: "deepseek", at: 90.9 },
  { id: "perplexity", at: 91.6 },
  { id: "lechat", at: 92.5 },
  { id: "metaai", at: 93.7 },
];

export const NineApps: SceneComponent = ({ start }) => {
  const r = rel(start);
  const row = (items: typeof NINE) => (
    <div style={{ display: "flex", justifyContent: "center", gap: 0 }}>
      {items.map((b) => (
        <div key={b.id} style={{ width: 320, display: "flex", justifyContent: "center" }}>
          <BrandTile id={b.id} size={140} nameSize={40} delay={r(b.at)} />
        </div>
      ))}
    </div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      {row(NINE.slice(0, 5))}
      {row(NINE.slice(5))}
      <Reveal delay={r(94.6)}>
        <div style={{ display: "flex", gap: 22 }}>
          {[
            { icon: "clock", label: "May 2026" },
            { icon: "globe", label: "Web" },
            { icon: "phone", label: "Android" },
          ].map((c) => (
            <div
              key={c.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 28px",
                borderRadius: 999,
                border: `2px solid ${C.teal}`,
                fontFamily: F.bold,
                fontSize: 30,
                color: C.white,
              }}
            >
              <Icon name={c.icon} size={32} color={C.neon} />
              {c.label}
            </div>
          ))}
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

// ── 96.65 · 124 domains → 44 companies → 34 in ads ───────────────
const DotGrid: React.FC<{
  n: number;
  cols: number;
  size: number;
  gap: number;
  at: number;
  over: number;
  red?: number;
  redAt?: number;
}> = ({ n, cols, size, gap, at, over, red = 0, redAt = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap }}>
      {Array.from({ length: n }).map((_, i) => {
        const a = at + (over * i) / n;
        const e = interpolate(frame, [a, a + 6], [0, 1], clamp);
        const isRed = i < red && frame >= redAt + (i * 18) / Math.max(1, red);
        return (
          <div
            key={i}
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
              background: isRed ? C.danger : C.neon,
              boxShadow: isRed ? glow(C.danger, 0.5) : `0 0 8px ${C.neon}55`,
              opacity: e * (isRed ? 1 : 0.85),
            }}
          />
        );
      })}
    </div>
  );
};

export const Domains: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const arrow = (at: number) => (
    <div style={{ width: 90, height: 4, position: "relative" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          height: 4,
          width: `${interpolate(frame, [at, at + 14], [0, 100], { ...clamp, easing: EASE_IO })}%`,
          background: C.gray,
        }}
      />
    </div>
  );
  const label = (value: React.ReactNode, text: string, at: number, color: string) => (
    <Reveal delay={at}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <div style={{ fontFamily: F.bold, fontSize: 110, lineHeight: 1, color, textShadow: textGlow(color, 1) }}>{value}</div>
        <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{text}</div>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44, width: 500 }}>
          <DotGrid n={124} cols={14} size={22} gap={12} at={r(97.3)} over={40} />
          {label(<CountUp to={124} delay={r(97.3)} duration={40} />, "outside domains", r(97.3), C.neon)}
        </div>
        {arrow(r(100.6))}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44, width: 480 }}>
          <DotGrid n={44} cols={8} size={38} gap={16} at={r(100.9)} over={24} red={34} redAt={r(103.4)} />
          {label("44", "companies", r(100.9), C.neon)}
        </div>
        {arrow(r(103.2))}
        <div style={{ width: 400 }}>
          {label("34", "in ads & tracking", r(103.4), C.danger)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 106.47 · A page, or the conversation ─────────────────────────
const Pips: React.FC<{ total: number; lit: number; at: number; label: string }> = ({ total, lit, at, label }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
      <div style={{ width: 380, fontFamily: F.bold, fontSize: 44, color: C.white, textAlign: "right" }}>{label}</div>
      <div style={{ display: "flex", gap: 18 }}>
        {Array.from({ length: total }).map((_, i) => {
          const on = i < lit && frame >= at + i * 4;
          const e = interpolate(frame, [at - 16 + i * 2, at - 6 + i * 2], [0, 1], clamp);
          return (
            <div
              key={i}
              style={{
                width: 70,
                height: 70,
                borderRadius: 18,
                border: `3px solid ${on ? C.danger : C.panel}`,
                background: on ? `${C.danger}33` : "transparent",
                boxShadow: on ? glow(C.danger, 0.7) : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: e,
              }}
            >
              <Icon name="chat" size={36} color={on ? C.danger : C.gray} />
            </div>
          );
        })}
      </div>
      <div style={{ width: 200, opacity: frame >= at ? 1 : 0 }}>
        <span style={{ fontFamily: F.bold, fontSize: 72, color: C.danger, textShadow: textGlow(C.danger, 1) }}>{lit}</span>
        <span style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}> / {total}</span>
      </div>
    </div>
  );
};

const LeakPanel: React.FC<{
  title: string;
  icon: IconName;
  at: number;
  sendAt: number;
  accent: string;
  children: React.ReactNode;
  cargo: React.ReactNode;
}> = ({ title, icon, at, sendAt, accent, children, cargo }) => {
  const frame = useCurrentFrame();
  const send = interpolate(frame, [sendAt, sendAt + 26], [0, 1], { ...clamp, easing: EASE_IO });
  const recv = interpolate(frame, [sendAt + 20, sendAt + 30], [0, 1], clamp);
  // The cargo stops at the tracker's door and stays there: delivered.
  return (
    <Reveal delay={at}>
      <div
        style={{
          width: 800,
          height: 680,
          boxSizing: "border-box",
          padding: 44,
          borderRadius: 28,
          background: "rgba(14,17,21,0.9)",
          border: `2px solid ${C.panel}`,
          display: "flex",
          flexDirection: "column",
          gap: 30,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.bold, fontSize: 42, color: C.white }}>
          <Icon name={icon} size={46} color={accent} />
          {title}
        </div>
        <div style={{ height: 250 }}>{children}</div>
        <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: "50%",
              translate: `${send * 200}px -50%`,
              opacity: send > 0 ? 1 : 0,
            }}
          >
            {cargo}
          </div>
          <div
            style={{
              marginLeft: "auto",
              width: 190,
              height: 190,
              borderRadius: 95,
              border: `3px solid ${C.danger}`,
              background: `${C.danger}${recv > 0.5 ? "22" : "0a"}`,
              boxShadow: glow(C.danger, recv),
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            <Icon name="eye" size={70} color={C.danger} />
            <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: C.danger }}>TRACKER</div>
          </div>
        </div>
      </div>
    </Reveal>
  );
};

export const WhatTheySee: SceneComponent = ({ start }) => {
  const r = rel(start);
  const bar = (w: number) => <div style={{ height: 16, width: `${w}%`, borderRadius: 8, background: `${C.gray}40` }} />;
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(117.69)}>
        <div style={{ display: "flex", gap: 60 }}>
          <LeakPanel
            title="A website"
            icon="globe"
            at={r(106.6)}
            sendAt={r(112.4)}
            accent={C.gray}
            cargo={
              <div style={{ padding: "14px 24px", borderRadius: 14, background: C.panel, fontFamily: F.mono, fontSize: 30, color: C.white }}>
                /running-shoes
              </div>
            }
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div style={{ padding: "14px 22px", borderRadius: 14, background: C.panel, fontFamily: F.mono, fontSize: 28, color: C.gray }}>
                shop.example/running-shoes
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ height: 130, borderRadius: 14, background: `${C.gray}1f` }} />
                ))}
              </div>
            </div>
          </LeakPanel>
          <LeakPanel
            title="A chatbot"
            icon="chat"
            at={r(109.0)}
            sendAt={r(115.4)}
            accent={C.neon}
            cargo={
              <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 14, borderRadius: 14, background: `${C.danger}22`, border: `2px solid ${C.danger}` }}>
                {[180, 140, 200].map((w, i) => (
                  <div key={i} style={{ height: 14, width: w, borderRadius: 7, background: C.white, opacity: 0.8 }} />
                ))}
              </div>
            }
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ alignSelf: "flex-end", width: "70%", padding: 20, borderRadius: 18, background: C.panel, display: "flex", flexDirection: "column", gap: 12 }}>
                {bar(95)}
                {bar(60)}
              </div>
              <div style={{ width: "86%", display: "flex", flexDirection: "column", gap: 12, padding: "4px 6px" }}>
                {bar(100)}
                {bar(90)}
                {bar(72)}
              </div>
            </div>
          </LeakPanel>
        </div>
      </Phase>

      <Phase from={r(117.69)} to={r(124.25) + 20}>
        <div style={{ display: "flex", flexDirection: "column", gap: 70, alignItems: "flex-start" }}>
          <Kicker delay={r(117.8)} accent={C.danger}>Chat content → third parties</Kicker>
          <Pips total={9} lit={6} at={r(118.6)} label="Websites" />
          <Pips total={8} lit={3} at={r(120.6)} label="Android apps" />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 124.25 · What leaks, and the sneakiest piece ─────────────────
const PIECES: { icon: IconName; label: string; at: number }[] = [
  { icon: "link", label: "Chat links", at: 124.25 },
  { icon: "fingerprint", label: "Chat IDs", at: 124.99 },
  { icon: "chat", label: "Prompts", at: 126.07 },
  { icon: "image", label: "Screenshots", at: 126.55 },
];

export const MORTGAGE_TITLE = "85K NYC Salary, 280-350K Mortgage";

/** A span of the title with a bracket under it naming what it gives away. */
const Seg: React.FC<{ text: string; label: string; at: number }> = ({ text, label, at }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <span style={{ position: "relative", display: "inline-block", color: e > 0.5 ? C.danger : C.white }}>
      {text}
      <span
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "100%",
          marginTop: 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          opacity: e,
          translate: `0px ${(1 - e) * 14}px`,
        }}
      >
        <span
          style={{
            width: "100%",
            height: 22,
            borderLeft: `4px solid ${C.danger}`,
            borderRight: `4px solid ${C.danger}`,
            borderBottom: `4px solid ${C.danger}`,
            borderRadius: "0 0 10px 10px",
            boxSizing: "border-box",
          }}
        />
        <span style={{ fontSize: 46, whiteSpace: "nowrap", textShadow: textGlow(C.danger, 0.8) }}>{label}</span>
      </span>
    </span>
  );
};

export const LeakedPieces: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const squeeze = interpolate(frame, [r(129.6), r(130.6)], [0, 1], { ...clamp, easing: EASE_IO });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(127.89)}>
        <div style={{ display: "flex", gap: 40 }}>
          {PIECES.map((p) => (
            <Reveal key={p.label} delay={r(p.at)} y={24}>
              <div
                style={{
                  width: 360,
                  height: 380,
                  borderRadius: 30,
                  background: "rgba(14,17,21,0.9)",
                  border: `3px solid ${C.danger}`,
                  boxShadow: glow(C.danger, 0.6),
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 34,
                }}
              >
                <Icon name={p.icon} size={130} color={C.danger} strokeWidth={1.4} />
                <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{p.label}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </Phase>

      {/* many words in, one line out */}
      <Phase from={r(127.89)} to={r(133.33)}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <Reveal delay={r(128.0)}>
            <div
              style={{
                width: 620,
                padding: 40,
                boxSizing: "border-box",
                borderRadius: 26,
                background: C.panel,
                display: "flex",
                flexDirection: "column",
                gap: 18,
                opacity: 1 - squeeze * 0.5,
              }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.gray }}>YOUR WORDS</div>
              {[100, 94, 98, 86, 92, 70, 96, 58].map((w, i) => (
                <div key={i} style={{ height: 16, width: `${w}%`, borderRadius: 8, background: `${C.white}55` }} />
              ))}
            </div>
          </Reveal>
          <Reveal delay={r(129.2)} x={-20} y={0}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <Icon name="sparkle" size={64} color={C.neon} />
              <div style={{ width: 150, height: 4, background: C.neon, boxShadow: glow(C.neon, 1) }} />
            </div>
          </Reveal>
          <div
            style={{
              width: 560,
              padding: "30px 36px",
              boxSizing: "border-box",
              borderRadius: 22,
              border: `3px solid ${C.neon}`,
              background: `${C.neon}18`,
              boxShadow: glow(C.neon, squeeze),
              display: "flex",
              flexDirection: "column",
              gap: 14,
              opacity: squeeze,
              translate: `${(1 - squeeze) * -30}px 0px`,
            }}
          >
            <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.neon }}>TITLE · YOUR INTENT</div>
            <div style={{ height: 22, width: "80%", borderRadius: 11, background: C.white }} />
          </div>
        </div>
      </Phase>

      <Phase from={r(133.33)} to={r(142.85)}>
        <ChatUI
          brand="Grok"
          titles={["Weekend trip ideas", "Pasta for two"]}
          draft="How big a mortgage can I afford on my salary?"
          draftAt={r(133.6)}
          sendAt={r(135.7)}
          messages={[
            { role: "user", text: "How big a mortgage can I afford on my salary?", at: r(135.7) },
            { role: "assistant", lines: 6, at: r(136.3) },
          ]}
          newTitle={MORTGAGE_TITLE}
          titleAt={r(137.4)}
          cps={20}
          width={1600}
          height={800}
          sidebar={560}
          delay={r(133.4)}
        />
      </Phase>

      <Phase from={r(142.85)} to={r(147.11) + 20}>
        <div
          style={{
            padding: "50px 70px 160px",
            borderRadius: 30,
            background: "rgba(14,17,21,0.92)",
            border: `3px solid ${C.neon}`,
            boxShadow: glow(C.neon, 1),
            fontFamily: F.bold,
            fontSize: 78,
            color: C.white,
            whiteSpace: "nowrap",
          }}
        >
          <Seg text="85K" label="income" at={r(143.0)} /> <Seg text="NYC" label="city" at={r(143.6)} /> Salary,{" "}
          <Seg text="280-350K" label="budget" at={r(144.4)} /> Mortgage
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 147.11 · Titles to Google, IDs to Datadog ────────────────────
const FlowRow: React.FC<{
  from: React.ReactNode;
  cargo: React.ReactNode;
  to: React.ReactNode;
  at: number;
}> = ({ from, cargo, to, at }) => {
  const frame = useCurrentFrame();
  const line = interpolate(frame, [at + 8, at + 26], [0, 1], { ...clamp, easing: EASE_IO });
  const e = interpolate(frame, [at + 22, at + 34], [0, 1], { ...clamp, easing: EASE });
  return (
    <Reveal delay={at}>
      <div style={{ position: "relative", width: 1640, height: 150, display: "flex", alignItems: "center" }}>
        <div style={{ position: "absolute", left: 380, right: 440, top: "50%", height: 4, background: C.panel }} />
        <div
          style={{
            position: "absolute",
            left: 380,
            top: "50%",
            height: 4,
            width: `${line * (1640 - 380 - 440)}px`,
            background: C.danger,
            boxShadow: glow(C.danger, 0.6),
          }}
        />
        <div style={{ width: 380, display: "flex", alignItems: "center", gap: 16 }}>{from}</div>
        <div style={{ position: "absolute", left: 790, top: "50%", translate: "-50% -50%", opacity: e }}>{cargo}</div>
        <div
          style={{
            marginLeft: "auto",
            width: 440,
            boxSizing: "border-box",
            padding: "22px 28px",
            borderRadius: 20,
            border: `3px solid ${C.danger}`,
            background: "rgba(14,17,21,0.94)",
            boxShadow: glow(C.danger, e * 0.6),
          }}
        >
          {to}
        </div>
      </div>
    </Reveal>
  );
};

const Cargo: React.FC<{ icon: IconName; label: string; value: string }> = ({ icon, label, value }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 14,
      padding: "14px 24px",
      borderRadius: 16,
      background: C.bgDeep,
      border: `2px solid ${C.danger}`,
      whiteSpace: "nowrap",
    }}
  >
    <Icon name={icon} size={32} color={C.danger} strokeWidth={2} />
    <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>{label}</span>
    <span style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>{value}</span>
  </div>
);

export const TitlesAndIds: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const rebuild = interpolate(frame, [r(156.2), r(156.2) + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <FlowRow
        at={r(147.2)}
        from={<BrandTile id="gemini" size={70} nameSize={28} />}
        cargo={<Cargo icon="chat" label="SENDS" value="chat titles" />}
        to={<BrandInline id="google" size={50} nameSize={32} label="Google Analytics" />}
      />
      <FlowRow
        at={r(151.0)}
        from={
          <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
            <BrandTile id="chatgpt" size={70} nameSize={28} />
            <BrandTile id="claude" size={70} nameSize={28} />
          </div>
        }
        cargo={<Cargo icon="fingerprint" label="CHAT ID" value="6f3a9c…e21" />}
        to={<BrandInline id="datadog" size={50} nameSize={32} label="Datadog" />}
      />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          marginTop: 10,
          padding: "22px 40px",
          borderRadius: 20,
          border: `3px solid ${rebuild > 0.5 ? C.danger : C.panel}`,
          background: "rgba(14,17,21,0.94)",
          boxShadow: glow(C.danger, rebuild),
          opacity: interpolate(frame, [r(155.2), r(155.2) + 12], [0, 1], clamp),
          fontFamily: F.mono,
          fontSize: 44,
          whiteSpace: "nowrap",
        }}
      >
        <Icon name="link" size={50} color={C.danger} strokeWidth={2} />
        <span style={{ color: C.gray, opacity: rebuild }}>chatgpt.com/c/</span>
        <span style={{ color: C.white, translate: `${(1 - rebuild) * -60}px 0px` }}>6f3a9c…e21</span>
      </div>
    </AbsoluteFill>
  );
};
