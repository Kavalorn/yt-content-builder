import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { BarCompare } from "../../shared/BarCompare";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { Sandbox } from "../../shared/Sandbox";
import { Phase } from "../../shared/Scene";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { Terminal } from "../../shared/Terminal";
import { Kicker } from "../../shared/Type";
import { WinBoard, type WinContest } from "../../shared/WinBoard";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ColdBars } from "../components/ColdBars";
import { DIR, LFM, LfmMark, NAME, ParamBlock, QWEN, QwenMark } from "../components/models";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The eight benchmarks of Liquid's agentic table, in the order act 3 calls them. */
export const BENCHES = [
  "AutomationBench",
  "LiveClaw",
  "ToolSandbox",
  "τ³-Bench Banking",
  "BFCLv4",
  "PinchBench",
  "WebArena Verified",
  "SWE-Bench Verified",
] as const;

// ── 0.00 · The number, before the names ─────────────────────────
export const ColdScore: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingTop: 60 }}>
      <ColdBars
        left={{ value: 27.69, color: LFM, tag: "Smaller model" }}
        right={{ value: 8.72, color: QWEN, tag: "Bigger model" }}
        max={29}
        height={540}
        growAt={r(0.25)}
        label="AutomationBench · agentic"
        labelAt={r(6.3)}
        ratio="3.2×"
        ratioAt={r(8.9)}
        tagAt={r(11.0)}
      />
    </AbsoluteFill>
  );
};

/** Value + quiet label, the spec line under each corner. */
const Spec: React.FC<{ value: string; label: string; color: string; delay: number }> = ({
  value,
  label,
  color,
  delay,
}) => (
  <Reveal delay={delay} y={16}>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <span style={{ fontFamily: F.bold, fontSize: 76, color, textShadow: textGlow(color, 0.6), lineHeight: 1 }}>
        {value}
      </span>
      <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3, textTransform: "uppercase" }}>
        {label}
      </span>
    </div>
  </Reveal>
);

const Corner: React.FC<{
  marks: React.ReactNode;
  name: string;
  maker: string;
  color: string;
  at: number;
  block: React.ReactNode;
  total: string;
  active: string;
  totalAt: number;
  activeAt: number;
}> = ({ marks, name, maker, color, at, block, total, active, totalAt, activeAt }) => (
  <div style={{ width: 760, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
    <Reveal delay={at} y={18}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div style={{ display: "flex", gap: 26, alignItems: "center", height: 92 }}>{marks}</div>
        <span style={{ fontFamily: F.bold, fontSize: 62, color: C.white, whiteSpace: "nowrap" }}>{name}</span>
        <span style={{ fontFamily: F.mono, fontSize: 26, color, letterSpacing: 5, textTransform: "uppercase" }}>
          {maker}
        </span>
      </div>
    </Reveal>
    <div style={{ height: 310, display: "flex", alignItems: "flex-end" }}>{block}</div>
    <div style={{ display: "flex", gap: 90 }}>
      <Spec value={total} label="total" color={C.white} delay={totalAt} />
      <Spec value={active} label="active / token" color={color} delay={activeAt} />
    </div>
  </div>
);

// ── 13.00 · One corner, the other corner ────────────────────────
export const TwoCorners: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const div = interpolate(frame, [r(22.3), r(22.9)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "stretch", gap: 120 }}>
        <Corner
          marks={<LfmMark size={88} delay={r(13.1)} />}
          name={NAME.lfm}
          maker="Liquid AI"
          color={LFM}
          at={r(13.1)}
          block={<ParamBlock total={24} active={2} cols={6} accent={LFM} cell={56} delay={r(16.8)} litAt={r(19.4)} />}
          total="24B"
          active="2B"
          totalAt={r(17.2)}
          activeAt={r(19.4)}
        />
        <div
          style={{
            width: 2,
            background: `linear-gradient(180deg, transparent, ${C.gray}88, transparent)`,
            transformOrigin: "center",
            scale: `1 ${div}`,
          }}
        />
        <Corner
          marks={
            <>
              <Logo name="alibabadotcom" dir={DIR} size={84} delay={r(22.6)} />
              <QwenMark size={84} delay={r(23.4)} />
            </>
          }
          name={NAME.qwen}
          maker="Alibaba"
          color={QWEN}
          at={r(22.6)}
          block={<ParamBlock total={35} active={3} cols={7} accent={QWEN} cell={56} delay={r(25.8)} litAt={r(27.4)} />}
          total="35B"
          active="3B"
          totalAt={r(26.0)}
          activeAt={r(27.4)}
        />
      </div>
    </AbsoluteFill>
  );
};

