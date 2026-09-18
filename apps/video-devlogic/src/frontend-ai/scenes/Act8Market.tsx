import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Logo } from "../../shared/Logo";
import { ChipRow } from "../../shared/Chip";
import { SourceFrame } from "../../shared/SourceFrame";
import { CountUp, StatCard } from "../../shared/Stat";
import { Sub } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** One dot per posting; the entry-level share lights up. */
export const Postings: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const cols = 62;
  const rows = 18;
  const total = cols * rows;
  const lit = interpolate(frame, [at(13.0), at(16.0)], [0, 0.207], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill
      name="Postings"
      style={{ alignItems: "center", justifyContent: "center", gap: 42 }}
    >
      <Sub delay={at(5.9)} size={28}>
        6,235 active frontend job postings · June 2026
      </Sub>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 6,
          width: 1480,
        }}
      >
        {Array.from({ length: total }, (_, i) => {
          // Deterministic scatter. Modular arithmetic here produced visible
          // diagonal banding, which read as a pattern rather than a sample.
          const h = Math.sin(i * 91.7 + 12.9) * 43758.5453;
          const on = h - Math.floor(h) < lit;
          return (
            <div
              key={i}
              style={{
                aspectRatio: "1 / 1",
                borderRadius: 3,
                background: on ? C.neon : "#232B33",
                boxShadow: on ? `0 0 7px ${C.neon}88` : undefined,
                opacity: interpolate(frame, [at(6.4), at(7.4)], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            />
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 90, alignItems: "flex-start" }}>
        <StatCard
          delay={at(13.0)}
          accent={C.neon}
          size={104}
          label="of frontend openings are entry-level"
          value={<CountUp to={20.7} decimals={1} suffix="%" delay={at(13.0)} duration={36} />}
        />
        <StatCard
          delay={at(17.6)}
          accent={C.white}
          size={104}
          label="highest entry share of any tracked discipline"
          value="1 in 5"
        />
      </div>

    </AbsoluteFill>
  );
};

/** The seven-fold gap between practice and hiring language. */
export const SkillGap: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="SkillGap"
      style={{ alignItems: "center", justifyContent: "center", gap: 50 }}
    >
      <BarCompare
        width={1320}
        barHeight={78}
        delay={at(0.6)}
        stagger={40}
        max={100}
        items={[
          { label: "developers who use AI daily", value: 84, display: "84%", accent: C.neon },
          { label: "postings that require AI skills", value: 12.7, display: "12.7%", accent: C.ai },
        ]}
      />
      <SourceFrame
        src="resources/yt-video-2/charts/interviewstack-2026-ai-adoption-overview.png"
        source="InterviewStack · 791 of 6,235 postings name generative AI"
        accent={C.ai}
        width={1020}
        height={330}
        delay={at(9.6)}
      />
    </AbsoluteFill>
  );
};

/**
 * The chart that carries the video's thesis: AI skills are not an entry
 * ticket, they are a seniority signal.
 */
export const Stratification: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const levels = [
    { k: "entry", v: 0.7, d: 5.8 },
    { k: "junior", v: 13.6, d: 6.6 },
    { k: "mid", v: 13.3, d: 7.4 },
    { k: "senior", v: 16.1, d: 8.3 },
    { k: "staff", v: 18, d: 10.0 },
  ];

  return (
    <AbsoluteFill
      name="Stratification"
      style={{ alignItems: "center", justifyContent: "center", gap: 46 }}
    >
      <Sub delay={at(0.4)} size={28}>
        share of postings requiring generative-AI skills, by seniority
      </Sub>

      <div style={{ display: "flex", gap: 46, alignItems: "flex-end", height: 380 }}>
        {levels.map((l) => {
          const h = interpolate(frame, [at(l.d), at(l.d + 1.1)], [0, (l.v / 18) * 340], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const top = l.k === "staff" || l.k === "senior";
          const c = top ? C.neon : C.ai;
          return (
            <div
              key={l.k}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 40,
                  color: c,
                  textShadow: textGlow(c, 0.9),
                  opacity: interpolate(frame, [at(l.d), at(l.d + 0.6)], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                {l.v}%
              </div>
              <div
                style={{
                  width: 190,
                  height: Math.max(3, h),
                  borderRadius: 10,
                  background: `${c}26`,
                  border: `1px solid ${c}77`,
                  boxShadow: glow(c, 0.6),
                }}
              />
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 21,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                  color: C.gray,
                }}
              >
                {l.k}
              </div>
            </div>
          );
        })}
      </div>

      <SourceFrame
        src="resources/yt-video-2/charts/interviewstack-2026-seniority-ai-adoption.png"
        source="InterviewStack · AI-skill demand by seniority"
        accent={C.neon}
        width={980}
        height={300}
        delay={at(12.2)}
      />
    </AbsoluteFill>
  );
};

