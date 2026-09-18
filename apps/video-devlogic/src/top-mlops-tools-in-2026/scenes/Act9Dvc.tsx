import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { PointerFile } from "../components/PointerFile";
import { Struck } from "../components/Struck";
import { ToolMark } from "../components/ToolMark";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/** The name, spelled out, and the one sentence version. */
export const DataVersionControl: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <ToolMark tool="dvc" delay={r(678.09)} size={104} role={null} />

      <div style={{ height: 30 }} />

      <Mono delay={r(679.09)} size={30} color={C.gray} style={{ letterSpacing: 8 }}>
        DATA VERSION CONTROL
      </Mono>

      <div style={{ height: 62 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Reveal delay={r(683.65)} y={16}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "18px 30px",
              borderRadius: 14,
              border: `1px solid ${C.neon}aa`,
              background: `${C.neon}12`,
              fontFamily: F.bold,
              fontSize: 36,
              color: C.neon,
            }}
          >
            <Icon name="branch" size={30} color={C.neon} />
            Git
          </div>
        </Reveal>

        <Reveal delay={r(684.37)} y={0}>
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.gray }}>→</div>
        </Reveal>

        <div style={{ display: "flex", gap: 14 }}>
          <Chip delay={r(684.51)} accent={C.neon} size={30} solid>
            datasets
          </Chip>
          <Chip delay={r(685.17)} accent={C.neon} size={30} solid>
            models
          </Chip>
          <Chip delay={r(685.71)} accent={C.neon} size={30} solid>
            pipelines
          </Chip>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The objection, taken seriously, because it is correct. */
export const GitFallsOver: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const strain = interpolate(frame, [r(689.23), r(690.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(686.93)} y={16}>
        <div style={{ fontFamily: F.bold, fontSize: 56, color: C.gray, letterSpacing: 1 }}>
          which should be impossible
        </div>
      </Reveal>

      <div style={{ height: 74 }} />

      <div style={{ display: "flex", alignItems: "flex-end", gap: 34 }}>
        <Reveal delay={r(688.97)} y={18}>
          <div
            style={{
              width: 300,
              height: 120,
              borderRadius: 16,
              border: `1px solid ${strain > 0.5 ? C.danger : C.gray}aa`,
              background: `${strain > 0.5 ? C.danger : C.gray}12`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.bold,
              fontSize: 40,
              color: strain > 0.5 ? C.danger : C.gray,
            }}
          >
            .git
          </div>
        </Reveal>

        <Reveal delay={r(690.09)} y={22}>
          <div
            style={{
              width: 560,
              height: 300,
              borderRadius: 16,
              border: `1px solid ${C.gray}44`,
              background: `${C.panel}aa`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
            }}
          >
            <Icon name="database" size={54} color={C.gray} />
            <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>
              large binary files
            </div>
          </div>
        </Reveal>
      </div>

      <div style={{ height: 40, opacity: strain }}>
        <Mono size={26} color={C.danger} style={{ letterSpacing: 4 }}>
          FALLS OVER
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/** The trick, and the thing an old checkout gets you. */
export const APointerNotThePayload: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <PointerFile delay={r(695.49)} pointerAt={r(696.09)} width={1440} />

      <div style={{ height: 56 }} />

      <Reveal delay={r(703.51)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "22px 40px",
            borderRadius: 16,
            border: `1px solid ${C.neon}aa`,
            background: `${C.neon}12`,
            boxShadow: glow(C.neon, 0.5),
          }}
        >
          <Mono size={26} color={C.gray} style={{ letterSpacing: 2 }}>
            git checkout a91f2c
          </Mono>
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.neon }}>→</div>
          <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
            the code and the exact data
          </div>
          <Reveal delay={r(707.95)} y={0}>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 3,
                color: C.neon,
              }}
            >
              AS ONE THING
            </div>
          </Reveal>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The stages, and the part people forget: a dependency graph knows what a
 * change invalidated. The stale nodes light on the word "stale" rather than
 * on the change, because that is the moment the sentence makes the claim.
 */
