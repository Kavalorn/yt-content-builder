import React from "react";
import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Mono } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { LOG_THESE } from "../components/receipt";
import { ADOPTION_ORDER, STAGES } from "../components/stages";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/** The question, and the answer that costs nothing. */
export const StartWithWhatYouLog: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(1148.74)}>How to choose</Kicker>

      <div style={{ height: 56 }} />

      <Reveal delay={r(1151.18)} y={20}>
        <div
          style={{
            padding: "30px 60px",
            borderRadius: 20,
            border: `1px solid ${C.neon}`,
            background: `${C.neon}14`,
            boxShadow: glow(C.neon, 0.8),
            fontFamily: F.bold,
            fontSize: 58,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.9),
          }}
        >
          start with what you log
        </div>
      </Reveal>

      <div style={{ height: 50 }} />

      <div style={{ display: "flex", gap: 22 }}>
        <Reveal delay={r(1153.46)} y={14}>
          <div
            style={{
              padding: "14px 30px",
              borderRadius: 999,
              border: `1px solid ${C.neon}66`,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 3,
              color: C.neon,
            }}
          >
            COSTS NOTHING
          </div>
        </Reveal>
        <Reveal delay={r(1154.76)} y={14}>
          <div
            style={{
              padding: "14px 30px",
              borderRadius: 999,
              border: `1px solid ${C.gray}44`,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 3,
              color: C.gray,
            }}
          >
            EVERY TOOL DEPENDS ON IT
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The receipt from act 1, handed back as an instruction.
 *
 * Same component, same layout, same left-aligned column — the recognition is
 * the payoff, and it only fires if this looks like that. What changed in
 * twenty minutes is the mood: in act 1 the list was a bill nobody could pay,
 * here it is five lines of logging that cost nothing.
 */
