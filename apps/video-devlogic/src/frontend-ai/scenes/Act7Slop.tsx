import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { Logo } from "../../shared/Logo";
import { Beat } from "../../shared/Scene";
import { SourceFrame } from "../../shared/SourceFrame";
import { CountUp, StatCard } from "../../shared/Stat";
import { Sub, Title } from "../../shared/Type";
import { C, EASE, F } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** A generated landing page, reduced to its recipe. Ten of these side by side
 * make the argument without a word of narration. */
const SlopPage: React.FC<{ delay: number; seed: number }> = ({ delay, seed }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  // Trivial variation between "different tools" — the point is how little it is.
  const w = 60 + (seed % 3) * 8;

  return (
    <div
      style={{
        width: 300,
        height: 208,
        borderRadius: 10,
        background: "#0F172A",
        border: "1px solid rgba(255,255,255,0.08)",
        padding: 16,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        opacity: e,
        overflow: "hidden",
      }}
    >
      {/* gradient headline */}
      <div
        style={{
          width: `${w}%`,
          height: 13,
          borderRadius: 3,
          marginTop: 10,
          background: `linear-gradient(90deg, ${C.ai}, #8B5CF6)`,
        }}
      />
      <div style={{ width: "48%", height: 7, borderRadius: 3, background: "#26303C" }} />
      {/* the blue CTA */}
      <div
        style={{
          width: 74,
          height: 22,
          borderRadius: 6,
          background: C.ai,
          marginTop: 6,
        }}
      />
      {/* three feature cards */}
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: 82,
              height: 62,
              borderRadius: 7,
              background: "#131C28",
              border: "1px solid #26303C",
            }}
          />
        ))}
      </div>
    </div>
  );
};

/** The recipe, shown ten times. */
export const SameLanding: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="SameLanding"
      style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
    >

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 300px)",
          gap: 20,
        }}
      >
        {Array.from({ length: 10 }, (_, i) => (
          <SlopPage key={i} seed={i} delay={at(7.8 + i * 0.42)} />
        ))}
      </div>

      <div style={{ display: "flex", gap: 16 }}>
        {[
          { t: "centered hero", d: 7.6 },
          { t: "gradient headline", d: 9.2 },
          { t: "3–4 feature cards", d: 10.9 },
          { t: "Inter", d: 20.4 },
        ].map((c) => (
          <div
            key={c.t}
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              border: `1px solid ${C.ai}55`,
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.ai,
              opacity: interpolate(
                frame,
                [at(c.d), at(c.d + 0.5)],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
              ),
            }}
          >
            {c.t}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The payoff for the whole film's colour system: the blue we have used for
 * "the machine" since scene one is revealed to be the literal Tailwind default
 * every generator ships.
 */
export const SameBlue: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="SameBlue"
      style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
    >
      <Logo name="tailwindcss" size={92} delay={at(0.2)} />

      <SourceFrame
        src="resources/yt-video-2/data/ai-default-palette.svg"
        source="Tailwind CSS default palette · tailwindcss.com/docs/colors"
        accent={C.ai}
        plate={false}
        width={1620}
        height={660}
        delay={at(0.6)}
      />

      <Sub delay={at(5.8)} size={30} color={C.white}>
        the colour this video has used for “the machine” since minute one
      </Sub>
    </AbsoluteFill>
  );
};

/** Not a vibe — a peer-reviewed finding. */
export const UWPaper: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="UWPaper"
      style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
    >
      <Sub delay={at(0.3)} size={30} color={C.white}>
        And this isn’t a vibe.
      </Sub>

      <div
        style={{
          padding: "40px 60px",
          borderRadius: 18,
          background: C.panelSoft,
          border: `1px solid ${C.neon}33`,
          textAlign: "center",
          maxWidth: 1400,
          opacity: interpolate(useCurrentFrame(), [at(2.2), at(3.0)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 56, color: C.white, lineHeight: 1.2 }}>
          Interrogating Design Homogenization in Web Vibe Coding
        </div>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 21,
            letterSpacing: 2,
            color: C.gray,
            marginTop: 18,
          }}
        >
          University of Washington · Microsoft Research · arXiv:2603.13036
        </div>
      </div>

      <SourceFrame
        src="resources/yt-video-2/charts/uw-homogenization-fig2-vibe-coding-lifecycle.jpg"
        source="where homogenisation enters the pipeline · CC BY 4.0"
        accent={C.ai}
        width={1280}
        height={300}
        delay={at(9.4)}
      />
    </AbsoluteFill>
  );
};

