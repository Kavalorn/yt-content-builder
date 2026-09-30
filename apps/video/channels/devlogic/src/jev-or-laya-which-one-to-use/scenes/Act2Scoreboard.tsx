import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CodeBlock } from "../../shared/CodeBlock";
import { CoverageGrid } from "../../shared/CoverageGrid";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { Kicker, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { JEV, JevMark, LAYA, LayaMark } from "../components/Marks";
import { DecisionSet, MetricTable, RankRail } from "../components/Scoreboard";
import { Caps, ramp } from "../components/ui";

/** "JevBench" with the winner's name lit inside it — set up here, paid off
 * in the fine print. */
const BenchName: React.FC<{ size: number; lit?: number }> = ({ size, lit = 0 }) => (
  <span style={{ fontFamily: F.display, fontSize: size, lineHeight: 1, color: C.white }}>
    <span
      style={{
        color: JEV,
        textShadow: textGlow(JEV, 0.5 + lit),
        borderBottom: lit > 0 ? `4px solid ${JEV}` : "4px solid transparent",
      }}
    >
      Jev
    </span>
    Bench
  </span>
);

// ── Scoreboard ───────────────────────────────────────────────────

export const Scoreboard: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const name = ramp(frame, r(77.54), 16);
  const total = ramp(frame, r(84.62), 14);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 40, width: 1500 }}>
        <Kicker delay={r(74.38)}>The scoreboard</Kicker>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 34,
            opacity: name,
            translate: `0px ${(1 - name) * 18}px`,
          }}
        >
          <BenchName size={110} />
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginLeft: 16 }}>
            <Caps color={C.white} size={26} style={{ opacity: ramp(frame, r(79.6)) }}>
              v1.3
            </Caps>
            <Caps size={22} style={{ opacity: ramp(frame, r(81.0)) }}>
              checked 2026-09-22
            </Caps>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <RankRail count={52} delay={r(83.5)} width={1200} />
          <div style={{ opacity: ramp(frame, r(83.6)), marginTop: -20 }}>
            <div style={{ fontFamily: F.bold, fontSize: 64, color: C.white, lineHeight: 1 }}>52</div>
            <Caps size={19}>systems</Caps>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", gap: 60 }}>
          <DecisionSet
            cell={12}
            tiers={[
              { label: "easy", count: 72, color: "#4A5560", at: r(86.9) },
              { label: "standard", count: 96, color: C.teal, at: r(87.9) },
              { label: "judge-style", count: 146, color: C.gray, at: r(89.0) },
              { label: "hard", count: 220, color: C.white, at: r(90.7), strong: true },
            ]}
          />
          <div style={{ opacity: total, translate: `0px ${(1 - total) * 12}px`, marginLeft: "auto" }}>
            <div style={{ fontFamily: F.display, fontSize: 84, color: C.white, lineHeight: 1 }}>534</div>
            <Caps size={19} style={{ marginTop: 8 }}>
              typed decisions
            </Caps>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Standings ────────────────────────────────────────────────────

