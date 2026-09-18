import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { BulletList } from "../../shared/BulletList";
import { ChapterCard } from "../../shared/ChapterCard";
import { FeatureCard } from "../../shared/FeatureCard";
import { Beat } from "../../shared/Scene";
import { SourceFrame } from "../../shared/SourceFrame";
import { CountUp, StatCard } from "../../shared/Stat";
import { Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Act opener. The concession is the whole point of this act, so it is
 * labelled honestly rather than hedged. */
export const Steelman: SceneComponent = () => {
  const at = off;
  const cut = at(5.6);

  return (
    <AbsoluteFill name="Steelman">
      <Beat from={0} duration={cut}>
        <ChapterCard
          index="01"
          kicker="the honest part"
          title="The best case against me"
          subtitle="Every argument, without softening"
          accent={C.ai}
        />
      </Beat>
      <Beat from={cut} duration={at(9.02) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 26 }}
        >
          <Title delay={0} size={96}>
            AI genuinely took work.
          </Title>
          <Sub delay={14} size={38} color={C.gray}>
            Not “might take”. Took.
          </Sub>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/** Adoption is real and enormous — shown with the survey's own chart so the
 * concession is verifiable, not rhetorical. */
export const Adoption: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="Adoption"
      style={{
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 70,
        padding: "0 110px",
      }}
    >
      <SourceFrame
        src="resources/yt-video-2/charts/so2025-ai-usage.png"
        source="Stack Overflow Developer Survey 2025"
        accent={C.ai}
        width={860}
        height={430}
        plate={false}
        delay={at(0.3)}
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
          <Logo name="stackoverflow" size={54} delay={at(0.3)} />
          <Logo name="githubcopilot" size={54} delay={at(11.6)} />
        </div>
        <StatCard
          delay={at(4.6)}
          accent={C.ai}
          size={88}
          align="flex-start"
          label="use AI tools, or plan to"
          value={<CountUp to={84} suffix="%" delay={at(4.6)} duration={30} />}
        />
        <StatCard
          delay={at(8.1)}
          accent={C.ai}
          size={88}
          align="flex-start"
          label="of professionals, every single day"
          value={<CountUp to={51} suffix="%" delay={at(8.1)} duration={30} />}
        />
        <StatCard
          delay={at(11.6)}
          accent={C.ai}
          size={88}
          align="flex-start"
          label="of the Fortune 100 on GitHub Copilot"
          value={<CountUp to={90} suffix="%" delay={at(11.6)} duration={26} />}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The productivity gain is real. Deliberately rendered in the *engineer* neon,
 * not the machine blue — granting the strongest version of the opposing case is
 * what buys credibility for the four acts that follow.
 */
export const Productivity: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="Productivity"
      style={{ alignItems: "center", justifyContent: "center", gap: 54 }}
    >
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: C.gray,
        }}
      >
        22,000 developers · 4,000+ teams · two years of telemetry
      </div>

      <SourceFrame
        src="resources/yt-video-2/charts/faros-2026-ten-takeaways.webp"
        source="Faros AI Engineering Report 2026"
        accent={C.neon}
        plate={false}
        width={1080}
        height={330}
        delay={at(2.8)}
      />

      <div style={{ display: "flex", gap: 44 }}>
        <FeatureCard
          delay={at(9.0)}
          accent={C.neon}
          active
          width={560}
          title="Epics completed per developer"
          value={<CountUp to={66} prefix="+" suffix="%" delay={at(9.0)} duration={34} />}
          sub="This is not a rounding error"
        />
        <FeatureCard
          delay={at(12.7)}
          accent={C.neon}
          active
          width={560}
          title="Task throughput"
          value={<CountUp to={33.7} prefix="+" suffix="%" decimals={1} delay={at(12.7)} duration={30} />}
          sub="That’s a different job"
        />
      </div>
    </AbsoluteFill>
  );
};

