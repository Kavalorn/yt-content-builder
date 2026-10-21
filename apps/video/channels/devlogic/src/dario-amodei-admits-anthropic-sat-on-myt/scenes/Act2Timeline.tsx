import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { ChapterCard } from "../../shared/ChapterCard";
import { Deluge } from "../../shared/Deluge";
import { FlowChain } from "../../shared/FlowChain";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Kicker } from "../../shared/Type";
import { AnthropicMark, ClaudeMark, DIR, Lit, WordTile } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Pill: React.FC<{ icon: IconName; children: React.ReactNode; at: number; color?: string; size?: number }> = ({
  icon,
  children,
  at,
  color = C.neon,
  size = 34,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: `${size * 0.45}px ${size}px`,
        borderRadius: 16,
        border: `2px solid ${color}`,
        background: `${color}14`,
        boxShadow: glow(color, e * 0.8),
        fontFamily: F.bold,
        fontSize: size,
        letterSpacing: size * 0.12,
        textTransform: "uppercase",
        color: C.white,
        opacity: e,
        translate: `0px ${(1 - e) * 18}px`,
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={icon} size={size * 1.25} color={color} />
      {children}
    </div>
  );
};

const Reveal: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  return <div style={{ opacity: e, translate: `0px ${(1 - e) * 14}px` }}>{children}</div>;
};

/** A logo (or a wordmark when no file exists) with the partner's name under it. */
const Partner: React.FC<{ name: string; file?: string; plate?: boolean; at: number }> = ({ name, file, plate, at }) =>
  file ? (
    <Logo name={file} dir={DIR} plate={plate} size={110} delay={at} label={name} />
  ) : (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <WordTile text={name} size={110} delay={at} />
      <Reveal at={at}>
        <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, textTransform: "uppercase", color: C.gray }}>
          {name}
        </span>
      </Reveal>
    </div>
  );

const RowLabel: React.FC<{ at: number; children: React.ReactNode; color?: string }> = ({ at, children, color = C.gray }) => (
  <Reveal at={at}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        fontFamily: F.mono,
        fontSize: 26,
        letterSpacing: 5,
        textTransform: "uppercase",
        color,
      }}
    >
      {children}
    </div>
  </Reveal>
);

const TRADE_BAR = 1000;

const TradeRow: React.FC<{ label: React.ReactNode; children: React.ReactNode }> = ({ label, children }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
    <div style={{ width: 400, display: "flex", alignItems: "center", gap: 18, justifyContent: "flex-end" }}>{label}</div>
    <div style={{ position: "relative", width: TRADE_BAR, height: 64 }}>{children}</div>
  </div>
);

