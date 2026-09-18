import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { LineChart } from "../../shared/LineChart";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Beat } from "../../shared/Scene";
import { SourceFrame } from "../../shared/SourceFrame";
import { CountUp, StatCard } from "../../shared/Stat";
import { Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * Act opener. No headline — the voice-over says "somebody has to fix all of
 * this", so putting that on screen would just be a subtitle. Instead the
 * screen shows *who was measured*, which the audio never states.
 */
export const WhoFixes: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  const cohort = [
    { v: "22,000", k: "developers" },
    { v: "4,000+", k: "teams" },
    { v: "2 years", k: "of telemetry" },
  ];

  return (
    <AbsoluteFill
      name="WhoFixes"
      style={{ alignItems: "center", justifyContent: "center", gap: 60 }}
    >
      <div style={{ display: "flex", gap: 70 }}>
        {cohort.map((c, i) => (
          <div
            key={c.k}
            style={{
              textAlign: "center",
              opacity: interpolate(
                frame,
                [at(0.6 + i * 0.8), at(1.3 + i * 0.8)],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
              ),
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 92, color: C.white }}>
              {c.v}
            </div>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 4,
                textTransform: "uppercase",
                color: C.gray,
                marginTop: 8,
              }}
            >
              {c.k}
            </div>
          </div>
        ))}
      </div>

      <SourceFrame
        src="resources/yt-video-2/charts/faros-2026-ai-productivity-paradox.avif"
        source="Faros AI Engineering Report 2026"
        accent={C.danger}
        plate={false}
        width={860}
        height={300}
        delay={at(6.4)}
      />
    </AbsoluteFill>
  );
};

/** The review bottleneck. Faros's own key-findings card corroborates the
 * numbers, so the audience can see they were not assembled by me. */
