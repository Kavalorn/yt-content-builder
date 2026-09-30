import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { CoverageGrid } from "../../shared/CoverageGrid";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Perimeter } from "../../shared/Perimeter";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { C, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { APACHE_SRC, JEV, JevMark, LAYA, LayaMark } from "../components/Marks";
import { Caps, ramp } from "../components/ui";

const MISS = "#343D46";

// ── ColdScore ────────────────────────────────────────────────────
// Two anonymous contenders already wearing the colours they will keep for the
// whole film. The questions are drawn as questions, so "74 percent right"
// is a grid that lights up, not a number that appears.

const ScoreColumn: React.FC<{
  label: string;
  accent: string;
  correct: number;
  delay: number;
  resolveAt: number;
  verdictAt: number;
  winner: boolean;
}> = ({ label, accent, correct, delay, resolveAt, verdictAt, winner }) => {
  const frame = useCurrentFrame();
  const v = ramp(frame, verdictAt, 16);
  const numIn = ramp(frame, resolveAt, 10);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 26,
        opacity: winner ? 1 : 1 - v * 0.45,
      }}
    >
      <div style={{ height: 48, display: "flex", alignItems: "center" }}>
        {winner ? (
          <div
            style={{
              opacity: v,
              translate: `0px ${(1 - v) * 10}px`,
              padding: "8px 22px",
              borderRadius: 999,
              background: accent,
              color: C.bgDeep,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 4,
              boxShadow: glow(accent, 1.2),
            }}
          >
            1ST
          </div>
        ) : null}
      </div>
      <Caps color={accent} size={24} style={{ opacity: ramp(frame, delay) }}>
        {label}
      </Caps>
      <CoverageGrid
        cols={10}
        rows={10}
        cell={40}
        gap={8}
        correct={correct}
        wrong={100 - correct}
        accent={accent}
        wrongColor={MISS}
        resolveAt={resolveAt}
        sweep={26}
        seed={winner ? 11 : 5}
        legend={false}
        delay={delay}
      />
      <div
        style={{
          fontFamily: F.display,
          fontSize: 132,
          lineHeight: 1,
          color: accent,
          textShadow: textGlow(accent, 1),
          opacity: numIn,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <CountUp to={correct} delay={resolveAt} duration={28} suffix="%" />
      </div>
    </div>
  );
};

