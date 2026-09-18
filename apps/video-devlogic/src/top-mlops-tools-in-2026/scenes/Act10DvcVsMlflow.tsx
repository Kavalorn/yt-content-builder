import React from "react";
import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Mono } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Loop } from "../components/Loop";
import { Struck } from "../components/Struck";
import { ToolMark } from "../components/ToolMark";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/**
 * Both tools are neon, which is the point: this is the one comparison in the
 * film where the hosting colour cannot separate anything, so it does not try.
 * They sit side by side in the same accent and the difference has to be
 * carried by what each card says.
 */
export const DifferentQuestions: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(754.42)}>Saves the most wasted time</Kicker>

      <div style={{ height: 62 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 46 }}>
        <ToolMark tool="dvc" delay={r(757.32)} size={70} role={null} />
        <Reveal delay={r(758.06)} y={0}>
          <div
            style={{ fontFamily: F.bold, fontSize: 40, color: `${C.gray}88` }}
          >
            vs
          </div>
        </Reveal>
        <ToolMark tool="mlflow" delay={r(758.6)} size={70} role={null} />
      </div>

      <div style={{ height: 60 }} />

      <Struck at={r(760.9)} color={C.gray} to={0.3}>
        <Reveal delay={r(760.28)} y={16}>
          <div
            style={{
              padding: "18px 40px",
              borderRadius: 999,
              border: `1px dashed ${C.gray}44`,
              fontFamily: F.regular,
              fontSize: 32,
              color: C.gray,
            }}
          >
            competitors
          </div>
        </Reveal>
      </Struck>
    </AbsoluteFill>
  );
};

const Side: React.FC<{
  tool: "dvc" | "mlflow";
  lines: { t: string; at: number }[];
  delay: number;
}> = ({ tool, lines, delay }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 26,
    }}
  >
    <ToolMark tool={tool} delay={delay} size={44} role={null} />
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 14,
        alignItems: "center",
      }}
    >
      {lines.map((l) => (
        <Reveal key={l.t} delay={l.at} y={10}>
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 27,
              color: C.gray,
              textAlign: "center",
              maxWidth: 520,
            }}
          >
            {l.t}
          </div>
        </Reveal>
      ))}
    </div>
  </div>
);

/** What each one actually records. */
export const InputsAndEvents: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <SplitCompare
        delay={r(763.44)}
        left={
          <Side
            tool="dvc"
            delay={r(763.44)}
            lines={[
              {
                t: "versions data and pipelines alongside the code",
                at: r(763.96),
              },
              { t: "so a result can be regenerated", at: r(767.04) },
            ]}
          />
        }
        right={
          <Side
            tool="mlflow"
            delay={r(769.48)}
            lines={[
              { t: "logs what happened during training", at: r(771.14) },
              { t: "tracks metrics", at: r(773) },
              { t: "manages promotion stages", at: r(774.22) },
            ]}
          />
        }
      />
    </AbsoluteFill>
  );
};

const Pair: React.FC<{
  head: string;
  headAt: number;
  body: string;
  bodyAt: number;
  accent: string;
}> = ({ head, headAt, body, bodyAt, accent }) => (
  <div
    style={{ display: "flex", flexDirection: "column", gap: 18, width: 620 }}
  >
    <Reveal delay={headAt} y={12}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          color: accent,
        }}
      >
        {head}
      </div>
    </Reveal>
    <Reveal delay={bodyAt} y={14}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 40,
          lineHeight: 1.2,
          color: C.white,
          textShadow: textGlow(accent, 0.5),
        }}
      >
        {body}
      </div>
    </Reveal>
  </div>
);

/** The abstraction, then the calendar it maps onto. */
export const WhenEachOneSavesYou: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 80 }}>
        <Pair
          head="THE INPUTS AND THE PATH"
          headAt={r(777.88)}
          body="months later, when you rebuild"
          bodyAt={r(786)}
          accent={C.neon}
        />
        <Pair
          head="THE EVENTS AND THE OUTCOME"
          headAt={r(780)}
          body="this week, while you are choosing"
          bodyAt={r(789.88)}
          accent={C.neon}
        />
      </div>

      <div style={{ height: 78 }} />

      {/* the same two claims on one axis, so the gap between them is legible */}
      <div style={{ width: 1300, position: "relative", height: 90 }}>
        <div
          style={{
            position: "absolute",
            top: 30,
            width: "100%",
            height: 2,
            background: `${C.gray}33`,
          }}
        />
        <Reveal delay={r(789.88)} y={12}>
          <div
            style={{
              position: "absolute",
              left: 60,
              top: 0,
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                background: C.neon,
                margin: "23px auto 0",
                boxShadow: glow(C.neon, 0.8),
              }}
            />
            <Mono
              size={21}
              color={C.gray}
              style={{ marginTop: 14, letterSpacing: 3 }}
            >
              THIS WEEK
            </Mono>
          </div>
        </Reveal>
        <Reveal delay={r(786)} y={12}>
          <div
            style={{
              position: "absolute",
              right: 60,
              top: 0,
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                background: C.neon,
                margin: "23px auto 0",
                boxShadow: glow(C.neon, 0.8),
              }}
            />
            <Mono
              size={21}
              color={C.gray}
              style={{ marginTop: 14, letterSpacing: 3 }}
            >
              MONTHS LATER
            </Mono>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Two questions, in the words the narration uses to distinguish them. */