export const FarosNumbers: SceneComponent = () => {
  const at = off;
  const cut = at(13.0);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="FarosNumbers">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 46 }}
        >
          <div style={{ display: "flex", gap: 40 }}>
            <FeatureCard
              delay={at(0.3)}
              accent={C.danger}
              active
              width={520}
              title="Median time a PR sits in review"
              value={
                <CountUp to={441} prefix="+" suffix="%" delay={at(0.3)} duration={44} />
              }
            />
            <FeatureCard
              delay={at(4.7)}
              accent={C.danger}
              active
              width={520}
              title="PRs merged with no review at all"
              value={
                <CountUp to={31} prefix="+" suffix="%" delay={at(4.7)} duration={34} />
              }
            />
          </div>
          {/* the mechanism, not the sentence: review capacity vs PR volume */}
          <div style={{ width: 1100 }}>
            {[
              { k: "PRs arriving", w: 1, c: C.ai, d: 9.2 },
              { k: "review capacity", w: 0.28, c: C.neon, d: 9.8 },
            ].map((b) => (
              <div key={b.k} style={{ marginTop: 18 }}>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 20,
                    letterSpacing: 3,
                    textTransform: "uppercase",
                    color: C.gray,
                    marginBottom: 8,
                  }}
                >
                  {b.k}
                </div>
                <div
                  style={{
                    height: 34,
                    borderRadius: 7,
                    background: "rgba(255,255,255,0.05)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${interpolate(
                        frame,
                        [at(b.d), at(b.d + 1.3)],
                        [0, b.w * 100],
                        {
                          extrapolateLeft: "clamp",
                          extrapolateRight: "clamp",
                          easing: EASE,
                        },
                      )}%`,
                      background: `${b.c}55`,
                      borderRight: `3px solid ${b.c}`,
                      boxShadow: glow(b.c, 0.6),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(21.4) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
        >
          <StatCard
            delay={at(15.6) - cut}
            accent={C.danger}
            size={170}
            label="code churn — written, then deleted or rewritten"
            value={
              <CountUp
                to={861}
                prefix="+"
                suffix="%"
                delay={at(15.6) - cut}
                duration={54}
              />
            }
          />
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/** What reaches production. Faros's own findings card ends the scene. */
export const BugsIncidents: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="BugsIncidents"
      style={{ alignItems: "center", justifyContent: "center", gap: 46 }}
    >
      <div style={{ display: "flex", gap: 110 }}>
        <StatCard
          delay={at(0.3)}
          accent={C.danger}
          size={112}
          label="bugs per developer"
          value={<CountUp to={54} prefix="+" suffix="%" delay={at(0.3)} duration={34} />}
        />
        <StatCard
          delay={at(2.9)}
          accent={C.danger}
          size={112}
          label="incidents per pull request"
          value={<CountUp to={242} prefix="+" suffix="%" delay={at(2.9)} duration={40} />}
        />
      </div>

      <SourceFrame
        src="resources/yt-video-2/charts/faros-2026-key-findings.webp"
        source="Faros AI · 22,000 developers"
        accent={C.danger}
        plate={false}
        width={1180}
        height={400}
        delay={at(6.6)}
      />
    </AbsoluteFill>
  );
};

/** The sentence that names the era — this one earns full-screen text, because
 * it is a quotation with attribution, not a restatement of the narration. */
export const PlausibleQuote: SceneComponent = () => {
  const at = off;
  const cut = at(11.4);

  return (
    <AbsoluteFill name="PlausibleQuote">
      <Beat from={0} duration={cut}>
        <QuoteBlock delay={at(2.8)} source="Faros AI Engineering Report 2026" size={50}>
          The engineers with the deepest knowledge of the system are spending
          their most valuable hours unravelling{" "}
          <span style={{ color: C.danger }}>plausible-looking code</span> that
          should never have reached them in the state it did.
        </QuoteBlock>
      </Beat>

      <Beat from={cut} duration={at(15.2) - cut}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <Title delay={0} size={160} accent={C.danger}>
            PLAUSIBLE
          </Title>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/**
 * Three of GitClear's reuse signals, all pointing the same way. The crossing
 * lines are redrawn from their figures (their published chart is a PDF page
 * screenshot); the two supporting charts are theirs, framed and attributed.
 */
export const GitClear: SceneComponent = () => {
  const at = off;
  const cut = at(12.8);

  return (
    <AbsoluteFill name="GitClear">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
        >
          <Sub delay={at(0.3)} size={26}>
            GitClear · 623 million changed lines · 2023–2026
          </Sub>
          <SourceFrame
            src="resources/yt-video-2/charts/gitclear-2026-block-duplication.png"
            source="duplicate code blocks · 40.3 → 73.0"
            accent={C.danger}
            width={1020}
            height={420}
            delay={at(6.2)}
          />
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(23.0) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 26 }}
        >
          <LineChart
            width={1060}
            height={330}
            max={18}
            delay={at(15.0) - cut}
            drawDuration={70}
            xLabels={["2023", "2024", "2025", "2026"]}
            series={[
              {
                label: "moved (refactored) code",
                color: C.danger,
                values: [12.7, 8.0, 4.9, 3.8],
              },
              { label: "copy / paste", color: C.ai, values: [11.1, 13.1, 15.3, 15.7] },
            ]}
          />
          <Sub delay={at(15.0) - cut} size={23}>
            GitClear · The Maintainability Gap 2026 · % of changed lines
          </Sub>
        </AbsoluteFill>
      </Beat>

      <Beat from={at(23.0)} duration={at(31.1) - at(23.0)}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 32 }}
        >
          <SourceFrame
            src="resources/yt-video-2/charts/gitclear-2026-function-connectivity-decline.png"
            source="cross-file function calls — a proxy for reuse · −35%"
            accent={C.danger}
            width={1080}
            height={430}
            delay={0}
          />
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/** Where the work went. The flow carries it; no restatement in copy. */
export const VerificationTax: SceneComponent = () => {
  const at = off;
  const cut = at(13.4);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="VerificationTax">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 54 }}
        >
          <div style={{ display: "flex", gap: 100 }}>
            <StatCard
              delay={at(1.0)}
              accent={C.danger}
              size={100}
              label="more technical debt"
              value="+30–41%"
            />
            <StatCard
              delay={at(5.2)}
              accent={C.danger}
              size={100}
              label="more issues in AI-authored PRs"
              value={
                <CountUp to={1.7} decimals={1} suffix="×" delay={at(5.2)} duration={26} />
              }
            />
          </div>
          <Title delay={at(10.8)} size={70} accent={C.neon}>
            The verification tax
          </Title>
          <Sub delay={at(11.4)} size={24}>
            DORA · 2026
          </Sub>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(22.2) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 20 }}
        >
          {/* the job moving: one column drains, the other fills */}
          <div style={{ display: "flex", gap: 40, alignItems: "flex-end", height: 400 }}>
            {[
              { k: "typing", to: 0.16, c: C.ai, d: 16.0 },
              { k: "checking", to: 0.96, c: C.neon, d: 17.4 },
            ].map((b) => (
              <div
                key={b.k}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}
              >
                <div
                  style={{
                    width: 260,
                    height: 340,
                    borderRadius: 14,
                    border: `1px solid ${b.c}55`,
                    background: "rgba(255,255,255,0.03)",
                    display: "flex",
                    alignItems: "flex-end",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: `${interpolate(
                        frame,
                        [at(b.d) - cut, at(b.d + 1.6) - cut],
                        [50, b.to * 100],
                        {
                          extrapolateLeft: "clamp",
                          extrapolateRight: "clamp",
                          easing: EASE,
                        },
                      )}%`,
                      background: `${b.c}33`,
                      borderTop: `3px solid ${b.c}`,
                      boxShadow: glow(b.c, 0.7),
                    }}
                  />
                </div>
                <div style={{ fontFamily: F.bold, fontSize: 40, color: b.c }}>
                  {b.k}
                </div>
              </div>
            ))}
          </div>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};