export const ColdScore: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bracket = ramp(frame, r(1.38), 20);
  const hard = ramp(frame, r(2.46), 12);
  const gap = ramp(frame, r(7.68), 16);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div style={{ position: "relative", width: 1180, height: 64 }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 36,
              height: 26,
              borderTop: `2px solid ${C.gray}`,
              borderLeft: `2px solid ${C.gray}`,
              borderRight: `2px solid ${C.gray}`,
              borderRadius: "10px 10px 0 0",
              opacity: 0.6 * bracket,
              scale: `${bracket} 1`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 36,
              translate: `-50% calc(-50% + ${(1 - bracket) * 8}px)`,
              opacity: bracket,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 22px",
              borderRadius: 999,
              background: C.bgDeep,
              border: `2px solid ${hard > 0 ? C.white : C.gray}`,
              boxShadow: hard > 0 ? glow(C.white, hard * 0.7) : "none",
            }}
          >
            <Icon name="file" size={26} color={C.white} />
            <Caps color={C.white} size={22}>
              one test
            </Caps>
            <div
              style={{
                overflow: "hidden",
                width: hard * 128,
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div style={{ width: 2, height: 22, background: C.gray, flexShrink: 0 }} />
              <Caps color={C.danger} size={22}>
                hard set
              </Caps>
            </div>
          </div>
        </div>

        <div style={{ position: "relative", display: "flex", gap: 220 }}>
          <ScoreColumn
            label="Model A"
            accent={JEV}
            correct={74}
            delay={r(0.54)}
            resolveAt={r(3.52)}
            verdictAt={r(7.68)}
            winner
          />
          <ScoreColumn
            label="Model B"
            accent={LAYA}
            correct={34}
            delay={r(0.54) + 5}
            resolveAt={r(5.88)}
            verdictAt={r(7.68)}
            winner={false}
          />
          <div
            style={{
              position: "absolute",
              left: "50%",
              bottom: 44,
              translate: `-50% ${(1 - gap) * 10}px`,
              opacity: gap,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 54, color: C.white }}>+40</div>
            <Caps size={18}>points</Caps>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── ItIsnt ───────────────────────────────────────────────────────
// The scoreboard stays as column heads; three abilities arrive under it and
// only the loser's column fills. The winner's column stays empty until the
// line that says so, then takes three crosses.

const ABILITIES: { icon: IconName; label: string; t: number }[] = [
  { icon: "server", label: "Runs on your own hardware", t: 11.4 },
  { icon: "lock", label: "Data stays in your network", t: 13.3 },
  { icon: "sliders", label: "Fine-tunes on your labels", t: 15.5 },
];

export const ItIsnt: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const flip = ramp(frame, r(10.18), 16);
  const cantAt = r(18.06);
  const colW = 300;

  const head = (label: string, pct: string, accent: string, lit: number) => (
    <div
      style={{
        width: colW,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        padding: "20px 0",
        borderRadius: 18,
        border: `2px solid ${lit > 0 ? accent : "transparent"}`,
        boxShadow: lit > 0 ? glow(accent, lit * 0.8) : "none",
        background: lit > 0 ? `${accent}12` : "transparent",
      }}
    >
      <div style={{ fontFamily: F.display, fontSize: 70, color: accent, lineHeight: 1 }}>{pct}</div>
      <Caps color={accent}>{label}</Caps>
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 1500 }}>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 40, opacity: ramp(frame, 0, 10) }}>
          <div style={{ opacity: 1 - flip * 0.5 }}>{head("Model A", "74%", JEV, 0)}</div>
          {head("Model B", "34%", LAYA, flip)}
        </div>

        {ABILITIES.map((a, i) => {
          const e = ramp(frame, r(a.t), 14);
          const x = ramp(frame, cantAt + i * 6, 10);
          return (
            <div
              key={a.label}
              style={{
                display: "flex",
                alignItems: "center",
                height: 118,
                borderRadius: 20,
                background: "rgba(42, 50, 58, 0.5)",
                border: "1px solid rgba(160,170,178,0.15)",
                opacity: e,
                translate: `0px ${(1 - e) * 18}px`,
              }}
            >
              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 28, paddingLeft: 40 }}>
                <Icon name={a.icon} size={52} color={C.white} />
                <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{a.label}</div>
              </div>
              <div style={{ width: colW, display: "flex", justifyContent: "center", marginRight: 40 }}>
                {x > 0 ? (
                  <div style={{ opacity: x, translate: `0px ${(1 - x) * -10}px` }}>
                    <Icon name="cross" size={58} color={C.danger} strokeWidth={2.6} />
                  </div>
                ) : (
                  <div style={{ width: 40, height: 3, background: C.panel }} />
                )}
              </div>
              <div style={{ width: colW, display: "flex", justifyContent: "center" }}>
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: `${LAYA}22`,
                    border: `2px solid ${LAYA}`,
                    boxShadow: glow(LAYA, 0.8),
                    opacity: ramp(frame, r(a.t) + 8, 10),
                  }}
                >
                  <Icon name="check" size={42} color={LAYA} strokeWidth={2.6} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── MeetThem ─────────────────────────────────────────────────────
// The two columns get their names. Each card is built on the phrase that
// describes it; the Apache mark lands with the licence, next to its name.

const CardShell: React.FC<{
  accent: string;
  delay: number;
  bgIcon: IconName;
  children: React.ReactNode;
}> = ({ accent, delay, bgIcon, children }) => (
  <Panel accent={accent} delay={delay} width={760} height={600} padding={56} active>
    <div style={{ position: "absolute", right: 30, bottom: 20, opacity: 0.06 }}>
      <Icon name={bgIcon} size={300} color={accent} strokeWidth={1} />
    </div>
    <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 34, height: "100%" }}>
      {children}
    </div>
  </Panel>
);