/** The part that is genuinely bad news, stated without spin. */
export const Juniors: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const drop = interpolate(frame, [at(1.6), at(4.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      name="Juniors"
      style={{ alignItems: "center", justifyContent: "center", gap: 54 }}
    >
      <Title delay={at(0.2)} size={82}>
        Junior hiring is down.
      </Title>

      {/* entry-level postings, 2023 → now */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 90, height: 300 }}>
        {[
          { label: "2023", h: 1, c: C.gray },
          { label: "now", h: 0.55, c: C.danger },
        ].map((b, i) => (
          <div
            key={b.label}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}
          >
            <div
              style={{
                width: 190,
                height: 300 * (i === 0 ? 1 : 1 - (1 - b.h) * drop),
                borderRadius: 12,
                background: `${b.c}22`,
                border: `1px solid ${b.c}66`,
                boxShadow: glow(b.c, 0.5),
              }}
            />
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: b.c,
              }}
            >
              {b.label}
            </div>
          </div>
        ))}
      </div>

    </AbsoluteFill>
  );
};

/**
 * The pipeline AI took, shown as the actual tools rather than a list of
 * sentences: design file in, markup out. Each stage drains to grey as the
 * narration names it, and the arrow between them turns into the machine blue.
 */
export const WhatAiTook: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const stages = [
    { logo: "figma", label: "design file", d: 4.6 },
    { logo: "html5", label: "markup", d: 6.7 },
    { logo: "react", label: "components", d: 8.0 },
  ];

  return (
    <AbsoluteFill
      name="WhatAiTook"
      style={{ alignItems: "center", justifyContent: "center", gap: 56 }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 46 }}>
        {stages.map((s, i) => {
          const mute = interpolate(frame, [at(s.d), at(s.d + 1.0)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <React.Fragment key={s.logo}>
              {i > 0 ? (
                <div
                  style={{
                    width: 66,
                    height: 3,
                    borderRadius: 3,
                    background: C.ai,
                    boxShadow: glow(C.ai, 0.8),
                    opacity: interpolate(
                      frame,
                      [at(s.d - 0.5), at(s.d)],
                      [0, 1],
                      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                    ),
                  }}
                />
              ) : null}
              <Logo
                name={s.logo}
                size={150}
                delay={at(1.0 + i * 0.7)}
                label={s.label}
                mute={mute}
              />
            </React.Fragment>
          );
        })}
      </div>

      {/* what came out the other end: a generic marketing page */}
      <div
        style={{
          width: 460,
          height: 150,
          borderRadius: 12,
          background: "#0F172A",
          border: "1px solid rgba(255,255,255,0.08)",
          padding: 18,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          opacity: interpolate(frame, [at(8.9), at(9.6)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <div
          style={{
            width: "62%",
            height: 14,
            borderRadius: 3,
            background: `linear-gradient(90deg, ${C.ai}, #8B5CF6)`,
          }}
        />
        <div style={{ width: "42%", height: 8, borderRadius: 3, background: "#26303C" }} />
        <div
          style={{ width: 86, height: 26, borderRadius: 6, background: C.ai, marginTop: 6 }}
        />
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: 92,
                height: 40,
                borderRadius: 6,
                background: "#131C28",
                border: "1px solid #26303C",
              }}
            />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Concede the claim outright — the pivot depends on it. */
export const Concede: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="Concede"
      style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
    >
      <Sub delay={at(0.2)} size={40} color={C.gray}>
        “AI can generate a user interface faster than you can”
      </Sub>
      <Title delay={at(4.7)} size={132} accent={C.ai}>
        It’s over.
      </Title>
      <Sub delay={at(5.6)} size={36} color={C.white}>
        Concede it and move on.
      </Sub>
    </AbsoluteFill>
  );
};

/** The turn: every one of those facts measures production, and nothing else. */
export const WhatItDoesnt: SceneComponent = () => {
  const at = off;
  const cut = at(13.4);

  return (
    <AbsoluteFill name="WhatItDoesnt">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 46 }}
        >
          <Title delay={at(2.0)} size={58} accent={C.ai}>
            All of it measures one thing: producing code.
          </Title>
          <BulletList
            accent={C.neon}
            size={40}
            delays={[at(4.6), at(7.3), at(9.5), at(11.0)]}
            items={[
              "Should this code exist?",
              "Does it survive real users?",
              "Is it legal to ship?",
              "Can anyone maintain it in six months?",
            ]}
          />
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(26.9) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 30 }}
        >
          <Title delay={at(13.6) - cut} size={64}>
            It measures the cheapest part of the job
          </Title>
          <Title delay={at(16.4) - cut} size={64} accent={C.danger}>
            and assumes the rest came free.
          </Title>
          <Sub delay={at(22.6) - cut} size={40} color={C.white}>
            It didn’t.
          </Sub>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};