export const LogTheseFive: SceneComponent = ({ start }) => {
  const r = rel(start);

  const AT = [1158.58, 1161.2, 1164.36, 1167.24, 1172.12];

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <Kicker delay={r(1157.58)}>Every run</Kicker>
        <div style={{ height: 46 }} />
        <Ledger
          items={LOG_THESE.map((item, i) => ({ ...item, at: r(AT[i]) }))}
          width={1240}
          size={38}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The four habits, and the one that survives a busy week. */
export const FourHabits: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(1175.7)}>Four habits</Kicker>

      <div style={{ height: 46 }} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 700px)", gap: 24 }}>
        {[
          {
            icon: "target" as const,
            title: "Consistent naming",
            sub: "searchable in a year, by somebody who was not there",
            at: 1177.52,
            subAt: 1179.14,
          },
          {
            icon: "repeat" as const,
            title: "Automated logging",
            sub: "manual gets skipped exactly when it matters",
            at: 1182.54,
            subAt: 1184.8,
          },
          {
            icon: "flask" as const,
            title: "Hypothesis driven",
            sub: "one question per run",
            at: 1190.12,
            subAt: 1192,
          },
          {
            icon: "branch" as const,
            title: "Wired into CI",
            sub: "happens whether anyone remembers or not",
            at: 1195.78,
            subAt: 1198.7,
          },
        ].map((h) => (
          <Reveal key={h.title} delay={r(h.at)} y={18}>
            <div
              style={{
                padding: 32,
                borderRadius: 18,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}0D`,
                display: "flex",
                alignItems: "flex-start",
                gap: 22,
              }}
            >
              <Icon name={h.icon} size={34} color={C.neon} />
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{h.title}</div>
                <Reveal delay={r(h.subAt)} y={8}>
                  <div
                    style={{
                      fontFamily: F.regular,
                      fontSize: 24,
                      color: C.gray,
                      lineHeight: 1.35,
                    }}
                  >
                    {h.sub}
                  </div>
                </Reveal>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The rail one last time, numbered by adoption rank instead of position.
 *
 * This is the only reason `order` exists on `StageRail`: the film has spent
 * twenty minutes teaching the viewer that experiments are stage two, so
 * renumbering the same six markers says "second first, then fourth" without
 * a single word of caption, and without contradicting act 3.
 */
export const AdoptInOrder: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(1201.54)}>Adopt in order</Kicker>

      <div style={{ height: 66 }} />

      <StageRail
        stages={STAGES}
        order={ADOPTION_ORDER}
        delays={[
          r(1203.3),
          r(1203.4),
          r(1206.52),
          r(1205.36),
          r(1207.66),
          r(1208.58),
        ]}
        width={1560}
      />

      <div style={{ height: 74 }} />

      <Struck at={r(1211.58)} color={C.danger} to={0.3}>
        <Reveal delay={r(1210.88)} y={14}>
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
            all six in one quarter
          </div>
        </Reveal>
      </Struck>
    </AbsoluteFill>
  );
};

/** What to weigh, and the tool that always wins anyway. */
export const WorkflowFitOverChecklists: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 20 }}>
        {[
          { t: "workflow fit", at: 1217.04 },
          { t: "integration", at: 1217.8 },
          { t: "team collaboration", at: 1218.66 },
        ].map((c) => (
          <Reveal key={c.t} delay={r(c.at)} y={16}>
            <div
              style={{
                padding: "20px 38px",
                borderRadius: 999,
                border: `1px solid ${C.neon}`,
                background: `${C.neon}14`,
                boxShadow: glow(C.neon, 0.5),
                fontFamily: F.bold,
                fontSize: 34,
                color: C.white,
              }}
            >
              {c.t}
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 30 }} />

      <Struck at={r(1220.2)} color={C.gray} to={0.3}>
        <Reveal delay={r(1219.88)} y={14}>
          <div
            style={{
              padding: "16px 34px",
              borderRadius: 999,
              border: `1px dashed ${C.gray}44`,
              fontFamily: F.regular,
              fontSize: 30,
              color: C.gray,
            }}
          >
            feature checklists
          </div>
        </Reveal>
      </Struck>

      <div style={{ height: 66 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <Reveal delay={r(1221.62)} y={20}>
          <div
            style={{
              width: 500,
              padding: 34,
              borderRadius: 18,
              border: `1px solid ${C.neon}aa`,
              background: `${C.neon}12`,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 34,
              color: C.white,
            }}
          >
            the tool your team uses
          </div>
        </Reveal>

        <div style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>beats</div>

        <Reveal delay={r(1223.72)} y={20}>
          <div
            style={{
              width: 500,
              padding: 34,
              borderRadius: 18,
              border: `1px dashed ${C.gray}44`,
              textAlign: "center",
              fontFamily: F.regular,
              fontSize: 32,
              color: C.gray,
              lineHeight: 1.25,
            }}
          >
            the better one they quietly route around
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The closing frame. Scattered marks resolving into one line is the film's
 * own thesis drawn once, and then the last three words get the screen alone —
 * they are the only full line of narration this video ever puts on screen,
 * because it is the sentence everything else was in service of.
 */
export const TheNotebookIsThePoint: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Reveal delay={r(1231.56)} y={18}>
          <div
            style={{
              width: 420,
              height: 190,
              borderRadius: 16,
              border: `1px solid ${C.gray}33`,
              position: "relative",
            }}
          >
            {[
              [30, 40],
              [140, 90],
              [260, 30],
              [80, 130],
              [330, 120],
              [200, 60],
            ].map((p, i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: p[0],
                  top: p[1],
                  width: 22,
                  height: 22,
                  borderRadius: 5,
                  background: `${C.gray}66`,
                }}
              />
            ))}
          </div>
        </Reveal>

        <Reveal delay={r(1233.24)} y={0}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>→</div>
        </Reveal>

        <Reveal delay={r(1234.38)} y={18}>
          <div
            style={{
              width: 420,
              height: 190,
              borderRadius: 16,
              border: `1px solid ${C.neon}aa`,
              background: `${C.neon}0D`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 5,
                  background: C.neon,
                  boxShadow: glow(C.neon, 0.6),
                }}
              />
            ))}
          </div>
        </Reveal>
      </div>

      <div style={{ height: 40 }} />

      <Mono delay={r(1234.9)} size={22} color={C.gray} style={{ letterSpacing: 4 }}>
        DATA → PRODUCTION
      </Mono>

      <div style={{ height: 74 }} />

      <Reveal delay={r(1237.96)} y={24}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 84,
            color: C.neon,
            textShadow: textGlow(C.neon),
          }}
        >
          The notebook is the point.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
