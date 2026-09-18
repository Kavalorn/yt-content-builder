import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const row: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 28,
};

/**
 * The scale mismatch that the whole video rests on: demos are sampled in
 * seconds, stories are consumed in hours. Shown as area, not as a sentence,
 * because the ratio is the argument.
 */
export const TenSeconds: SceneComponent = () => {
  const frame = useCurrentFrame();
  // Lands on "there is a reason for that" (5.3 s) — before that the frame is
  // only the demo clips, so nothing sits on screen waiting to be animated.
  const grow = interpolate(frame, [off(5.3), off(7.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={off(0.2)}>
        <Kicker delay={0}>The demo problem</Kicker>
        <div style={{ height: 40 }} />
        <div style={{ ...row, justifyContent: "flex-start", gap: 18 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ opacity: 0.55 }}>
              <Waveform
                bars={14}
                width={110}
                height={64}
                color={C.neon}
                seed={`demo-${i}`}
                speed={0.7}
              />
            </div>
          ))}
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 24,
              color: C.gray,
              letterSpacing: 2,
            }}
          >
            10s each
          </div>
        </div>

        <div style={{ height: 70 }} />

        {/* Rendered only once it starts moving. A zero-width box still paints
            its border and glow, which left a static red sliver on screen. */}
        {grow > 0 ? (
          <div
            style={{
              height: 110,
              width: `${grow * 100}%`,
              borderRadius: 10,
              background: `linear-gradient(90deg, ${C.danger}55, ${C.danger}18)`,
              border: `1px solid ${C.danger}66`,
              boxShadow: glow(C.danger, 0.6),
              display: "flex",
              alignItems: "center",
              paddingLeft: 30,
              overflow: "hidden",
            }}
          >
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 46,
                color: C.white,
                opacity: interpolate(grow, [0.3, 0.5], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                whiteSpace: "nowrap",
              }}
            >
              one audiobook · 3 hours
            </span>
          </div>
        ) : (
          <div style={{ height: 110 }} />
        )}
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * Drift over a long take. The bar is the same narration all the way through;
 * only its colour changes, which is exactly how the failure is experienced —
 * nothing breaks, the voice just stops being the same person.
 */
