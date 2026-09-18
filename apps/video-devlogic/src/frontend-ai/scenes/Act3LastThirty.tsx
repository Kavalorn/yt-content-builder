import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { CodeBlock } from "../../shared/CodeBlock";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Beat } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** A single horizontal completion bar: how far AI gets, and what is left. */
const CompletionBar: React.FC<{
  pct: number;
  from: number;
  to: number;
  label: string;
  accent?: string;
}> = ({ pct, from, to, label, accent = C.ai }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [from, to], [0, pct], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ width: 1380 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          marginBottom: 14,
        }}
      >
        <span>{label}</span>
        <span style={{ color: C.neon }}>the part that stays hard</span>
      </div>
      <div
        style={{
          height: 74,
          borderRadius: 10,
          background: `${C.neon}18`,
          border: `1px solid ${C.neon}44`,
          overflow: "hidden",
          display: "flex",
        }}
      >
        <div
          style={{
            width: `${p}%`,
            background: `linear-gradient(90deg, ${accent}cc, ${accent}88)`,
            boxShadow: glow(accent, 0.8),
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            paddingRight: 20,
            fontFamily: F.bold,
            fontSize: 34,
            color: C.white,
          }}
        >
          {Math.round(p)}%
        </div>
      </div>
    </div>
  );
};

/** Osmani name card. No headshot — press photos are rights-reserved and this
 * channel is monetised (CLAUDE.md rule 3). Typography + org mark instead. */
export const Osmani: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="Osmani"
      style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "20px 38px",
          borderRadius: 14,
          background: C.panelSoft,
          border: `1px solid ${C.neon}33`,
        }}
      >
        <Logo name="googlechrome" size={58} />
        <div>
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
            Addy Osmani
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: C.gray,
              marginTop: 6,
            }}
          >
            head of developer experience, chrome — google
          </div>
        </div>
      </div>

      <Title delay={at(7.4)} size={104} accent={C.neon}>
        The 70% problem
      </Title>
    </AbsoluteFill>
  );
};

/** The original framing, with what actually lives in the last 30%. */
export const Seventy: SceneComponent = () => {
  const at = off;
  const cut = at(6.0);

  return (
    <AbsoluteFill name="Seventy">
      <Beat from={0} duration={cut}>
        <QuoteBlock delay={at(0.4)} source="Addy Osmani" accent={C.ai} size={58}>
          AI can rapidly produce maybe 70% of the code for an app, for a feature.
        </QuoteBlock>
      </Beat>

      <Beat from={cut} duration={at(23.5) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 52 }}
        >
          <CompletionBar
            pct={70}
            from={at(6.6) - cut}
            to={at(8.4) - cut}
            label="what the model produces in minutes"
          />
          <Title delay={at(9.0) - cut} size={44} accent={C.neon}>
            “…just as time consuming as it ever was.”
          </Title>
          <ChipRow
            accent={C.neon}
            size={28}
            delay={at(10.6) - cut}
            stagger={9}
            items={[
              "edge cases",
              "debugging",
              "production integration",
              "security",
              "API keys",
            ]}
          />
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/** The honest update — quoted against myself before anyone else can. */
export const EightyUpdate: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="EightyUpdate"
      style={{ alignItems: "center", justifyContent: "center", gap: 52 }}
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
        the honest update · 2026
      </div>

      <CompletionBar
        pct={80}
        from={at(7.6)}
        to={at(9.4)}
        label="osmani moved the number"
      />

      <Sub delay={at(10.4)} size={40} color={C.danger}>
        Stop the quote here and my whole argument just died.
      </Sub>
    </AbsoluteFill>
  );
};

/** …and the next sentence, which is the one nobody quotes. */
export const Caveat: SceneComponent = () => {
  const at = off;
  const cut = at(9.4);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill name="Caveat">
      <Beat from={0} duration={cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 40 }}
        >
          <Title delay={0} size={50} accent={C.neon}>
            Read the next sentence.
          </Title>
          <QuoteBlock delay={at(1.6)} source="Addy Osmani" accent={C.neon} size={52}>
            this is{" "}
            <span style={{ color: C.neon }}>
              very different in large or existing apps
            </span>
            , especially where teams are involved.
          </QuoteBlock>
        </AbsoluteFill>
      </Beat>

      <Beat from={cut} duration={at(20.4) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 34 }}
        >
          <Sub delay={0} size={30}>
            the 80% threshold is “most accessible in greenfield contexts”
          </Sub>
          <div style={{ display: "flex", gap: 40 }}>
            {["greenfield", "solo", "small"].map((w, i) => (
              <div
                key={w}
                style={{
                  fontFamily: F.bold,
                  fontSize: 88,
                  color: C.white,
                  textShadow: textGlow(C.ai, 1),
                  opacity: interpolate(
                    frame,
                    [at(14.8 + i * 1.5) - cut, at(15.4 + i * 1.5) - cut],
                    [0, 1],
                    {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EASE,
                    },
                  ),
                }}
              >
                {w}
              </div>
            ))}
          </div>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/**
 * The money slide. Google's own research measuring the exact gap Osmani
 * describes: AI works on new code, and barely moves on the code you are paid
 * to maintain. The entire thesis in one comparison.
 */