export const Standings: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <RankRail
          count={52}
          width={1500}
          lit={0.7}
          pins={[
            { index: 0, label: "#1", accent: JEV, at: r(92.6) },
            { index: 32, label: "#33", accent: LAYA, at: r(95.9) },
          ]}
        />
        <MetricTable
          width={1500}
          accentA={JEV}
          accentB={LAYA}
          headA={<JevMark size={66} delay={r(92.4)} />}
          headB={<LayaMark height={64} delay={r(95.68)} />}
          rows={[
            { label: "Composite", sub: "overall", a: "74.4", b: "54.4", av: 74.4, bv: 54.4, aAt: r(93.9), bAt: r(96.9) },
            { label: "Standard", sub: "cases right", a: "99%", b: "~73%", av: 99, bv: 73, aAt: r(99.9), bAt: r(102.2) },
            { label: "Hard", sub: "cases right", a: "74%", b: "34%", av: 74, bv: 34, aAt: r(105.0), bAt: r(105.7) },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── Calibration ──────────────────────────────────────────────────
// The score first, then what the score measures — a batch of answers all
// stamped "80% sure", and whether eight in ten of them hold — then where that
// number is spent: the automation threshold.

export const Calibration: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const b = r(112.9);
  const c = r(119.26);
  const conf = ramp(frame, r(113.9), 14);
  const held = ramp(frame, r(117.9), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={b + 6}>
        <div style={{ display: "flex", flexDirection: "column", gap: 60, width: 1500 }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <Kicker delay={r(107.3)}>The number to watch</Kicker>
              <Title delay={r(108.2)} size={96} align="left">
                Calibration
              </Title>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
              <JevMark size={60} delay={r(109.94)} />
              <LayaMark height={58} delay={r(111.6)} />
            </div>
          </div>
          <ScoreDuel
            width={1500}
            min={0}
            max={100}
            entries={[
              { label: "Jev", value: 82.7, accent: JEV, at: r(110.2) },
              { label: "Laya", value: 62.5, accent: LAYA, at: r(111.8) },
            ]}
            gap={{ a: 0, b: 1, label: "20.2 pts", at: r(112.2) }}
          />
        </div>
      </Phase>

      <Phase from={b} to={c + 6}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20, width: 460 }}>
            <Caps size={22}>model says</Caps>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 150,
                lineHeight: 1,
                color: C.white,
                opacity: conf,
                translate: `0px ${(1 - conf) * 16}px`,
              }}
            >
              80%
            </div>
            <Caps size={22} style={{ opacity: conf }}>
              sure · 100 answers
            </Caps>
            <div
              style={{
                marginTop: 30,
                display: "flex",
                alignItems: "center",
                gap: 16,
                opacity: held,
                translate: `0px ${(1 - held) * 12}px`,
              }}
            >
              <Icon name="check" size={44} color={C.neon} strokeWidth={2.4} />
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>
                80 right = honest
              </div>
            </div>
          </div>
          <CoverageGrid
            cols={10}
            rows={10}
            cell={52}
            gap={10}
            correct={80}
            wrong={20}
            accent={C.white}
            wrongColor={C.danger}
            resolveAt={r(116.2)}
            sweep={30}
            delay={b + 4}
            seed={3}
          />
        </div>
      </Phase>

      <Phase from={c} to={r(123.8)}>
        <CodeBlock
          title="auto-apply"
          width={1420}
          size={34}
          delay={c + 2}
          markAt={r(120.6)}
          lines={[
            { text: "decision = model.decide(ticket)" },
            { text: "if decision.confidence >= 0.80:", mark: "good", note: "0.80 has to mean 80%" },
            { text: "apply(decision)   # no human", indent: 2 },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── FinePrint ────────────────────────────────────────────────────

const Footnote: React.FC<{ n: string; at: number; children: React.ReactNode }> = ({ n, at, children }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 30,
        height: 96,
        paddingLeft: 10,
        opacity: e,
        translate: `0px ${(1 - e) * 16}px`,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: `2px solid ${C.gray}`,
          fontFamily: F.mono,
          fontSize: 26,
          color: C.white,
          flexShrink: 0,
        }}
      >
        {n}
      </div>
      {children}
    </div>
  );
};

const noteText: React.CSSProperties = { fontFamily: F.bold, fontSize: 42, color: C.white };