export const ItFallsApart: SceneComponent = () => {
  const frame = useCurrentFrame();
  const play = interpolate(frame, [off(0.6), off(11)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const marks = [
    { at: 0.04, label: "chapter 1", tone: C.neon },
    { at: 0.3, label: "chapter 2", tone: C.neon },
    { at: 0.62, label: "chapter 3", tone: C.danger },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.3)} size={56} align="left">
        The voice does not break. It <Highlight delay={off(1.6)}>drifts</Highlight>.
      </Title>

      <div style={{ height: 64 }} />

      <div style={{ position: "relative", height: 120 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 8,
            background: `linear-gradient(90deg, ${C.neon}33 0%, ${C.neon}2e 45%, ${C.qwen}33 65%, ${C.danger}3a 100%)`,
            border: `1px solid ${C.panel}`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${play * 100}%`,
            width: 2,
            background: C.white,
            boxShadow: glow(C.white, 0.5),
          }}
        />
        {marks.map((m) => (
          <div
            key={m.label}
            style={{
              position: "absolute",
              left: `${m.at * 100}%`,
              top: -34,
              fontFamily: F.mono,
              fontSize: 20,
              color: m.tone,
              opacity: play > m.at ? 1 : 0.25,
            }}
          >
            {m.label}
          </div>
        ))}
      </div>

      <div style={{ height: 44 }} />
      <Reveal delay={off(7.6)}>
        <Sub size={42} color={C.white}>
          minute 40 — a different narrator, in a different room, on a different day
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Three checks. Two pass, and the one that matters does not. */
export const PersonGone: SceneComponent = () => {
  const items = [
    { label: "words", ok: true, at: 0.2 },
    { label: "pronunciation", ok: true, at: 1.4 },
    { label: "the person", ok: false, at: 2.9 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        {items.map((it) => (
          <Reveal
            key={it.label}
            delay={off(it.at)}
            duration={10}
            x={-40}
            y={0}
            style={{ display: "flex", alignItems: "center", gap: 30 }}
          >
            <Icon
              name={it.ok ? "check" : "cross"}
              size={54}
              color={it.ok ? C.neon : C.danger}
            />
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 68,
                color: it.ok ? C.gray : C.white,
                textShadow: it.ok ? "none" : textGlow(C.danger, 1),
              }}
            >
              {it.label}
            </span>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Two benchmarks saturate; the question that matters has no instrument. */
export const WrongThing: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>What gets measured</Kicker>
    <div style={{ height: 46 }} />
    <div style={{ ...row, justifyContent: "flex-start", gap: 40 }}>
      <StatCard value="99%" label="word error rate" accent={C.neon} delay={off(0.9)} />
      <StatCard value="0.94" label="speaker similarity" accent={C.neon} delay={off(1.7)} />
      <StatCard
        value={<span style={{ color: C.danger }}>—</span>}
        label="does the story land"
        accent={C.danger}
        delay={off(3.4)}
      />
    </div>
    <div style={{ height: 56 }} />
    <Reveal delay={off(4.4)}>
      <Sub size={42} color={C.white}>
        Almost every comparison you have watched scores the first two.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The teaser: a repository card that exists, then does not. */
export const MicrosoftTease: SceneComponent = () => {
  const frame = useCurrentFrame();
  const removed = frame > off(6.9);
  const enter = useEnter(off(1.2), 12);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          width: 980,
          padding: 46,
          borderRadius: 16,
          background: C.panelSoft,
          border: `1px solid ${removed ? C.danger : C.neon}55`,
          boxShadow: glow(removed ? C.danger : C.neon, 0.7),
          opacity: enter,
          transform: `translateY(${(1 - enter) * 26}px)`,
        }}
      >
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 26,
            color: C.gray,
            marginBottom: 22,
          }}
        >
          github.com / microsoft / VibeVoice
        </div>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 74,
            color: C.white,
            textDecoration: removed ? "line-through" : "none",
            textDecorationColor: C.danger,
            opacity: removed ? 0.45 : 1,
          }}
        >
          90 minutes · one unbroken take
        </div>
        {removed ? (
          <div
            style={{
              marginTop: 26,
              fontFamily: F.bold,
              fontSize: 40,
              color: C.danger,
              textShadow: textGlow(C.danger, 1),
            }}
          >
            code removed by the authors
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** The map promised in the intro: what each memory tier actually unlocks. */
export const NotAList: SceneComponent = () => {
  const tiers = [
    { gb: "4 GB", what: "cloning and voice design", at: 3.4, tone: C.neon },
    { gb: "8 GB", what: "emotion control", at: 5.0, tone: C.neon },
    { gb: "12 GB", what: "editing an existing take", at: 6.6, tone: C.neon },
    { gb: "16 GB+", what: "comfort, not capability", at: 8.2, tone: C.gray },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Title delay={off(0.4)} size={60} align="left">
        Not a list. A <Highlight delay={off(1.5)}>map</Highlight>.
      </Title>
      <div style={{ height: 56 }} />
      {tiers.map((t) => (
        <Reveal
          key={t.gb}
          delay={off(t.at)}
          duration={11}
          x={-30}
          y={0}
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 40,
            marginBottom: 26,
          }}
        >
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 46,
              color: t.tone,
              width: 170,
              textShadow: t.tone === C.neon ? textGlow(C.neon, 0.7) : "none",
            }}
          >
            {t.gb}
          </span>
          <span style={{ fontFamily: F.regular, fontSize: 40, color: C.white }}>
            {t.what}
          </span>
        </Reveal>
      ))}
    </AbsoluteFill>
  );
};

/** What running locally removes. Each item is a cost that stops existing. */
export const YourMachine: SceneComponent = () => {
  const gone = ["API keys", "per-character billing", "your manuscript, uploaded"];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <Reveal delay={off(0.2)}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Icon name="cpu" size={64} color={C.neon} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 66,
              color: C.white,
              textShadow: textGlow(C.neon, 0.8),
            }}
          >
            Everything here runs on your machine
          </span>
        </div>
      </Reveal>

      <div style={{ display: "flex", gap: 34 }}>
        {gone.map((g, i) => (
          <Reveal
            key={g}
            delay={off(2.6 + i * 1.1)}
            duration={10}
            y={18}
            style={{ display: "flex", alignItems: "center", gap: 14, opacity: 0.85 }}
          >
            <Icon name="cross" size={30} color={C.danger} />
            <span
              style={{
                fontFamily: F.regular,
                fontSize: 32,
                color: C.gray,
                textDecoration: "line-through",
                textDecorationColor: `${C.danger}99`,
              }}
            >
              {g}
            </span>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};