export const DoraGap: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="DoraGap"
      style={{ alignItems: "center", justifyContent: "center", gap: 56 }}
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
        DORA · the ROI of AI-assisted software development · 2026
      </div>

      <div style={{ display: "flex", gap: 60, alignItems: "flex-end" }}>
        {[
          {
            k: "greenfield",
            sub: "brand new projects",
            v: 37.5,
            disp: "35–40%",
            h: 320,
            c: C.ai,
            d: 5.6,
          },
          {
            k: "brownfield",
            sub: "the code you get paid to work in",
            v: 10,
            disp: "≤10%",
            h: 86,
            c: C.danger,
            d: 11.0,
          },
        ].map((b) => (
          <div
            key={b.k}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 20,
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 74,
                color: b.c,
                textShadow: textGlow(b.c, 1.2),
                opacity: interpolate(
                  frame,
                  [at(b.d), at(b.d + 0.6)],
                  [0, 1],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                ),
              }}
            >
              {b.disp}
            </div>
            <div
              style={{
                width: 420,
                height: interpolate(
                  frame,
                  [at(b.d), at(b.d + 1.4)],
                  [0, b.h],
                  {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  },
                ),
                borderRadius: 12,
                background: `${b.c}26`,
                border: `1px solid ${b.c}77`,
                boxShadow: glow(b.c, 0.7),
              }}
            />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 38,
                color: C.white,
                letterSpacing: 1,
              }}
            >
              {b.k}
            </div>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: C.gray,
              }}
            >
              {b.sub}
            </div>
          </div>
        ))}
      </div>

      <Sub delay={at(19.0)} size={34} color={C.white}>
        Not from me. From Google.
      </Sub>
    </AbsoluteFill>
  );
};

/**
 * Why this lands harder on frontend: a backend failure has a shape you can
 * find, a frontend failure passes every check your eyes can run.
 */
export const BackVsFront: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      name="BackVsFront"
      style={{ alignItems: "center", justifyContent: "center", gap: 46 }}
    >
      <div style={{ display: "flex", gap: 56, alignItems: "stretch" }}>
        {/* backend: loud failure */}
        <div style={{ width: 720 }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 18,
              textAlign: "center",
            }}
          >
            backend
          </div>
          <CodeBlock
            delay={at(6.2)}
            markAt={at(6.6)}
            accent={C.danger}
            width={720}
            size={21}
            lines={[
              { text: "TypeError: cannot read 'id' of undefined", mark: "bad" },
              { text: "  at getUser (services/user.ts:41)" },
              { text: "  at handler (routes/profile.ts:12)" },
              { text: "  at process (server.ts:88)" },
              { text: "" },
              { text: "exit code 1", mark: "bad" },
            ]}
          />
          <div
            style={{
              textAlign: "center",
              marginTop: 20,
              fontFamily: F.bold,
              fontSize: 30,
              color: C.neon,
              opacity: interpolate(frame, [at(11.4), at(12.0)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            the failure has a shape
          </div>
        </div>

        {/* frontend: silent pass */}
        <div style={{ width: 720 }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 18,
              textAlign: "center",
            }}
          >
            frontend
          </div>
          <div
            style={{
              height: 300,
              borderRadius: 14,
              background: "#0B1016",
              border: `1px solid ${C.ai}33`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: interpolate(frame, [at(13.8), at(14.6)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            <div
              style={{
                padding: "22px 54px",
                borderRadius: 12,
                background: C.ai,
                boxShadow: glow(C.ai, 1.2),
                fontFamily: F.bold,
                fontSize: 32,
                color: C.white,
              }}
            >
              Continue
            </div>
          </div>
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 9 }}>
            {["it rendered", "it’s blue", "it has a hover state"].map((t, i) => (
              <div
                key={t}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.gray,
                  opacity: interpolate(
                    frame,
                    [at(15.2 + i * 0.95), at(15.7 + i * 0.95)],
                    [0, 1],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                  ),
                }}
              >
                <Icon name="target" size={20} color={C.neon} />
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Title delay={at(20.4)} size={46} accent={C.danger}>
        70% looks like 100%
      </Title>
    </AbsoluteFill>
  );
};

/** The line the whole act exists to deliver. */
export const DemoIsProduct: SceneComponent = () => {
  const at = off;
  const cut = at(5.4);

  return (
    <AbsoluteFill name="DemoIsProduct">
      <Beat from={0} duration={cut}>
        <QuoteBlock delay={0} source="Addy Osmani" accent={C.ai} size={54}>
          It’s deceptively convincing… but it can be{" "}
          <span style={{ color: C.danger }}>held together with duct tape</span>{" "}
          behind the scenes.
        </QuoteBlock>
      </Beat>

      <Beat from={cut} duration={at(9.2) - cut}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center", gap: 30 }}
        >
          <Title delay={0} size={62}>
            The demo and the finished product
          </Title>
          <Title delay={10} size={62} accent={C.neon}>
            are visually identical.
          </Title>
          <Sub delay={at(7.2) - cut} size={34} color={C.white}>
            That is the whole problem.
          </Sub>
        </AbsoluteFill>
      </Beat>
    </AbsoluteFill>
  );
};

/** Mid-roll call to action, placed right after the payoff. */
export const Subscribe: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill
      name="Subscribe"
      style={{ alignItems: "center", justifyContent: "center", gap: 44 }}
    >
      <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
        <div
          style={{
            padding: "22px 52px",
            borderRadius: 999,
            background: C.neon,
            boxShadow: glow(C.neon, 1.6),
            fontFamily: F.bold,
            fontSize: 44,
            color: "#08211E",
            opacity: interpolate(useCurrentFrame(), [at(8.7), at(9.4)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          Subscribe
        </div>
      </div>

      <StatCard
        delay={at(0.4)}
        accent={C.white}
        size={52}
        label="looking finished  ≠  being finished"
        value="two different states"
      />

      <Sub delay={at(10.2)} size={32} color={C.gray}>
        Disagree? Put it in the comments — the best counterarguments end up in the next video.
      </Sub>
    </AbsoluteFill>
  );
};