export const FinePrint: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const b = r(132.52);
  const star = ramp(frame, r(124.2), 12);
  const named = ramp(frame, r(131.2), 16);
  const hold = ramp(frame, r(132.9), 14);
  const sp = ramp(frame, r(134.8), 14);
  const strike = ramp(frame, r(135.8), 12);
  const next = ramp(frame, r(136.72), 16);
  const test = ramp(frame, r(139.2), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={b + 6}>
        <div style={{ display: "flex", flexDirection: "column", gap: 30, width: 1400 }}>
          <Panel delay={0} padding={40}>
            <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
              <BenchName size={70} lit={named} />
              <div style={{ flex: 1 }} />
              <div style={{ fontFamily: F.display, fontSize: 64, color: JEV }}>74.4</div>
              <div style={{ fontFamily: F.display, fontSize: 64, color: LAYA }}>54.4</div>
              <div
                style={{
                  fontFamily: F.display,
                  fontSize: 90,
                  color: C.white,
                  opacity: star,
                  textShadow: textGlow(C.white, star),
                  marginTop: -20,
                }}
              >
                *
              </div>
            </div>
          </Panel>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
            <Footnote n="1" at={r(125.0)}>
              <div style={noteText}>One decision set</div>
              <Caps size={20}>534 cases</Caps>
            </Footnote>
            <Footnote n="2" at={r(126.58)}>
              <LayaMark height={50} delay={r(126.58)} />
              <div style={noteText}>tested untuned</div>
              <Caps size={20}>no fine-tuning</Caps>
            </Footnote>
            <Footnote n="3" at={r(130.28)}>
              <div style={noteText}>Named after the winner</div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: named }}>
                <Icon name="repeat" size={36} color={JEV} />
                <JevMark size={46} delay={r(131.2)} />
              </div>
            </Footnote>
          </div>
        </div>
      </Phase>

      <Phase from={b} to={r(141.08)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 80 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                opacity: hold,
                padding: "14px 26px",
                borderRadius: 16,
                border: `2px solid ${C.panel}`,
              }}
            >
              <div style={{ fontFamily: F.display, fontSize: 48, color: JEV }}>74.4</div>
              <div style={{ fontFamily: F.display, fontSize: 48, color: LAYA }}>54.4</div>
              <Icon name="check" size={38} color={C.white} strokeWidth={2.4} />
            </div>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 80,
                color: C.neon,
                textShadow: textGlow(C.neon, sp),
                opacity: sp,
                translate: `0px ${(1 - sp) * 14}px`,
              }}
            >
              Starting point
            </div>
            <div style={{ position: "relative", opacity: ramp(frame, r(135.6), 10) }}>
              <div style={{ fontFamily: F.display, fontSize: 80, color: C.gray, opacity: 0.6 }}>verdict</div>
              <div
                style={{
                  position: "absolute",
                  left: -10,
                  right: -10,
                  top: "52%",
                  height: 6,
                  borderRadius: 3,
                  background: C.danger,
                  transformOrigin: "left center",
                  scale: `${strike} 1`,
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 40, opacity: next }}>
            <Panel delay={r(136.72)} accent={LAYA} width={560} padding={36}>
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <LayaMark height={56} delay={r(136.72)} />
                <Caps size={22}>untuned</Caps>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <Icon name="check" size={30} color={C.gray} />
                  <Caps size={20}>on the scoreboard</Caps>
                </div>
              </div>
            </Panel>
            <div
              style={{
                width: 120,
                height: 4,
                background: `linear-gradient(90deg, ${LAYA}33, ${LAYA})`,
                transformOrigin: "left center",
                scale: `${ramp(frame, r(137.6), 16)} 1`,
              }}
            />
            <div
              style={{
                width: 560,
                boxSizing: "border-box",
                padding: 36,
                borderRadius: 24,
                border: `3px dashed ${LAYA}`,
                background: `${LAYA}0D`,
                boxShadow: glow(LAYA, 0.5),
                opacity: ramp(frame, r(137.9), 14),
                translate: `0px ${(1 - ramp(frame, r(137.9), 14)) * 16}px`,
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              <LayaMark height={56} delay={r(137.9)} />
              <Caps size={22} color={LAYA}>
                fine-tuned · your labels
              </Caps>
              <div style={{ display: "flex", alignItems: "center", gap: 12, opacity: test }}>
                <Icon name="flask" size={30} color={LAYA} />
                <Caps size={20} color={C.white}>
                  needs its own test
                </Caps>
              </div>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