/** The example that does the work: the model overrides a real regional
 * preference, then explains why that was correct. */
export const JapanExample: SceneComponent = () => {
  const at = off;
  const cut = at(13.5);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="JapanExample">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 30 }}
        >
          <SourceFrame
            src="resources/yt-video-2/charts/uw-homogenization-fig1-global-defaults-override-culture.jpg"
            source="Shin et al., arXiv:2603.13036 · CC BY 4.0"
            accent={C.ai}
            width={1560}
            height={470}
            delay={at(2.1)}
          />
          <Sub delay={at(9.6)} size={32} color={C.white}>
            Japanese web design conventionally favours high information density.
          </Sub>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(28.1) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
        >
          <Title delay={0} size={56} accent={C.danger}>
            It overrode a real preference — and explained why that was right.
          </Title>
          <SourceFrame
            src="resources/yt-video-2/charts/uw-homogenization-fig3-harms-map.jpg"
            source="harms mapped onto the vibe-coding lifecycle · CC BY 4.0"
            accent={C.danger}
            width={1180}
            height={330}
            delay={at(16.0) - cut}
          />
          <div style={{ display: "flex", gap: 26, marginTop: 20 }}>
            {["not wrong output", "confident output, averaged, with a rationale"].map(
              (t, i) => (
                <div
                  key={t}
                  style={{
                    padding: "18px 34px",
                    borderRadius: 12,
                    border: `1px solid ${i ? C.danger : "rgba(255,255,255,0.14)"}`,
                    background: i ? `${C.danger}12` : "transparent",
                    fontFamily: F.bold,
                    fontSize: 34,
                    color: i ? C.danger : C.gray,
                    opacity: interpolate(
                      frame,
                      [at(23.1 + i * 1.2) - cut, at(23.8 + i * 1.2) - cut],
                      [0, 1],
                      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                    ),
                  }}
                >
                  {t}
                </div>
              ),
            )}
          </div>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/** The loop that narrows the range of "normal". */
export const Compounds: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="Compounds"
      style={{ alignItems: "center", justifyContent: "center", gap: 50 }}
    >
      <FlowChain
        delay={at(1.2)}
        stagger={28}
        accent={C.ai}
        lossy
        nodeWidth={330}
        nodes={[
          { label: "Model generates", sub: "the statistical centre" },
          { label: "Page ships", sub: "onto the open web" },
          { label: "Next model trains", sub: "on that output" },
        ]}
      />
    </AbsoluteFill>
  );
};

/** Same failure, measured in money. */
export const Performance: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="Performance"
      style={{ alignItems: "center", justifyContent: "center", gap: 42 }}
    >

      <div style={{ display: "flex", flexDirection: "column", gap: 20, width: 1260 }}>
        {[
          { t: "images with no width and height", r: "layout jumps under the thumb", d: 2.0 },
          { t: "huge bundles, no code splitting", r: "main thread blocks, UI freezes", d: 7.4 },
        ].map((x) => (
          <div
            key={x.t}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "24px 32px",
              borderRadius: 14,
              background: C.panelSoft,
              border: `1px solid ${C.danger}2e`,
              opacity: interpolate(
                frame,
                [at(x.d), at(x.d + 0.6)],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
              ),
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 27, color: C.gray }}>
              {x.t}
            </span>
            <span style={{ fontFamily: F.bold, fontSize: 30, color: C.danger }}>
              {x.r}
            </span>
          </div>
        ))}
      </div>

      <StatCard
        delay={at(14.2)}
        accent={C.danger}
        size={104}
        label="of conversions, per second of load time"
        value={<CountUp to={7} prefix="−" suffix="%" delay={at(14.2)} duration={26} />}
      />
    </AbsoluteFill>
  );
};

/** The academic term, and its shorter industry name. */
export const ProductiveFriction: SceneComponent = () => {
  const at = off;
  const cut = at(8.6);

  return (
    <AbsoluteFill name="ProductiveFriction">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 28 }}
        >
          <Title delay={at(3.1)} size={112} accent={C.neon}>
            Productive friction
          </Title>
          <Sub delay={at(4.6)} size={34} color={C.white}>
            Deliberately slowing generation down, so a human makes a real decision.
          </Sub>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(14.9) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 26 }}
        >
          <Sub delay={0} size={32}>
            it has a shorter name in this industry
          </Sub>
          <Title delay={at(11.4) - cut} size={96} accent={C.neon}>
            A senior frontend engineer.
          </Title>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};