export const TwoQuestions: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", flexDirection: "column", gap: 46 }}>
        {[
          {
            tool: "dvc" as const,
            at: 793.88,
            q: "what exactly went into this, and can I get it back?",
            qAt: 794.96,
          },
          {
            tool: "mlflow" as const,
            at: 798.7,
            q: "what did we try, what came out, which one is live?",
            qAt: 799.86,
          },
        ].map((row) => (
          <div
            key={row.tool}
            style={{ display: "flex", alignItems: "center", gap: 40 }}
          >
            <ToolMark
              tool={row.tool}
              delay={r(row.at)}
              size={44}
              role={null}
              width={340}
            />
            <Reveal delay={r(row.qAt)} y={14}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 44,
                  color: C.white,
                  maxWidth: 1000,
                  lineHeight: 1.2,
                }}
              >
                {row.q}
              </div>
            </Reveal>
          </div>
        ))}
      </div>

      <div style={{ height: 74 }} />

      <Struck at={r(805.88)} color={C.gray} to={0.3}>
        <Reveal delay={r(804.04)} y={14}>
          <div
            style={{
              padding: "16px 40px",
              borderRadius: 999,
              border: `1px dashed ${C.gray}44`,
              fontFamily: F.regular,
              fontSize: 30,
              color: C.gray,
            }}
          >
            choose one
          </div>
        </Reveal>
      </Struck>
    </AbsoluteFill>
  );
};

/** The loop closing, with a real version number walked round it. */
export const CloseTheLoop: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Loop
        delay={r(810.38)}
        linkAt={r(818.84)}
        left={{
          title: "MLFLOW REGISTRY",
          line: "v4 is in production",
          accent: C.neon,
        }}
        right={{
          title: "DVC",
          line: "v4 came from this commit and this snapshot",
          accent: C.neon,
        }}
        outLabel="what is running"
        backLabel="how it got there"
      />

      <div style={{ height: 30 }} />

      <Reveal delay={r(820.62)} y={14}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="check" size={28} color={C.neon} strokeWidth={2} />
          <Mono size={26} color={C.neon} style={{ letterSpacing: 3 }}>
            NO GAP IN EITHER DIRECTION
          </Mono>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The same loop twice, each time with one arc cut. Reusing the drawing rather
 * than inventing a "missing half" graphic is what makes the two failures read
 * as two halves of one thing instead of two unrelated problems.
 */
export const HalfALoop: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 26 }}>
      <div style={{ width: 880, height: 292, overflow: "visible" }}>
        <div style={{ transform: "scale(0.62)", transformOrigin: "top left" }}>
          <Loop
            delay={r(822.4)}
            linkAt={r(822.6)}
            broken={1}
            brokenAt={r(825.42)}
            left={{
              title: "REGISTRY ONLY",
              line: "you know what is deployed",
              accent: C.neon,
            }}
            right={{
              title: "NO DATA VERSION",
              line: "no idea how it got there",
              accent: C.gray,
            }}
            outLabel="what is running"
            backLabel="how it got there"
          />
        </div>
      </div>

      <Reveal delay={r(827.26)} y={12}>
        <div
          style={{
            padding: "12px 30px",
            borderRadius: 999,
            border: `1px solid ${C.danger}88`,
            background: `${C.danger}12`,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.danger,
          }}
        >
          THE WORST PLACE TO BE DURING AN OUTAGE
        </div>
      </Reveal>

      <div style={{ width: 880, height: 292, overflow: "visible" }}>
        <div style={{ transform: "scale(0.62)", transformOrigin: "top left" }}>
          <Loop
            delay={r(830.3)}
            linkAt={r(830.5)}
            broken={0}
            brokenAt={r(832.94)}
            left={{
              title: "NO REGISTRY",
              line: "cannot say what is running",
              accent: C.gray,
            }}
            right={{
              title: "DATA VERSIONS ONLY",
              line: "you can rebuild anything",
              accent: C.neon,
            }}
            outLabel="what is running"
            backLabel="how it got there"
          />
        </div>
      </div>

      <Reveal delay={r(835.04)} y={12}>
        <Mono size={26} color={C.white} style={{ letterSpacing: 3 }}>
          neither half is a stack
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};
