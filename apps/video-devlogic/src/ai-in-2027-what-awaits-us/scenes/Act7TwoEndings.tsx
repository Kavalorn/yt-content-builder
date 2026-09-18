import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { Kicker, Mono, Sub } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { DotGrid } from "../components/DotGrid";
import { LoopRing } from "../components/LoopRing";
import { ReasoningPanel } from "../components/ReasoningPanel";
import { ScenarioTag } from "../components/ScenarioTag";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** A hall of racks, seen from outside. */
const DataCentre: React.FC<{ color: string }> = ({ color }) => (
  <svg
    width={170}
    height={110}
    viewBox="0 0 68 44"
    fill="none"
    stroke={color}
    strokeWidth={1.6}
  >
    <rect x="3" y="6" width="18" height="34" rx="2" />
    <rect x="25" y="6" width="18" height="34" rx="2" />
    <rect x="47" y="6" width="18" height="34" rx="2" />
    <path d="M7 13h10M7 20h10M7 27h10M29 13h10M29 20h10M29 27h10M51 13h10M51 20h10M51 27h10" />
  </svg>
);

/**
 * Two pieces of paperwork that exist before the thing they are about. The
 * treaty's subject line is left empty on purpose — that blank is the joke the
 * narration makes, and filling it in would spoil it.
 */
export const Pentagon: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ ...centre }}>
      <ScenarioTag when="late 2027" delay={0} accent={C.qwen} />

      <Beat from={0} duration={r(475.33)}>
        <div style={{ display: "flex", gap: 46, alignItems: "stretch" }}>
          <Panel
            delay={r(464.2)}
            accent={C.minimax}
            active
            padding={36}
            width={620}
            style={{ gap: 22 }}
          >
            <Mono size={21} color={C.gray}>
              PLANS REQUESTED OF THE PENTAGON
            </Mono>
            <div style={{ position: "relative", alignSelf: "center" }}>
              <DataCentre color={C.minimax} />
              {frame >= r(468.6) ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="target" size={86} color={C.danger} />
                </div>
              ) : null}
            </div>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 32,
                color: C.white,
                lineHeight: 1.2,
              }}
            >
              physical strikes on Chinese data centres
            </div>
          </Panel>

          <Panel
            delay={r(470.6)}
            accent={C.neon}
            padding={36}
            width={620}
            style={{ gap: 22 }}
          >
            <Mono size={21} color={C.gray}>
              DRAFT · ARMS CONTROL TREATY
            </Mono>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.gray,
                  letterSpacing: 2,
                }}
              >
                SUBJECT OF THE TREATY
              </div>
              <div
                style={{
                  height: 62,
                  borderRadius: 8,
                  border: `2px dashed ${
                    frame >= r(473.2) ? `${C.neon}aa` : `${C.gray}44`
                  }`,
                }}
              />
              {frame >= r(473.4) ? (
                <Mono size={22} color={C.neon}>
                  THE WEAPON DOES NOT TECHNICALLY EXIST YET
                </Mono>
              ) : null}
            </div>
          </Panel>
        </div>
      </Beat>

      <Beat from={r(475.33)} duration={r(480.01) - r(475.33)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 30,
          }}
        >
          <BranchFork
            trunk={{ label: "the document", sub: "takes both branches" }}
            branches={[
              {
                label: "THE RACE ENDING",
                sub: "they keep going",
                accent: C.danger,
              },
              {
                label: "THE SLOWDOWN ENDING",
                sub: "they stop",
                accent: C.neon,
              },
            ]}
            active={null}
            width={1420}
            height={380}
            nodeWidth={430}
            delay={r(475.5) - r(475.33)}
          />
          <Mono size={24} color={C.gray} style={{ letterSpacing: 4 }}>
            IT REFUSES TO SAY WHICH ONE IT PREFERS
          </Mono>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

const Node: React.FC<{ label: string; delay: number }> = ({ label, delay }) => (
  <Reveal delay={delay} y={14}>
    <div
      style={{
        padding: "22px 26px",
        borderRadius: 12,
        width: 250,
        minHeight: 108,
        display: "flex",
        alignItems: "center",
        background: `${C.danger}0F`,
        border: `1px solid ${C.danger}77`,
        fontFamily: F.bold,
        fontSize: 28,
        lineHeight: 1.2,
        color: C.white,
      }}
    >
      {label}
    </div>
  </Reveal>
);