export const MeetThem: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 60 }}>
        <CardShell accent={JEV} delay={r(20.0)} bgIcon="cloud">
          <Caps color={JEV} style={{ opacity: ramp(frame, r(20.0) + 6) }}>
            Model A · 74% hard
          </Caps>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 26, height: 110 }}>
            <JevMark size={104} delay={r(20.3)} />
          </div>
          <div style={{ display: "flex", gap: 16 }}>
            <Chip delay={r(21.5)} accent={JEV} size={28}>
              hosted
            </Chip>
            <Chip delay={r(22.1)} accent={JEV} size={28}>
              decision API
            </Chip>
          </div>
          <div style={{ flex: 1 }} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              opacity: ramp(frame, r(23.4)),
              translate: `0px ${(1 - ramp(frame, r(23.4))) * 10}px`,
            }}
          >
            <Caps size={20}>by</Caps>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>TypeSafe</div>
          </div>
        </CardShell>

        <CardShell accent={LAYA} delay={r(25.12)} bgIcon="download">
          <Caps color={LAYA} style={{ opacity: ramp(frame, r(25.12) + 6) }}>
            Model B · 34% hard
          </Caps>
          <div style={{ display: "flex", alignItems: "center", height: 110 }}>
            <LayaMark height={96} delay={r(25.4)} />
          </div>
          <div style={{ display: "flex", gap: 16 }}>
            <Chip delay={r(26.4)} accent={LAYA} size={28}>
              open weights
            </Chip>
            <Chip delay={r(27.8)} accent={LAYA} size={28}>
              encoder
            </Chip>
          </div>
          <div style={{ flex: 1 }} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              opacity: ramp(frame, r(29.1)),
              translate: `0px ${(1 - ramp(frame, r(29.1))) * 10}px`,
            }}
          >
            <Img src={staticFile(APACHE_SRC)} style={{ width: 64, height: 64 }} />
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Apache 2.0</div>
            <Caps size={18} style={{ marginLeft: 6 }}>
              licence
            </Caps>
          </div>
        </CardShell>
      </div>
    </AbsoluteFill>
  );
};

// ── Narrower ─────────────────────────────────────────────────────
// A chatbot answer is a paragraph; these models return one value from a set
// fixed in advance. The three examples are shown with the type of their
// answer on top, because the type is the thing a chatbot does not have.