export const EIGHT: WinContest[] = BENCHES.map((label, i) => ({
  label,
  winner: i < 5 ? 0 : 1,
  sub: i === 3 || i === 4 ? "tie" : undefined,
}));

// ── 29.32 · Fifty percent more compute… and it does not sweep ───
export const FiveOfEight: SceneComponent = ({ start }) => {
  const r = rel(start);
  const flip = r(37.6);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(35.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <ScoreDuel
            title="Compute per token"
            sub="active parameters"
            entries={[
              { label: "LFM2.5", value: 2, display: "2B", accent: LFM, mark: <LfmMark size={58} /> },
              { label: "Qwen3.6", value: 3, display: "3B", accent: QWEN, mark: <QwenMark size={58} /> },
            ]}
            min={0}
            max={3.6}
            width={1560}
            barHeight={84}
            lead={1}
            leadAt={r(30.6)}
            gap={{ a: 0, b: 1, label: "+50%", at: r(30.4), color: QWEN }}
            delay={r(29.4)}
          />
          <Reveal delay={r(32.7)} y={14}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 4 }}>EXPECTED</span>
              {Array.from({ length: 8 }, (_, i) => (
                <div
                  key={i}
                  style={{
                    width: 64,
                    height: 40,
                    borderRadius: 8,
                    background: `${QWEN}55`,
                    border: `1.5px solid ${QWEN}`,
                  }}
                />
              ))}
              <span style={{ fontFamily: F.bold, fontSize: 34, color: QWEN }}>8 — 0</span>
            </div>
          </Reveal>
        </div>
      </Phase>
      <Phase from={r(35.5)} to={r(42.42)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Kicker delay={r(36.3)}>8 agentic · tool-use benchmarks</Kicker>
          <WinBoard
            sides={[
              { label: "LFM2.5", accent: LFM },
              { label: "Qwen3.6", accent: QWEN },
            ]}
            contests={EIGHT.map((c, i) => ({ ...c, at: flip + i * 9 }))}
            cols={4}
            tileWidth={390}
            tileHeight={170}
            tallyAt={r(36.4)}
            focusSide={0}
            focusAt={r(40.2)}
            delay={r(35.7)}
            stagger={3}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 42.42 · Faster, and lighter ─────────────────────────────────
export const FasterLighter: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 140 }}>
        <Reveal delay={r(42.6)} y={22}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <Icon name="bolt" size={86} color={LFM} />
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <span style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>up to</span>
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 220,
                  lineHeight: 1,
                  color: LFM,
                  textShadow: textGlow(LFM, 1.2),
                  letterSpacing: -4,
                }}
              >
                1.7×
              </span>
            </div>
            <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, letterSpacing: 5 }}>
              FASTER ON-DEVICE
            </span>
          </div>
        </Reveal>
        <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
          <Kicker delay={r(46.4)}>memory to run it</Kicker>
          <BarCompare
            items={[
              { label: "LFM2.5", value: 15, display: "15 GB", accent: LFM },
              { label: "Qwen3.6", value: 22, display: "22 GB", accent: QWEN },
            ]}
            max={24}
            width={820}
            barHeight={70}
            delay={r(46.6)}
            stagger={6}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A report page reduced to rows of scores, with one row that is not a score. */