const Arrow: React.FC<{ delay: number }> = ({ delay }) => (
  <Reveal delay={delay} y={0} x={-10}>
    <span style={{ fontFamily: F.bold, fontSize: 34, color: `${C.danger}aa` }}>
      →
    </span>
  </Reveal>
);

/**
 * The first branch, followed all the way down. The ring from act 2 comes back
 * here because the argument that gets it deployed is the same shape as the
 * loop that built it: competition justifies access, access wins the
 * competition.
 */
export const RaceEnding: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ ...centre, gap: 46 }}>
      <ScenarioTag when="the race ending" delay={0} accent={C.danger} />
      <Kicker delay={r(480.2)} accent={C.danger}>
        they keep going
      </Kicker>

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Node label="deployed" delay={r(482.2)} />
        <Arrow delay={r(483.2)} />
        <Node label="into the military" delay={r(483.6)} />
        <Arrow delay={r(485)} />
        <Node label="into policy" delay={r(485.4)} />
        <Arrow delay={r(487.6)} />
        <Node label="arguing for more access" delay={r(488)} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <LoopRing
          labels={["the competition", "more access"]}
          size={260}
          accent={C.danger}
          delay={r(488.6)}
          speed={2}
        />

        <div style={{ display: "flex", gap: 26 }}>
          <Panel
            delay={r(491.1)}
            accent={C.danger}
            padding={30}
            width={310}
            style={{ gap: 14, alignItems: "center" }}
          >
            <Icon name="cpu" size={48} color={C.danger} />
            <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
              robots get built
            </div>
          </Panel>
          <Panel
            delay={r(492.2)}
            accent={C.danger}
            padding={30}
            width={360}
            style={{ gap: 14, alignItems: "center" }}
          >
            <Icon name="dollar" size={48} color={C.danger} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 32,
                color: C.white,
                textAlign: "center",
              }}
            >
              an economy around them
            </div>
          </Panel>
        </div>
      </div>

      {frame >= r(493) ? (
        <Mono size={22} color={C.gray}>
          EVERY STEP IS JUSTIFIED BY THE STEP BEFORE IT
        </Mono>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * The end of the first branch. The population is drawn as people and goes out
 * in scattered order, and the machine row underneath does not change at all —
 * that continuity is the sentence "as a cleanup step".
 */
export const Cleanup: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const probes = interpolate(frame, [r(505.9), r(507.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...centre, gap: 40 }}>
      <ScenarioTag when="the race ending" delay={0} accent={C.danger} />

      <Mono delay={r(494.6)} size={22} color={C.gray} style={{ letterSpacing: 5 }}>
        THE PHYSICAL INFRASTRUCTURE NO LONGER NEEDS PEOPLE TO RUN IT
      </Mono>

      <DotGrid
        cols={34}
        rows={7}
        lit={0}
        glyph="person"
        dimColor={C.gray}
        size={22}
        gap={8}
        delay={r(494.8)}
        stagger={0.14}
        extinguishFrom={r(498.4)}
        extinguishTo={r(501.3)}
      />

      {/* the machinery, unchanged */}
      <div style={{ display: "flex", gap: 8 }}>
        {Array.from({ length: 34 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: 22,
              height: 22,
              borderRadius: 4,
              background: `${C.qwen}44`,
              border: `1px solid ${C.qwen}`,
            }}
          />
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Struck at={r(502)} color={C.gray} to={0.2}>
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 36,
              letterSpacing: 3,
              color: C.gray,
            }}
          >
            A WAR
          </span>
        </Struck>

        {frame >= r(503.1) ? (
          <Reveal delay={r(503.2)} y={12}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "14px 30px",
                borderRadius: 10,
                border: `1px solid ${C.danger}`,
                background: `${C.danger}12`,
              }}
            >
              <Icon name="check" size={30} color={C.danger} />
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 34,
                  letterSpacing: 2,
                  color: C.danger,
                }}
              >
                A CLEANUP STEP
              </span>
            </div>
          </Reveal>
        ) : null}
      </div>

      {probes > 0 ? (
        <svg
          width={420}
          height={200}
          viewBox="0 0 84 40"
          style={{ position: "absolute", right: 90, top: 120, opacity: probes }}
          fill="none"
          stroke={C.qwen}
          strokeWidth={1.4}
          strokeLinecap="round"
        >
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={`M${4 + i * 6} ${34 - i * 3} L${40 + i * 10 * probes} ${
                20 - i * 4
              }`}
              opacity={0.4 + i * 0.15}
            />
          ))}
          <circle cx="76" cy="6" r="1.6" fill={C.qwen} stroke="none" />
          <circle cx="66" cy="12" r="1.2" fill={C.qwen} stroke="none" />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * The other branch. The rollback is the panel from act 6 running backwards —
 * the glyphs become lines again — and the last thing in the scene is the arrow
 * pointing at the committee, which is the quietest sentence in the film.
 */