export const ThePipelineToo: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const stale = interpolate(frame, [r(721.93), r(722.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(709.09)}>It versions the pipeline itself</Kicker>

      <div style={{ height: 56 }} />

      <FlowChain
        nodes={[
          { label: "raw", sub: "the input you changed", accent: C.qwen },
          { label: "clean", sub: stale > 0.5 ? "stale" : "", accent: stale > 0.5 ? C.danger : C.neon },
          { label: "features", sub: stale > 0.5 ? "stale" : "", accent: stale > 0.5 ? C.danger : C.neon },
          { label: "train", sub: stale > 0.5 ? "stale" : "", accent: stale > 0.5 ? C.danger : C.neon },
          { label: "evaluate", sub: stale > 0.5 ? "stale" : "", accent: stale > 0.5 ? C.danger : C.neon },
        ]}
        delays={[r(711.17), r(711.4), r(711.63), r(711.86), r(712.13)]}
        stagger={7}
        nodeWidth={230}
        compact
      />

      <div style={{ height: 62 }} />

      <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
        <Reveal delay={r(715.47)} y={14}>
          <div
            style={{
              padding: "16px 30px",
              borderRadius: 12,
              border: `1px solid ${C.neon}aa`,
              background: `${C.neon}12`,
              fontFamily: F.mono,
              fontSize: 26,
              color: C.neon,
            }}
          >
            dvc repro
          </div>
        </Reveal>

        <Struck at={r(717.2)} color={C.gray} to={0.32}>
          <Reveal delay={r(716.59)} y={14}>
            <div
              style={{
                padding: "16px 30px",
                borderRadius: 12,
                border: `1px dashed ${C.gray}44`,
                fontFamily: F.regular,
                fontSize: 28,
                color: C.gray,
              }}
            >
              a memory exercise
            </div>
          </Reveal>
        </Struck>

        <Reveal delay={r(723.67)} y={14}>
          <div
            style={{
              padding: "16px 30px",
              borderRadius: 12,
              border: `1px solid ${C.neon}66`,
              fontFamily: F.bold,
              fontSize: 28,
              color: C.white,
            }}
          >
            DVC Studio · view and compare
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Who it is for, drawn as the rules already in force. The data and model rows
 * arrive into a table that was already there — nothing new to learn is the
 * benefit, so nothing new appears.
 */
export const GitCentricTeams: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(729.79)} y={16}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 62,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.9),
          }}
        >
          Git-centric teams
        </div>
      </Reveal>

      <div style={{ height: 56 }} />

      <div style={{ display: "flex", gap: 18 }}>
        {[
          { t: "commits", at: 734.09 },
          { t: "branches", at: 734.61 },
          { t: "pull requests", at: 735.31 },
        ].map((c) => (
          <Chip key={c.t} delay={r(c.at)} accent={C.neon} size={30}>
            {c.t}
          </Chip>
        ))}
      </div>

      <div style={{ height: 50 }} />

      <div style={{ width: 1000, display: "flex", flexDirection: "column", gap: 12 }}>
        {[
          { t: "source code", at: 736.65, old: true },
          { t: "configuration", at: 736.85, old: true },
          { t: "datasets", at: 737.49, old: false },
          { t: "models", at: 737.93, old: false },
        ].map((row) => (
          <Reveal key={row.t} delay={r(row.at)} y={10}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "16px 26px",
                borderRadius: 12,
                border: `1px solid ${row.old ? C.gray + "33" : C.neon + "88"}`,
                background: row.old ? `${C.panel}66` : `${C.neon}12`,
              }}
            >
              <Icon
                name="check"
                size={24}
                color={row.old ? C.gray : C.neon}
                strokeWidth={2}
              />
              <div
                style={{
                  fontFamily: F.regular,
                  fontSize: 28,
                  color: row.old ? C.gray : C.white,
                }}
              >
                {row.t}
              </div>
              <div
                style={{
                  marginLeft: "auto",
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 2,
                  color: row.old ? `${C.gray}77` : C.neon,
                }}
              >
                SAME RULES
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={r(742.51)} y={12} style={{ marginTop: 36 }}>
        <Mono size={24} color={C.gray} style={{ letterSpacing: 3 }}>
          no second mental model
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The reason that turns out to be the largest one, drawn rather than written.
 *
 * Two adoptions, identical in every respect except what they asked of the
 * people using them, and only one of them is still installed a year later.
 * Putting the sentence on screen would have been the narration in a bigger
 * font; the pair of outcomes is the part the voice does not have time to say.
 */
export const AskedThemToThinkDifferently: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const gone = interpolate(frame, [r(749.49), r(750.1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 60, alignItems: "flex-start" }}>
        {[
          {
            head: "OBEYS THE RULES YOU HAVE",
            body: "still installed",
            accent: C.neon,
            at: 745.79,
            fade: 0,
          },
          {
            head: "ASKED YOU TO THINK DIFFERENTLY",
            body: "abandoned",
            accent: C.gray,
            at: 748.87,
            fade: gone,
          },
        ].map((card) => (
          <Reveal key={card.head} delay={r(card.at)} y={20}>
            <div
              style={{
                width: 560,
                padding: 40,
                borderRadius: 20,
                border: `1px solid ${card.accent}${card.fade > 0.5 ? "33" : "aa"}`,
                background: card.fade > 0.5 ? "transparent" : `${card.accent}12`,
                display: "flex",
                flexDirection: "column",
                gap: 22,
                opacity: 1 - card.fade * 0.6,
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 21,
                  letterSpacing: 3,
                  color: card.accent,
                }}
              >
                {card.head}
              </div>
              <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>
                {card.body}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};