const ReportPage: React.FC<{ at: number; oddAt: number }> = ({ at, oddAt }) => {
  const frame = useCurrentFrame();
  const odd = interpolate(frame, [oddAt, oddAt + 14], [0, 1], { ...clamp, easing: EASE });
  const rows = [62, 48, 71, 55, 66, 44];
  return (
    <Reveal delay={at} y={26}>
      <div
        style={{
          width: 1100,
          padding: "50px 60px",
          borderRadius: 24,
          background: `${C.panel}dd`,
          border: `1px solid ${C.gray}33`,
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 10 }}>
          <LfmMark size={56} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{NAME.lfm}</span>
          <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3 }}>· RELEASE REPORT</span>
        </div>
        {rows.map((w, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 30, opacity: 1 - odd * 0.6 }}>
            <div style={{ width: `${w}%`, height: 18, borderRadius: 9, background: `${C.gray}38` }} />
            <div style={{ flex: 1 }} />
            <span style={{ fontFamily: F.mono, fontSize: 28, color: `${C.gray}aa` }}>
              {(40 + ((i * 17) % 50)).toFixed(2)}
            </span>
          </div>
        ))}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            padding: "22px 26px",
            borderRadius: 14,
            border: `2px solid ${C.qwen}`,
            background: `${C.qwen}${Math.round(odd * 40).toString(16).padStart(2, "0")}`,
            boxShadow: glow(C.qwen, odd),
            opacity: 0.35 + odd * 0.65,
          }}
        >
          <Icon name="eye" size={40} color={C.qwen} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ width: "88%", height: 16, borderRadius: 8, background: `${C.qwen}88` }} />
            <div style={{ width: "54%", height: 16, borderRadius: 8, background: `${C.qwen}66` }} />
          </div>
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.qwen }}>—</span>
        </div>
      </div>
    </Reveal>
  );
};

// ── 48.64 · It started cheating, then saw the walls ─────────────
export const ItCheated: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(51.9)}>
        <ReportPage at={r(48.7)} oddAt={r(50.2)} />
      </Phase>
      <Phase from={r(51.8)} to={r(62.3)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <Kicker delay={r(51.9)} accent={C.qwen}>
            during training
          </Kicker>
          <Sandbox
            width={1640}
            height={780}
            boxWidth={900}
            boxHeight={500}
            wallAt={r(59.3)}
            noticeAt={r(60.5)}
            noticeY={0.32}
            accent={LFM}
            delay={r(51.9)}
          >
            <Terminal
              title="agent · task 41"
              width={820}
              fontSize={27}
              typeAt={r(54.7)}
              cps={34}
              accent={C.qwen}
              lines={[
                "git log --all -p | grep -i answer",
                "# commit 3f9a2c1  final answer, task 41",
                "$ curl pypi.org/simple/ | grep task-41",
                "# 1 match",
              ]}
            />
          </Sandbox>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 62.30 · Real upset, or a well-chosen chart? ─────────────────
export const TakeItApart: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(66.1)}>
        <BalanceScale
          left={{ label: "Real upset", icon: "target", accent: LFM, weights: ["5 of 8", "1.7×"], at: r(62.5) }}
          right={{ label: "Picked chart", icon: "eye", accent: C.gray, weights: ["vendor-run", "8 picked"], at: r(63.6) }}
          from={-0.45}
          tilt={0}
          tiltAt={r(64.4)}
          width={1300}
          height={620}
          delay={r(62.4)}
        />
      </Phase>
      <Phase from={r(66.0)} to={r(68.64)}>
        <WinBoard
          sides={[
            { label: "LFM2.5", accent: LFM },
            { label: "Qwen3.6", accent: QWEN },
          ]}
          contests={BENCHES.map((label) => ({ label, winner: null }))}
          cols={4}
          tileWidth={390}
          tileHeight={170}
          tally={false}
          delay={r(66.1)}
          stagger={4}
        />
      </Phase>
    </AbsoluteFill>
  );
};
