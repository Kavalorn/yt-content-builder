import React from "react";
import { AbsoluteFill } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Mono } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { STAGES } from "../components/stages";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/**
 * Stage two, and what "load bearing" means drawn as load bearing.
 *
 * The rail is the same object from act 3, so lighting one position is enough
 * to name the stage without a word of caption. What the beam adds is the
 * claim the rail cannot make: the other five are not neighbours of stage two,
 * they are standing on it.
 */
export const LoadBearing: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <StageRail
        stages={STAGES}
        delay={r(281.46)}
        stagger={4}
        active={1}
        activeAt={r(282.9)}
        width={1500}
      />

      <div style={{ height: 90 }} />

      {/* the other five, resting on it */}
      <Reveal delay={r(288.34)} y={18}>
        <div style={{ display: "flex", gap: 14, justifyContent: "center" }}>
          {[0, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                width: 200,
                height: 62,
                borderRadius: 10,
                background: `${C.panel}aa`,
                border: `1px solid ${C.gray}33`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.regular,
                fontSize: 24,
                color: C.gray,
              }}
            >
              {STAGES[i].label}
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal delay={r(289.08)} y={0}>
        <div
          style={{
            width: 1078,
            height: 8,
            borderRadius: 4,
            background: C.neon,
            boxShadow: glow(C.neon, 1),
            marginTop: 10,
          }}
        />
      </Reveal>

      <Reveal delay={r(289.34)} y={14}>
        <div
          style={{
            width: 300,
            padding: "22px 0",
            borderRadius: "0 0 14px 14px",
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            borderTop: "none",
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 30,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.8),
          }}
        >
          Experiments
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const RunRow: React.FC<{ id: string; delay: number; chipsAt: number }> = ({
  id,
  delay,
  chipsAt,
}) => (
  <Reveal delay={delay} y={10}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        padding: "16px 0",
        borderBottom: `1px solid ${C.gray}1a`,
      }}
    >
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 1,
          color: C.white,
          width: 200,
        }}
      >
        {id}
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        {["params", "metrics", "artifacts", "env", "commit"].map((c, i) => (
          <Chip key={c} delay={chipsAt + i * 3} accent={C.neon} size={19}>
            {c}
          </Chip>
        ))}
      </div>
    </div>
  </Reveal>
);

/** The notebook itself: ruled margin, one line per run, nothing typed by hand. */
export const DigitalLabNotebook: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(290.56)}>A digital lab notebook</Kicker>

      <div style={{ height: 46 }} />

      <Reveal delay={r(291.92)} y={22}>
        <div
          style={{
            width: 1180,
            padding: "34px 46px",
            borderRadius: 18,
            background: `${C.panel}aa`,
            border: `1px solid ${C.neon}44`,
            borderLeft: `4px solid ${C.neon}`,
            boxShadow: `0 24px 60px rgba(0,0,0,0.45)`,
          }}
        >
          <RunRow id="run 0412" delay={r(294.94)} chipsAt={r(297.22)} />
          <RunRow id="run 0413" delay={r(295.46)} chipsAt={r(297.46)} />
          <RunRow id="run 0414" delay={r(295.9)} chipsAt={r(297.7)} />
        </div>
      </Reveal>

      <Reveal delay={r(296.18)} y={12} style={{ marginTop: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="repeat" size={26} color={C.neon} />
          <Mono size={24} color={C.neon} style={{ letterSpacing: 4 }}>
            NOBODY TYPED ANY OF THIS
          </Mono>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const SLOT_TITLES = ["Reproducibility", "Iteration speed", "Collaboration", "Governance"];

const BenefitSlots: React.FC<{
  /** Per-slot fill frames. A slot before its frame is an empty outline. */
  fillAt: (number | null)[];
  frameAt: number;
}> = ({ fillAt, frameAt }) => (
  <div style={{ display: "flex", gap: 20 }}>
    {SLOT_TITLES.map((t, i) => {
      const at = fillAt[i];
      return (
        <Reveal key={t} delay={at ?? frameAt} y={16}>
          <div
            style={{
              width: 330,
              padding: "26px 28px",
              borderRadius: 16,
              border: at === null ? `1px dashed ${C.gray}44` : `1px solid ${C.neon}aa`,
              background: at === null ? "transparent" : `${C.neon}12`,
              boxShadow: at === null ? "none" : `0 0 30px ${C.neon}1f`,
            }}
          >
            <div
              style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.gray }}
            >
              {String(i + 1).padStart(2, "0")}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: F.bold,
                fontSize: 32,
                color: at === null ? `${C.gray}55` : C.white,
              }}
            >
              {at === null ? "—" : t}
            </div>
          </div>
        </Reveal>
      );
    })}
  </div>
);