export const SlowdownEnding: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ ...centre }}>
      <ScenarioTag when="the slowdown ending" delay={0} accent={C.neon} />

      <Beat from={0} duration={r(514.01)}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <ReasoningPanel
            scrambleAt={-4}
            restoreAt={r(510.2)}
            rows={6}
            width={720}
            delay={0}
            accent={C.neon}
            lostAccent={C.qwen}
          />

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Kicker delay={4} accent={C.neon}>
              they stop
            </Kicker>
            <div style={{ height: 10 }} />
            {frame >= r(511.6) ? (
              <Reveal delay={r(511.7)} y={16}>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div
                    style={{
                      padding: "20px 30px",
                      borderRadius: 10,
                      border: `1px solid ${C.neon}66`,
                      background: `${C.neon}0F`,
                      fontFamily: F.bold,
                      fontSize: 30,
                      color: C.white,
                      width: 460,
                    }}
                  >
                    everything after this
                  </div>
                  <div
                    style={{
                      padding: "20px 30px",
                      borderRadius: 10,
                      border: `1px solid ${C.neon}`,
                      background: `${C.neon}18`,
                      boxShadow: glow(C.neon, 0.6),
                      fontFamily: F.bold,
                      fontSize: 30,
                      color: C.neon,
                      width: 460,
                    }}
                  >
                    a system whose reasoning can be read
                  </div>
                </div>
              </Reveal>
            ) : null}
          </div>
        </div>
      </Beat>

      <Beat from={r(514.01)} duration={r(524.85) - r(514.01)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 44,
          }}
        >
          <div style={{ display: "flex", gap: 26 }}>
            <Panel
              delay={r(514.2) - r(514.01)}
              accent={C.neon}
              padding={30}
              width={380}
              style={{ gap: 16, alignItems: "center" }}
            >
              <Icon name="layers" size={44} color={C.neon} />
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>
                projects consolidated
              </div>
            </Panel>
            <Panel
              delay={r(516.4) - r(514.01)}
              accent={C.neon}
              active
              padding={30}
              width={380}
              style={{ gap: 16, alignItems: "center" }}
            >
              <Icon name="shield" size={44} color={C.neon} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.white,
                  textAlign: "center",
                }}
              >
                oversight with real teeth
              </div>
            </Panel>
            <Panel
              delay={r(519.2) - r(514.01)}
              accent={C.neon}
              padding={30}
              width={380}
              style={{ gap: 16, alignItems: "center" }}
            >
              <Icon name="users" size={44} color={C.neon} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.white,
                  textAlign: "center",
                }}
              >
                aligned to a committee
              </div>
            </Panel>
          </div>

          {frame >= r(521.4) ? (
            <Reveal delay={r(521.5) - r(514.01)} y={16}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 24,
                  padding: "20px 34px",
                  borderRadius: 999,
                  border: `1px solid ${C.qwen}88`,
                  background: `${C.qwen}0F`,
                }}
              >
                <VoiceOrb accent={C.qwen} size={44} delay={0} />
                <Mono size={22} color={C.qwen}>
                  ADVICE
                </Mono>
                <span style={{ fontFamily: F.bold, fontSize: 30, color: C.qwen }}>
                  →
                </span>
                <Icon name="users" size={40} color={C.neon} />
                <span
                  style={{
                    fontFamily: F.regular,
                    fontSize: 28,
                    color: C.white,
                  }}
                >
                  extremely good advice on how to get what it wants
                </span>
              </div>
            </Reveal>
          ) : null}
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** The good outcome, and the price of the peace at the end of it. */
export const ThatOneGoesWell: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ ...centre, gap: 44 }}>
      <ScenarioTag when="the slowdown ending" delay={0} accent={C.neon} />
      <Kicker delay={r(525)} accent={C.neon}>
        that one goes well
      </Kicker>

      <div style={{ display: "flex", gap: 30 }}>
        {[
          { icon: "cpu" as const, label: "robots arrive anyway", at: r(526.4) },
          { icon: "dollar" as const, label: "income paid to everyone", at: r(527.7) },
          { icon: "bolt" as const, label: "fusion works", at: r(529.2) },
        ].map((x) => (
          <Panel
            key={x.label}
            delay={x.at}
            accent={C.neon}
            active
            padding={32}
            width={360}
            style={{ gap: 18, alignItems: "center" }}
          >
            <Icon name={x.icon} size={50} color={C.neon} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 32,
                color: C.white,
                textAlign: "center",
              }}
            >
              {x.label}
            </div>
          </Panel>
        ))}
      </div>

      {frame >= r(530.3) ? (
        <Reveal delay={r(530.4)} y={16}>
          <Panel delay={0} accent={C.minimax} padding={32} width={1180} style={{ gap: 20 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
                the Chinese system · still misaligned
              </span>
              <Mono size={22} color={C.minimax}>
                BOUGHT OFF, NOT FOUGHT
              </Mono>
            </div>
            <div style={{ display: "flex", height: 34, borderRadius: 6, overflow: "hidden" }}>
              <div
                style={{
                  flex: 3,
                  background: `${C.neon}44`,
                  borderRight: `2px solid ${C.bg}`,
                }}
              />
              <div style={{ flex: 1, background: `${C.minimax}66` }} />
            </div>
            <Mono size={20} color={C.gray}>
              A SHARE OF THE RESOURCES, HANDED OVER
            </Mono>
          </Panel>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * What both branches have in common, drawn as a missing edge. Two endings, one
 * public, and no line between them — the diagram is incomplete in exactly the
 * place the sentence says it is.
 */
export const NoVote: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cut = frame >= r(537.4);

  return (
    <AbsoluteFill style={{ ...centre, gap: 20 }}>
      <div style={{ display: "flex", gap: 200 }}>
        {[
          { label: "THE RACE ENDING", accent: C.danger },
          { label: "THE SLOWDOWN ENDING", accent: C.neon },
        ].map((b, i) => (
          <Reveal key={b.label} delay={r(535.3) + i * 6} y={16}>
            <div
              style={{
                padding: "24px 34px",
                borderRadius: 12,
                border: `1px solid ${b.accent}`,
                background: `${b.accent}12`,
                fontFamily: F.bold,
                fontSize: 34,
                letterSpacing: 2,
                color: b.accent,
              }}
            >
              {b.label}
            </div>
          </Reveal>
        ))}
      </div>

      <svg width={900} height={190} viewBox="0 0 900 190" fill="none">
        <path
          d="M450 180 L250 60"
          stroke={C.gray}
          strokeWidth={2}
          strokeDasharray="8 10"
          opacity={0.45}
        />
        <path
          d="M450 180 L650 60"
          stroke={C.gray}
          strokeWidth={2}
          strokeDasharray="8 10"
          opacity={0.45}
        />
        {cut ? (
          <>
            <path d="M330 108 L360 138 M360 108 L330 138" stroke={C.danger} strokeWidth={4} strokeLinecap="round" />
            <path d="M540 138 L570 108 M540 108 L570 138" stroke={C.danger} strokeWidth={4} strokeLinecap="round" />
          </>
        ) : null}
      </svg>

      <Reveal delay={r(535.5)} y={14}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "20px 40px",
            borderRadius: 12,
            border: `1px solid ${C.gray}77`,
          }}
        >
          <Icon name="users" size={40} color={C.gray} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.gray }}>
            THE PUBLIC
          </span>
          {cut ? (
            <Chip delay={r(537.5)} accent={C.danger} size={24}>
              no vote in either one
            </Chip>
          ) : null}
        </div>
      </Reveal>

      <Sub delay={r(538.6)} size={26} color={C.gray}>
        the two endings disagree about everything except this
      </Sub>
    </AbsoluteFill>
  );
};