// ── 70.67 · "Here's the timeline … February … partners … Glasswing … June."
export const Rollout: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const filled = interpolate(
    frame,
    [r(74.8), r(76.0), r(84.3), r(86.0), r(94.5), r(96.0)],
    [0, 1, 1, 3, 3, 5],
    { ...clamp, easing: EASE_IO },
  );
  const cal = interpolate(frame, [r(74.5), r(74.5) + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(74.5)}>
        <ChapterCard index="02" title="The timeline" />
      </Phase>

      <div style={{ position: "absolute", left: 210, top: 150, opacity: cal }}>
        <CalendarStrip
          from={{ year: 2026, month: 2 }}
          months={5}
          filled={filled}
          marks={[
            { at: 0.5, label: "in house", color: C.neon, delay: r(74.8) },
            { at: 2.5, label: "Glasswing", color: C.white, delay: r(84.4) },
            { at: 4.5, label: "everyone", color: C.neon, strong: true, delay: r(94.6) },
          ]}
          spans={[{ from: 0, to: 4, label: "partners only", color: C.teal, delay: r(78.3) }]}
          width={1500}
          years={false}
          delay={r(74.5)}
        />
      </div>

      {/* February: in house */}
      <Phase from={r(74.5)} to={r(78.1)} style={{ top: 200 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <AnthropicMark size={130} delay={r(74.7)} />
          <Reveal at={r(75.2)}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: F.bold, fontSize: 80, color: C.white }}>
                <ClaudeMark size={70} />
                Mythos-class
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 28, letterSpacing: 5, color: C.gray, textTransform: "uppercase" }}>
                <Icon name="lock" size={30} color={C.gray} />
                in house only
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>

      {/* limited partners, one job */}
      <Phase from={r(78.0)} to={r(84.4)} style={{ top: 200, gap: 60 }}>
        <div style={{ display: "flex", gap: 26 }}>
          {Array.from({ length: 6 }, (_, i) => (
            <Reveal key={i} at={r(78.6) + i * 4}>
              <div
                style={{
                  width: 130,
                  height: 130,
                  borderRadius: 24,
                  background: "rgba(42, 50, 58, 0.85)",
                  border: `2px solid ${C.teal}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="users" size={58} color={C.white} />
              </div>
            </Reveal>
          ))}
        </div>
        <Pill icon="shield" at={r(82.87)} size={46}>
          cyber defense
        </Pill>
      </Phase>

      {/* April: Project Glasswing */}
      <Phase from={r(84.3)} to={r(94.6)} style={{ top: 200, gap: 64 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Reveal at={r(84.6)}>
            <span style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 26, letterSpacing: 5, color: C.gray, textTransform: "uppercase" }}>
              <Icon name="eye" size={32} color={C.gray} />
              shown publicly ·
            </span>
          </Reveal>
          <Reveal at={r(88.2)}>
            <span style={{ fontFamily: F.bold, fontSize: 76, color: C.white, textShadow: textGlow(C.neon, 0.4) }}>
              Project <span style={{ color: C.neon }}>Glasswing</span>
            </span>
          </Reveal>
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 54 }}>
          <Partner name="Amazon" at={r(89.6)} />
          <Partner name="Apple" file="apple" plate at={r(90.2)} />
          <Partner name="Microsoft" file="microsoft" plate at={r(90.8)} />
          <Partner name="Google" file="google" at={r(91.4)} />
          <Partner name="CrowdStrike" at={r(92.0)} />
          <Partner name="Linux Foundation" file="linux" at={r(92.7)} />
        </div>
      </Phase>

      {/* June: general availability */}
      <Phase from={r(94.5)} to={r(100.09) + 10} style={{ top: 200, gap: 60 }}>
        <Reveal at={r(94.7)}>
          <span style={{ fontFamily: F.bold, fontSize: 84, color: C.white }}>General availability</span>
        </Reveal>
        <div style={{ display: "flex", gap: 30 }}>
          <Pill icon="cpu" at={r(95.3)} color={C.white} size={30}>
            developers
          </Pill>
          <Pill icon="dollar" at={r(95.6)} color={C.white} size={30}>
            customers
          </Pill>
          <Pill icon="globe" at={r(95.9)} color={C.white} size={30}>
            public
          </Pill>
        </div>
        <Pill icon="shield" at={r(97.4)} color={C.teal} size={34}>
          stronger cyber safeguards
        </Pill>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 100.09 · "If you've worked in security … coordinated disclosure … with an entire model."
export const Disclosure: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const waiting = interpolate(frame, [r(115.6), r(115.6) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Kicker delay={r(100.3)}>A familiar shape</Kicker>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <RowLabel at={r(102.97)}>
          <Icon name="shield" size={30} color={C.gray} />
          coordinated disclosure
        </RowLabel>
        <FlowChain
          nodes={[
            { label: "Find a bug", sub: "vulnerability" },
            { label: "Tell vendor", sub: "quietly" },
            { label: "Patch", sub: "time to fix" },
            { label: "Go public", sub: "only then" },
          ]}
          delays={[r(104.9), r(106.4), r(107.9), r(109.5)]}
          accent={C.teal}
          nodeWidth={300}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <RowLabel at={r(111.11)} color={C.neon}>
          <ClaudeMark size={36} />
          Mythos · a whole model
        </RowLabel>
        <FlowChain
          nodes={[
            { label: "Model ready", sub: "February" },
            { label: "Defenders", sub: "first", accent: C.neon },
            { label: "Safeguards", sub: "built" },
            { label: "Everyone", sub: "June" },
          ]}
          delays={[r(111.5), r(112.1), r(112.7), r(113.3)]}
          accent={C.neon}
          nodeWidth={300}
        />
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "12px 26px",
          borderRadius: 14,
          border: `1.5px solid ${C.danger}88`,
          fontFamily: F.mono,
          fontSize: 26,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: C.danger,
          opacity: waiting,
          translate: `0px ${(1 - waiting) * 14}px`,
        }}
      >
        <Icon name="clock" size={30} color={C.danger} />
        would-be abusers · still waiting
      </div>
    </AbsoluteFill>
  );
};

// ── 118.03 · "That's the whole trade … handed defenders a head start, and paid for it with its own."
export const Trade: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const give = interpolate(frame, [r(121.0), r(121.0) + 30], [0, 1], { ...clamp, easing: EASE_IO });
  const pay = interpolate(frame, [r(122.6), r(122.6) + 30], [0, 1], { ...clamp, easing: EASE_IO });
  const rows = interpolate(frame, [r(118.4), r(118.4) + 16], [0, 1], { ...clamp, easing: EASE });
  const barW = TRADE_BAR;
  const defenders = 0.18 + 0.36 * give;
  const lead = 0.92 - 0.36 * pay;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Kicker delay={r(118.2)}>The trade</Kicker>
      <div style={{ display: "flex", flexDirection: "column", gap: 56, opacity: rows }}>
        <TradeRow
          label={
            <>
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Defenders</span>
              <Icon name="shield" size={54} color={C.teal} />
            </>
          }
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              height: 64,
              width: defenders * barW,
              borderRadius: 12,
              background: `linear-gradient(90deg, ${C.teal}55, ${C.teal})`,
              boxShadow: glow(C.teal, 0.4 + give),
            }}
          />
          <div
            style={{
              position: "absolute",
              left: defenders * barW + 24,
              top: 14,
              fontFamily: F.mono,
              fontSize: 26,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: C.teal,
              opacity: give,
              whiteSpace: "nowrap",
            }}
          >
            + head start
          </div>
        </TradeRow>
        <TradeRow
          label={
            <>
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Anthropic</span>
              <AnthropicMark size={64} delay={r(120.07)} />
            </>
          }
        >
          <div
            style={{
              position: "absolute",
              left: 0.56 * barW,
              top: 0,
              height: 64,
              width: 0.36 * barW,
              borderRadius: 12,
              border: `2px dashed ${C.qwen}`,
              background: `repeating-linear-gradient(135deg, ${C.qwen}55 0 8px, transparent 8px 16px)`,
              opacity: pay,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              height: 64,
              width: lead * barW,
              borderRadius: 12,
              background: `linear-gradient(90deg, ${C.neon}33, ${C.neon})`,
              boxShadow: glow(C.neon, 0.8),
              display: "flex",
              alignItems: "center",
              paddingLeft: 24,
              boxSizing: "border-box",
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: C.bg,
            }}
          >
            lead
          </div>
          <div
            style={{
              position: "absolute",
              left: 0.56 * barW,
              width: 0.36 * barW,
              top: 80,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: C.qwen,
              opacity: pay,
            }}
          >
            paid
          </div>
        </TradeRow>
      </div>
    </AbsoluteFill>
  );
};

// ── 124.11 · "… secured their infrastructure before … a deluge … coming anyway, from everywhere."
export const DelugeScene: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 10 }}>
      <Deluge
        nodes={12}
        cols={6}
        secured={[0, 7, 2, 9, 4, 11, 1, 6, 10, 3]}
        secureAt={r(128.0)}
        secureEvery={8}
        waveAt={r(136.2)}
        waveOver={200}
        count={170}
        waveLabel="widely available cyber-capable models"
        waveLabelAt={r(135.73)}
        securedLabel="secured first"
        breachedLabel="caught open"
        width={1560}
        height={640}
        delay={r(124.3)}
      />
      <QuoteBlock source="Dario Amodei" delay={r(126.7)} size={38} maxWidth={1500}>
        …many companies secured their cyber infrastructure before the{" "}
        <Lit at={r(134.71)} accent={C.danger}>
          deluge
        </Lit>{" "}
        of widely available cyber-capable models
      </QuoteBlock>
    </AbsoluteFill>
  );
};