/** AI is also creating frontend work, not only taking it. */
export const AiAgents: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="AiAgents"
      style={{ alignItems: "center", justifyContent: "center", gap: 46 }}
    >
      <SourceFrame
        src="resources/yt-video-2/charts/interviewstack-2026-ai-skill-demand.png"
        source="InterviewStack · 6,235 frontend postings · June 2026"
        accent={C.neon}
        width={980}
        height={430}
        delay={at(0.4)}
      />

      <ChipRow
        accent={C.neon}
        size={30}
        delay={at(6.2)}
        stagger={14}
        items={["chat interfaces", "streaming responses", "retrieval search", "LLM components"]}
      />

    </AbsoluteFill>
  );
};

/** The premium for declaring what a thing actually is. */
export const TypeScriptPay: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="TypeScriptPay"
      style={{ alignItems: "center", justifyContent: "center", gap: 54 }}
    >
      {/* Same discipline, same job title — one keyword between them. */}
      <div style={{ display: "flex", gap: 90, alignItems: "flex-start" }}>
        {[
          {
            logo: "typescript",
            v: 147200,
            c: C.neon,
            l: "US median · postings asking for TypeScript",
            d: 2.6,
          },
          {
            logo: "javascript",
            v: 120000,
            c: C.gray,
            l: "US median · plain JavaScript",
            d: 7.4,
          },
        ].map((x) => (
          <div
            key={x.logo}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}
          >
            <Logo name={x.logo} size={96} delay={at(x.d)} />
            <StatCard
              delay={at(x.d)}
              accent={x.c}
              size={104}
              label={x.l}
              value={<CountUp to={x.v} prefix="$" delay={at(x.d)} duration={46} group />}
            />
          </div>
        ))}
      </div>

      <SourceFrame
        src="resources/yt-video-2/charts/interviewstack-2026-salary-delta-ai.png"
        source="InterviewStack · salary delta by skill"
        accent={C.neon}
        width={1000}
        height={300}
        delay={at(12.2)}
      />
    </AbsoluteFill>
  );
};

/** The split, named. */
export const Split: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="Split"
      style={{ alignItems: "center", justifyContent: "center", gap: 44 }}
    >
      <Sub delay={at(0.9)} size={32}>
        not frontend versus no frontend
      </Sub>
      <div style={{ display: "flex", gap: 34 }}>
        {[
          { k: "implementation", c: C.ai, d: 3.0 },
          { k: "ownership", c: C.neon, d: 3.6 },
        ].map((s) => (
          <div
            key={s.k}
            style={{
              padding: "40px 70px",
              borderRadius: 18,
              background: `${s.c}12`,
              border: `1px solid ${s.c}55`,
              boxShadow: glow(s.c, 0.7),
              fontFamily: F.bold,
              fontSize: 66,
              color: s.c,
              opacity: interpolate(
                frame,
                [at(s.d), at(s.d + 0.6)],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
              ),
            }}
          >
            {s.k}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** The macro numbers, labelled honestly — see FACT-CHECK.md §3. */
export const BLS: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="BLS"
      style={{ alignItems: "center", justifyContent: "center", gap: 50 }}
    >
      <Sub delay={at(0.3)} size={26}>
        US Bureau of Labor Statistics · projected employment growth, 2024–2034
      </Sub>

      <div style={{ display: "flex", gap: 110 }}>
        <StatCard
          delay={at(4.2)}
          accent={C.neon}
          size={128}
          label="software developers, QA and testers"
          value={<CountUp to={15} prefix="+" suffix="%" delay={at(4.2)} duration={30} />}
        />
        <StatCard
          delay={at(9.8)}
          accent={C.neon}
          size={128}
          label="web developers and digital designers"
          value={<CountUp to={7} prefix="+" suffix="%" delay={at(9.8)} duration={26} />}
        />
      </div>

    </AbsoluteFill>
  );
};