/**
 * Four slots go up empty on the word "four", which is a promise the next two
 * scenes have to keep. Filling them in place rather than swapping cards is
 * what makes the second scene read as the same object continuing.
 */
export const ResultOrAnecdote: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <BenefitSlots fillAt={[r(303.72), r(309.5), null, null]} frameAt={r(300.32)} />

      <div style={{ height: 76 }} />

      <div style={{ display: "flex", gap: 90, alignItems: "flex-start" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <Reveal delay={r(306.78)} y={14}>
            <div
              style={{
                padding: "18px 34px",
                borderRadius: 12,
                border: `1px solid ${C.neon}aa`,
                background: `${C.neon}14`,
                fontFamily: F.bold,
                fontSize: 34,
                color: C.neon,
              }}
            >
              a result
            </div>
          </Reveal>
          <Struck at={r(309)} color={C.gray} to={0.35}>
            <Reveal delay={r(308.94)} y={14}>
              <div
                style={{
                  padding: "18px 34px",
                  borderRadius: 12,
                  border: `1px solid ${C.gray}44`,
                  fontFamily: F.bold,
                  fontSize: 34,
                  color: C.gray,
                }}
              >
                an anecdote
              </div>
            </Reveal>
          </Struck>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <Reveal delay={r(316.44)} y={14}>
            <Mono size={26} color={C.gray} style={{ letterSpacing: 2 }}>
              40 runs compared
            </Mono>
          </Reveal>
          <Reveal delay={r(317.52)} y={14}>
            <div
              style={{
                padding: "18px 30px",
                borderRadius: 12,
                border: `1px solid ${C.neon}aa`,
                background: `${C.neon}14`,
                fontFamily: F.bold,
                fontSize: 32,
                color: C.neon,
              }}
            >
              a query
            </div>
          </Reveal>
          <Struck at={r(318.9)} color={C.gray} to={0.35}>
            <Reveal delay={r(318.56)} y={14}>
              <div
                style={{
                  padding: "18px 30px",
                  borderRadius: 12,
                  border: `1px solid ${C.gray}44`,
                  fontFamily: F.bold,
                  fontSize: 32,
                  color: C.gray,
                }}
              >
                an afternoon
              </div>
            </Reveal>
          </Struck>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Slots three and four, filled on the words that name them. */
export const CollaborationAndGovernance: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <BenefitSlots
        fillAt={[r(319.78), r(319.78), r(319.78), r(330.32)]}
        frameAt={r(319.78)}
      />

      <div style={{ height: 70 }} />

      <div style={{ display: "flex", gap: 70, alignItems: "stretch" }}>
        {/* one run, two people, no meeting */}
        <Reveal delay={r(321.02)} y={18}>
          <div
            style={{
              width: 560,
              padding: 34,
              borderRadius: 18,
              border: `1px solid ${C.neon}55`,
              background: `${C.neon}0D`,
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Icon name="users" size={34} color={C.neon} />
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>
                run 0412 · open
              </div>
            </div>
            <Reveal delay={r(328.32)} y={10}>
              <div style={{ fontFamily: F.regular, fontSize: 25, color: C.gray, lineHeight: 1.3 }}>
                the second person starts from the first person&rsquo;s evidence
              </div>
            </Reveal>
          </div>
        </Reveal>

        {/* the question somebody outside the team asks */}
        <Reveal delay={r(332.64)} y={18}>
          <div
            style={{
              width: 560,
              padding: 34,
              borderRadius: 18,
              border: `1px solid ${C.neon}55`,
              background: `${C.neon}0D`,
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Icon name="shield" size={34} color={C.neon} />
              <div style={{ fontFamily: F.regular, fontSize: 25, color: C.white, lineHeight: 1.3 }}>
                which data trained the model deciding about customers?
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Reveal delay={r(338.56)} y={10}>
                <div
                  style={{
                    padding: "12px 24px",
                    borderRadius: 10,
                    border: `1px solid ${C.neon}aa`,
                    fontFamily: F.mono,
                    fontSize: 24,
                    color: C.neon,
                  }}
                >
                  seconds
                </div>
              </Reveal>
              <Struck at={r(340.4)} color={C.gray} to={0.35}>
                <Reveal delay={r(340)} y={10}>
                  <div
                    style={{
                      padding: "12px 24px",
                      borderRadius: 10,
                      border: `1px solid ${C.gray}44`,
                      fontFamily: F.mono,
                      fontSize: 24,
                      color: C.gray,
                    }}
                  >
                    a week and a guess
                  </div>
                </Reveal>
              </Struck>
            </div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** The one that is not on the brochure, because it only pays out at 23:00. */
export const TheFifthBenefit: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Reveal delay={r(341.48)} y={16}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 4,
              color: C.gray,
            }}
          >
            05
          </div>
        </Reveal>
        <Reveal delay={r(344.6)} y={18}>
          <div
            style={{
              padding: "26px 52px",
              borderRadius: 18,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}14`,
              boxShadow: glow(C.neon, 0.8),
              fontFamily: F.bold,
              fontSize: 54,
              color: C.neon,
              textShadow: textGlow(C.neon),
            }}
          >
            Operational safety
          </div>
        </Reveal>
      </div>

      <div style={{ height: 70 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <Reveal delay={r(346.3)} y={16}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "20px 30px",
              borderRadius: 14,
              border: `1px solid ${C.danger}88`,
              background: `${C.danger}12`,
            }}
          >
            <Icon name="clock" size={30} color={C.danger} />
            <div style={{ fontFamily: F.mono, fontSize: 30, color: C.danger, letterSpacing: 2 }}>
              23:00 · production
            </div>
          </div>
        </Reveal>

        <Reveal delay={r(350)} y={0}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>←</div>
        </Reveal>

        <Reveal delay={r(350.7)} y={16}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "20px 30px",
              borderRadius: 14,
              border: `1px solid ${C.neon}aa`,
              background: `${C.neon}12`,
            }}
          >
            <Icon name="check" size={30} color={C.neon} strokeWidth={2} />
            <div style={{ fontFamily: F.mono, fontSize: 30, color: C.neon, letterSpacing: 2 }}>
              last known good
            </div>
          </div>
        </Reveal>
      </div>

      <Reveal delay={r(351.92)} y={12} style={{ marginTop: 34 }}>
        <Mono size={24} color={C.gray} style={{ letterSpacing: 3 }}>
          and a list of what actually changed
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What an incident turns into without one. */
export const ArchaeologyProject: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Struck at={r(355.14)} color={C.gray} to={0.3}>
        <Reveal delay={r(354.3)} y={18}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 78,
              letterSpacing: 3,
              color: C.gray,
            }}
          >
            an incident
          </div>
        </Reveal>
      </Struck>

      <div style={{ height: 46 }} />

      <Reveal delay={r(356.66)} y={22}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Icon name="layers" size={54} color={C.danger} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 78,
              letterSpacing: 3,
              color: C.danger,
              textShadow: textGlow(C.danger, 0.8),
            }}
          >
            an archaeology project
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