const DecisionCard: React.FC<{
  type: string;
  input: string;
  inputSub: string;
  icon: IconName;
  options: string[];
  pick: number;
  at: number;
  optionsAt: number;
  pickAt: number;
  row?: boolean;
}> = ({ type, input, inputSub, icon, options, pick, at, optionsAt, pickAt, row }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 16);
  const p = ramp(frame, pickAt, 12);
  return (
    <div
      style={{
        width: 500,
        height: 640,
        boxSizing: "border-box",
        padding: 36,
        borderRadius: 26,
        background: "rgba(26, 30, 35, 0.9)",
        border: `2px solid ${p > 0 ? `${C.neon}88` : "rgba(160,170,178,0.2)"}`,
        boxShadow: p > 0 ? glow(C.neon, 0.5 * p) : "0 20px 60px rgba(0,0,0,0.4)",
        opacity: e,
        translate: `0px ${(1 - e) * 26}px`,
        display: "flex",
        flexDirection: "column",
        gap: 26,
      }}
    >
      <div style={{ fontFamily: F.mono, fontSize: 26, color: C.neon }}>{type}</div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "20px 22px",
          borderRadius: 16,
          background: C.panel,
        }}
      >
        <Icon name={icon} size={46} color={C.gray} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{input}</div>
          <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray }}>{inputSub}</div>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: row ? "row" : "column",
          gap: row ? 12 : 14,
          flexWrap: "wrap",
        }}
      >
        {options.map((o, i) => {
          const oe = ramp(frame, optionsAt + i * 4, 10);
          const isPick = i === pick && p > 0;
          return (
            <div
              key={o}
              style={{
                flex: row ? "1 0 0" : undefined,
                height: row ? 96 : 62,
                display: "flex",
                alignItems: "center",
                justifyContent: row ? "center" : "space-between",
                padding: row ? 0 : "0 22px",
                borderRadius: 12,
                border: `2px solid ${isPick ? C.neon : "rgba(160,170,178,0.22)"}`,
                background: isPick ? `${C.neon}24` : "transparent",
                boxShadow: isPick ? glow(C.neon, p) : "none",
                fontFamily: F.mono,
                fontSize: row ? 36 : 26,
                color: isPick ? C.white : C.gray,
                opacity: oe * (i === pick ? 1 : 1 - p * 0.55),
              }}
            >
              {o}
              {isPick && !row ? <Icon name="check" size={28} color={C.neon} strokeWidth={2.4} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ReplyLines = [1, 0.94, 0.98, 0.9, 0.62];

export const Narrower: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const struck = ramp(frame, r(32.1), 12);
  const narrow = ramp(frame, r(33.44), 20);
  const phaseB = r(35.08);

  return (
    <AbsoluteFill>
      <Phase from={0} to={phaseB + 6}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <div
            style={{
              position: "relative",
              width: 900,
              padding: 44,
              borderRadius: 26,
              background: "rgba(26, 30, 35, 0.9)",
              border: "2px solid rgba(160,170,178,0.2)",
              display: "flex",
              flexDirection: "column",
              gap: 26,
              opacity: ramp(frame, 0, 14) * (1 - narrow * 0.55),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Icon name="chat" size={34} color={C.gray} />
              <Caps>chat</Caps>
            </div>
            <div
              style={{
                alignSelf: "flex-end",
                padding: "16px 24px",
                borderRadius: "18px 18px 4px 18px",
                background: C.panel,
                fontFamily: F.regular,
                fontSize: 28,
                color: C.white,
              }}
            >
              Where should this ticket go?
            </div>
            <div
              style={{
                padding: "24px 28px",
                borderRadius: "18px 18px 18px 4px",
                border: "1px solid rgba(160,170,178,0.2)",
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              {ReplyLines.map((w, i) => (
                <div
                  key={i}
                  style={{
                    height: 14,
                    width: `${w * 100}%`,
                    borderRadius: 7,
                    background: "rgba(160,170,178,0.35)",
                    transformOrigin: "left center",
                    scale: `${ramp(frame, 6 + i * 4, 12) * (1 - narrow * 0.85)} 1`,
                  }}
                />
              ))}
            </div>
            <div
              style={{
                position: "absolute",
                left: -20,
                right: -20,
                top: "50%",
                height: 6,
                borderRadius: 3,
                background: C.danger,
                boxShadow: glow(C.danger, 1),
                transformOrigin: "left center",
                scale: `${struck} 1`,
                rotate: "-8deg",
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <Icon name="target" size={56} color={C.neon} style={{ opacity: narrow }} />
            <div
              style={{
                padding: "18px 40px",
                borderRadius: 999,
                border: `3px solid ${C.neon}`,
                background: `${C.neon}1F`,
                boxShadow: glow(C.neon, narrow),
                fontFamily: F.mono,
                fontSize: 40,
                color: C.white,
                opacity: narrow,
                translate: `${(1 - narrow) * -30}px 0px`,
              }}
            >
              billing
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={phaseB} to={r(44.78)}>
        <div style={{ display: "flex", gap: 44, alignItems: "flex-start" }}>
          <DecisionCard
            type="queue: enum"
            input="Support ticket"
            inputSub="#4821 · charged twice"
            icon="file"
            options={["billing", "technical", "account", "abuse"]}
            pick={0}
            at={phaseB}
            optionsAt={r(36.4)}
            pickAt={r(38.0)}
          />
          <DecisionCard
            type="allowed: bool"
            input="Refund request"
            inputSub="$1,240 · new account"
            icon="dollar"
            options={["allow", "deny"]}
            pick={1}
            at={r(41.54)}
            optionsAt={r(41.54) + 6}
            pickAt={r(42.5)}
          />
          <DecisionCard
            type="score: 1–5"
            input="Loan application"
            inputSub="risk tier"
            icon="chart"
            options={["1", "2", "3", "4", "5"]}
            pick={3}
            at={r(43.26)}
            optionsAt={r(43.26) + 4}
            pickAt={r(44.0)}
            row
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── TypedCalls ───────────────────────────────────────────────────
// The alternative the narration names — paragraph plus regex — next to the
// typed answer, then the four jobs this call quietly does in production.

const JOBS: { icon: IconName; title: string; t: number }[] = [
  { icon: "branch", title: "Routing", t: 52.68 },
  { icon: "shield", title: "Moderation", t: 53.5 },
  { icon: "alert", title: "Triage", t: 54.3 },
  { icon: "check", title: "Approvals", t: 55.0 },
];

export const TypedCalls: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const phaseB = r(52.68);
  const rx = ramp(frame, r(49.4), 14);
  const hope = ramp(frame, r(51.3), 12);
  const busAt = r(55.86);
  const bus = ramp(frame, busAt, 20);

  const mono = { fontFamily: F.mono, fontSize: 26, lineHeight: 1.6 } as const;

  return (
    <AbsoluteFill>
      <Phase from={0} to={phaseB + 6}>
        <div style={{ display: "flex", gap: 56, alignItems: "stretch" }}>
          <Panel delay={r(46.6)} accent={C.danger} width={880} padding={44}>
            <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
              <Caps color={C.gray}>LLM · free text</Caps>
              <div style={{ fontFamily: F.regular, fontSize: 28, lineHeight: 1.5, color: C.gray }}>
                Based on the message, this looks like it could be a billing problem, although the customer
                also mentions a failed login, so it might be better handled by…
              </div>
              <div style={{ height: 1, background: "rgba(160,170,178,0.2)" }} />
              <div style={{ ...mono, color: C.white, opacity: rx, translate: `0px ${(1 - rx) * 10}px` }}>
                re.search(<span style={{ color: C.qwen }}>r"billing|login"</span>, reply)
              </div>
              <div
                style={{
                  ...mono,
                  color: C.danger,
                  opacity: hope,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <Icon name="alert" size={30} color={C.danger} />2 matches · which one?
              </div>
            </div>
          </Panel>

          <Panel delay={r(44.9)} accent={C.neon} width={620} padding={44} active>
            <div style={{ display: "flex", flexDirection: "column", gap: 26, height: "100%" }}>
              <Caps color={C.neon}>typed decision</Caps>
              <div style={{ ...mono, fontSize: 30, color: C.white }}>
                {"{"}
                <br />
                &nbsp;&nbsp;<span style={{ color: C.gray }}>"label":</span>{" "}
                <span style={{ color: C.neon }}>"billing"</span>,
                <br />
                &nbsp;&nbsp;<span style={{ color: C.gray }}>"confidence":</span> 0.93
                <br />
                {"}"}
              </div>
              <div style={{ flex: 1 }} />
              <div style={{ display: "flex", gap: 12 }}>
                <Chip delay={r(45.8)} accent={C.neon} size={22}>
                  one of 4
                </Chip>
                <Chip delay={r(46.2)} accent={C.neon} size={22}>
                  no parsing
                </Chip>
              </div>
            </div>
          </Panel>
        </div>
      </Phase>

      <Phase from={phaseB} to={r(59.84)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0 }}>
          <div style={{ display: "flex", gap: 36 }}>
            {JOBS.map((j) => (
              <FeatureCard
                key={j.title}
                icon={<Icon name={j.icon} size={64} color={C.neon} />}
                title={j.title}
                delay={r(j.t)}
                width={340}
                height={260}
                align="center"
              />
            ))}
          </div>
          <div style={{ position: "relative", width: 1470, height: 200, opacity: bus }}>
            {JOBS.map((j, i) => (
              <div
                key={j.title}
                style={{
                  position: "absolute",
                  left: 170 + i * 376,
                  top: 0,
                  width: 2,
                  height: 110,
                  background: `linear-gradient(${C.neon}, ${C.teal})`,
                  opacity: ramp(frame, busAt + i * 3, 14),
                }}
              />
            ))}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 110,
                height: 4,
                borderRadius: 2,
                background: C.teal,
                boxShadow: glow(C.teal, 0.8),
              }}
            />
            {Array.from({ length: 22 }).map((_, i) => {
              const x = (frame * 7 + i * 67) % 1470;
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: x,
                    top: 106,
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    background: C.neon,
                    boxShadow: glow(C.neon, 0.8),
                    opacity: 0.35 + 0.65 * ((i * 37) % 10) / 10,
                  }}
                />
              );
            })}
            <Caps style={{ position: "absolute", left: 0, top: 140 }}>production traffic</Caps>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── YourLine ─────────────────────────────────────────────────────
// A leaderboard has rank, name and score, and no column for the one thing
// that decides this choice. Then the line itself: three questions sit on it,
// and "take that apart" splits each one down the rail.

const BOARD = [
  { rank: "1", w: 0.93, accent: JEV },
  { rank: "2", w: 0.9 },
  { rank: "3", w: 0.86 },
  { rank: "4", w: 0.84 },
  { rank: "5", w: 0.8 },
  { rank: "…", w: 0 },
  { rank: "33", w: 0.68, accent: LAYA },
];

const QUESTIONS: { icon: IconName; label: string; t: number; y: number }[] = [
  { icon: "box", label: "Who owns the model", t: 66.1, y: 0.27 },
  { icon: "database", label: "Who owns the data", t: 67.4, y: 0.5 },
  { icon: "bell", label: "Who gets paged · 3 AM", t: 68.8, y: 0.73 },
];

const SplitChip: React.FC<{ icon: IconName; label: string; at: number; apartAt: number }> = ({
  icon,
  label,
  at,
  apartAt,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  const apart = ramp(frame, apartAt, 20);
  const body = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "20px 34px",
        borderRadius: 999,
        background: C.bgDeep,
        border: `2px solid ${C.white}`,
        boxShadow: glow(C.white, 0.4),
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={icon} size={38} color={C.white} />
      <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{label}</div>
      <div style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>?</div>
    </div>
  );
  return (
    <div style={{ position: "relative", opacity: e, translate: `0px ${(1 - e) * 16}px` }}>
      <div style={{ visibility: "hidden" }}>{body}</div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          clipPath: "inset(-20px 50% -20px -20px)",
          translate: `${-apart * 70}px 0px`,
        }}
      >
        {body}
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          clipPath: "inset(-20px -20px -20px 50%)",
          translate: `${apart * 70}px 0px`,
        }}
      >
        {body}
      </div>
    </div>
  );
};

export const YourLine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const phaseB = r(64.56);
  const missing = ramp(frame, r(61.9), 18);

  return (
    <AbsoluteFill>
      <Phase from={0} to={phaseB + 6}>
        <Panel delay={0} width={1240} padding={48}>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 30, paddingBottom: 8 }}>
              <Caps style={{ width: 90 }}>rank</Caps>
              <Caps style={{ flex: 1 }}>score</Caps>
              <Caps color={C.neon} style={{ width: 300, textAlign: "center", opacity: missing }}>
                your constraints
              </Caps>
            </div>
            {BOARD.map((b, i) => {
              const e = ramp(frame, 4 + i * 4, 12);
              return (
                <div key={b.rank} style={{ display: "flex", alignItems: "center", gap: 30, height: 50, opacity: e }}>
                  <div
                    style={{
                      width: 90,
                      fontFamily: F.mono,
                      fontSize: 30,
                      color: b.accent ?? C.gray,
                    }}
                  >
                    {b.rank}
                  </div>
                  <div style={{ flex: 1, height: 22 }}>
                    {b.w > 0 ? (
                      <div
                        style={{
                          width: `${b.w * 100}%`,
                          height: 22,
                          borderRadius: 11,
                          background: b.accent ?? "rgba(160,170,178,0.3)",
                          boxShadow: b.accent ? glow(b.accent, 0.6) : "none",
                          transformOrigin: "left center",
                          scale: `${ramp(frame, 8 + i * 4, 20)} 1`,
                        }}
                      />
                    ) : null}
                  </div>
                  <div
                    style={{
                      width: 300,
                      height: 44,
                      borderRadius: 10,
                      border: `2px dashed ${C.neon}88`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.bold,
                      fontSize: 28,
                      color: C.neon,
                      opacity: missing * (b.w > 0 ? 1 : 0),
                      translate: `0px ${(1 - ramp(frame, r(61.9) + i * 3, 12)) * 10}px`,
                    }}
                  >
                    ?
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </Phase>

      <Phase from={phaseB} to={r(73.7)}>
        <div style={{ position: "relative", width: 1600, height: 660 }}>
          <Perimeter
            width={1600}
            height={660}
            delay={phaseB}
            lineAt={phaseB + 4}
            lineLabel="your line"
            insideLabel="You run it"
            outsideLabel="Someone else runs it"
          />
          {QUESTIONS.map((q) => (
            <div
              key={q.label}
              style={{
                position: "absolute",
                left: 800,
                top: q.y * 660,
                translate: "-50% -50%",
              }}
            >
              <SplitChip icon={q.icon} label={q.label} at={r(q.t)} apartAt={r(71.92)} />
            </div>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
