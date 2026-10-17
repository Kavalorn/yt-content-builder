import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Phase } from "../../shared/Scene";
import { StackedBars } from "../../shared/StackedBars";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, F, glow, textGlow } from "../../shared/theme";
import {
  DAILY,
  DAILY_MONTHS,
  DAILY_SHARE,
  MAY_MID_DAY,
  PEAK_DAY,
  QUIET_WEEK_DAY,
} from "../components/data";
import { Brand, GIT, GIT_LIGHT, GitTag, ScionMark, SourceLine, ramp } from "../components/kit";
import { off, rel, type SceneComponent } from "../timeline";

const hex = (i: number) => {
  const x = Math.sin(i * 91.17 + 7.3) * 1e6;
  return Math.floor(Math.abs(x)).toString(16).padStart(7, "0").slice(0, 7);
};

/** Dim columns of merge log racing upward behind the hero number: the
 * texture of thirty thousand merges, without asking anyone to read it. */
const MergeTicker: React.FC<{ side: "left" | "right"; speed: number }> = ({ side, speed }) => {
  const frame = useCurrentFrame();
  const lineH = 38;
  const lines = 40;
  const shift = (frame * speed) % (lines * lineH);
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        [side]: 70,
        width: 380,
        overflow: "hidden",
        opacity: 0.2,
        maskImage: "linear-gradient(180deg, transparent, black 25%, black 75%, transparent)",
      }}
    >
      <div style={{ translate: `0px ${-shift}px` }}>
        {Array.from({ length: lines * 2 }, (_, i) => {
          const k = (i % lines) + (side === "left" ? 0 : 100);
          return (
            <div
              key={i}
              style={{
                height: lineH,
                fontFamily: F.mono,
                fontSize: 21,
                color: k % 9 === 0 ? C.neon : C.gray,
                whiteSpace: "nowrap",
              }}
            >
              ✓ merged {hex(k)} → main
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** One block = 500 merged changes, stacked bottom-up in rows of five, so a
 * row is one normal May day and the column's height is the multiple. */
const MergeBlocks: React.FC<{
  count: number;
  at: number;
  over: number;
  color: string;
  size?: number;
}> = ({ count, at, over, color, size = 40 }) => {
  const frame = useCurrentFrame();
  const gap = 8;
  const whole = Math.ceil(count);
  return (
    <div
      style={{
        width: 5 * (size + gap),
        display: "flex",
        flexWrap: "wrap-reverse",
        gap,
      }}
    >
      {Array.from({ length: whole }, (_, i) => {
        const o = ramp(frame, at + (i / whole) * over, 6);
        const part = Math.min(1, count - i);
        return (
          <div key={i} style={{ width: size, height: size, opacity: o }}>
            <div
              style={{
                width: size * part,
                height: size,
                borderRadius: 6,
                background: `${color}55`,
                border: `2px solid ${color}`,
                boxSizing: "border-box",
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

export const Peak: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const dayFill = ramp(frame, r(6.56), 34);
  const slotOn = ramp(frame, r(14.0), 12);
  const claude = ramp(frame, r(16.12), 10);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(8.3)}>
        <MergeTicker side="left" speed={7} />
        <MergeTicker side="right" speed={5.5} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Brand name="anthropic" size={60} delay={r(0.7)} />
            <div style={{ opacity: ramp(frame, r(1.0)) }}>
              <div style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>monorepo</div>
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 4 }}>Sep 9, 2026</div>
            </div>
          </div>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 260,
              lineHeight: 1,
              marginTop: 40,
              color: C.white,
              fontVariantNumeric: "tabular-nums",
              textShadow: textGlow(C.neon, 1.1),
              opacity: ramp(frame, r(1.2), 8),
            }}
          >
            <CountUp to={30401} delay={r(1.3)} duration={off(4.4)} group />
          </div>
          <div style={{ marginTop: 18 }}>
            <Kicker delay={r(4.2)}>merged changes</Kicker>
          </div>

          <div style={{ marginTop: 70, width: 960, opacity: ramp(frame, r(6.4), 8) }}>
            <div style={{ display: "flex", gap: 6 }}>
              {Array.from({ length: 24 }, (_, h) => {
                const on = Math.max(0, Math.min(1, dayFill * 24 - h));
                return (
                  <div
                    key={h}
                    style={{
                      flex: 1,
                      height: 30,
                      borderRadius: 4,
                      background: on > 0 ? C.neon : C.panel,
                      opacity: 0.35 + on * 0.65,
                      boxShadow: on > 0.9 ? glow(C.neon, 0.25) : "none",
                    }}
                  />
                );
              })}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: 12,
                fontFamily: F.mono,
                fontSize: 22,
                color: C.gray,
              }}
            >
              <span>00:00</span>
              <span style={{ color: C.neon, opacity: dayFill }}>24 h</span>
              <span>24:00</span>
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(8.12)} to={r(16.92)}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 120, marginTop: 40 }}>
          {[
            { count: 5, at: r(8.5), over: 10, color: GIT_LIGHT, name: "May", value: "≈2,500", sub: "a normal day" },
            { count: 60.8, at: r(9.4), over: off(2.0), color: C.neon, name: "Sep 9", value: "30,401", sub: "one day" },
          ].map((col) => (
            <div key={col.name} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
              <MergeBlocks count={col.count} at={col.at} over={col.over} color={col.color} />
              <div style={{ textAlign: "center", opacity: ramp(frame, col.at) }}>
                <div style={{ fontFamily: F.bold, fontSize: 54, color: col.color === C.neon ? C.neon : C.white }}>
                  {col.value}
                </div>
                <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 4 }}>
                  {col.name} · {col.sub}
                </div>
              </div>
            </div>
          ))}

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", marginBottom: 117 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                opacity: ramp(frame, r(11.58)),
                translate: `${(1 - ramp(frame, r(11.58))) * -20}px 0px`,
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 616,
                  borderTop: `3px solid ${C.neon}`,
                  borderBottom: `3px solid ${C.neon}`,
                  borderRight: `3px solid ${C.neon}`,
                  borderRadius: "0 12px 12px 0",
                }}
              />
              <div>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 150,
                    lineHeight: 1,
                    color: C.neon,
                    textShadow: textGlow(C.neon, 1),
                  }}
                >
                  ×12
                </div>
                <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, marginTop: 10 }}>in 4 months</div>

                <div
                  style={{
                    position: "relative",
                    marginTop: 60,
                    width: 380,
                    height: 150,
                    borderRadius: 20,
                    border: `2px ${claude > 0 ? "solid" : "dashed"} ${claude > 0 ? "#D97757" : C.gray}`,
                    background: claude > 0 ? "rgba(217,119,87,0.10)" : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 22,
                    opacity: slotOn,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: 1 - claude,
                      fontFamily: F.mono,
                      fontSize: 56,
                      color: C.gray,
                    }}
                  >
                    ?
                  </div>
                  <Brand name="claude" size={84} delay={r(16.12)} />
                  <div
                    style={{
                      fontFamily: F.bold,
                      fontSize: 64,
                      color: C.white,
                      opacity: claude,
                    }}
                  >
                    Claude
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 60,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 12,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            opacity: ramp(frame, r(9.0)),
          }}
        >
          <div style={{ width: 22, height: 22, borderRadius: 5, border: `2px solid ${C.gray}` }} />= 500 merged changes
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const Vertical: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const git = ramp(frame, r(21.4), 14);
  const strain = interpolate(frame % 30, [0, 15, 30], [0.4, 1, 0.4]);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", marginTop: 30 }}>
        <StackedBars
          values={DAILY}
          share={DAILY_SHARE}
          kinds={[
            { label: "Pull requests", color: GIT },
            { label: "Antique change requests", color: C.neon },
          ]}
          max={35000}
          yTicks={[0, 10000, 20000, 30000]}
          format={(v) => (v === 0 ? "0" : `${v / 1000}k`)}
          xTicks={DAILY_MONTHS}
          avg={7}
          title="Changes merged per day · Anthropic monorepo"
          source="Anthropic engineering blog · redrawn"
          drawAt={r(17.2)}
          drawDuration={off(2.6)}
          callouts={[
            { index: MAY_MID_DAY, label: "≈2,500", sub: "May average", at: r(18.4), color: C.white, dx: -20, dy: 150 },
            { index: PEAK_DAY, label: "30,401", sub: "Sep 9", at: r(19.9), dx: -150, dy: 10 },
          ]}
          notes={[{ index: QUIET_WEEK_DAY, label: "Quiet week", at: r(20.4) }]}
          width={1720}
          height={800}
          delay={0}
        />

        {/* git, set against the part of the chart that went vertical */}
        <svg
          width={1720}
          height={800}
          style={{ position: "absolute", inset: 0, opacity: git, overflow: "visible" }}
        >
          <line
            x1={450}
            y1={215}
            x2={450 + (1500 - 450) * ramp(frame, r(21.9), 22)}
            y2={215 + (370 - 215) * ramp(frame, r(21.9), 22)}
            stroke={C.danger}
            strokeWidth={3}
            strokeDasharray="12 9"
          />
          <circle cx={1512} cy={372} r={10} fill={C.danger} opacity={ramp(frame, r(22.5), 8) * strain} />
        </svg>
        <div
          style={{
            position: "absolute",
            left: 140,
            top: 160,
            opacity: git,
            translate: `0px ${(1 - git) * 20}px`,
            padding: "22px 32px",
            borderRadius: 18,
            background: C.bgDeep,
            border: `2px solid ${C.danger}`,
            boxShadow: glow(C.danger, strain),
          }}
        >
          <GitTag size={64} delay={r(21.4)} />
        </div>
        <Brand name="claude" size={58} delay={r(17.4)} style={{ position: "absolute", right: 30, top: 76 }} />
      </div>
    </AbsoluteFill>
  );
};

export const Weight: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const slabs = 16;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 140 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Kicker delay={r(26.4)} accent={GIT_LIGHT}>
            history of main
          </Kicker>
          <div style={{ display: "flex", flexDirection: "column-reverse", gap: 7 }}>
            {Array.from({ length: slabs }, (_, i) => {
              const o = ramp(frame, r(26.5) + i * 4, 10);
              return (
                <div
                  key={i}
                  style={{
                    width: 420,
                    height: 24,
                    borderRadius: 6,
                    background: `${GIT_LIGHT}${i === slabs - 1 ? "66" : "26"}`,
                    border: `1.5px solid ${GIT_LIGHT}`,
                    opacity: o,
                    translate: `0px ${(1 - o) * -16}px`,
                  }}
                />
              );
            })}
          </div>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 110,
              color: C.white,
              lineHeight: 1,
              opacity: ramp(frame, r(28.3)),
            }}
          >
            ≈100 GB
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Kicker delay={r(30.8)}>CI checkouts · per day</Kicker>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 110,
              lineHeight: 1,
              color: C.neon,
              textShadow: textGlow(C.neon, 0.9),
              opacity: ramp(frame, r(31.0)),
            }}
          >
            <CountUp to={25} delay={r(31.0)} duration={off(2.4)} suffix="M" />
          </div>
          <UnitGrid
            cols={25}
            rows={10}
            cell={24}
            gap={6}
            unit="= 100,000 checkouts"
            delay={r(31.2)}
            litOver={off(2.4)}
          />
          <div style={{ display: "flex", gap: 16, marginTop: 6 }}>
            {["dev machines", "agent sandboxes", "research jobs"].map((t, i) => {
              const o = ramp(frame, r(34.8) + i * off(0.75));
              return (
                <div
                  key={t}
                  style={{
                    padding: "10px 20px",
                    borderRadius: 999,
                    border: `2px dashed ${C.gray}`,
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: C.gray,
                    opacity: o,
                    translate: `0px ${(1 - o) * 12}px`,
                  }}
                >
                  + {t}
                </div>
              );
            })}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, opacity: ramp(frame, r(36.6)) * 0.8 }}>
            not counted
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Traffic: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const term = (at: number, value: string, sub: string) => {
    const o = ramp(frame, at);
    return (
      <div style={{ textAlign: "center", opacity: o, translate: `0px ${(1 - o) * 18}px` }}>
        <div style={{ fontFamily: F.bold, fontSize: 104, lineHeight: 1, color: GIT_LIGHT }}>{value}</div>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 14 }}>{sub}</div>
      </div>
    );
  };
  const op = (at: number, glyph: string) => (
    <div style={{ fontFamily: F.bold, fontSize: 80, color: C.gray, opacity: ramp(frame, at), marginBottom: 40 }}>
      {glyph}
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 90 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        {term(r(38.8), "25 GB", "per full fetch")}
        {op(r(39.3), "×")}
        {term(r(39.5), "25M", "CI checkouts")}
        {op(r(40.0), "=")}
        <div style={{ textAlign: "center", opacity: ramp(frame, r(40.2)) }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 150,
              lineHeight: 1,
              color: C.danger,
              textShadow: textGlow(C.danger, 1),
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <CountUp to={600} delay={r(40.2)} duration={off(1.6)} prefix=">" suffix=" PB" />
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 14 }}>of traffic</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 18 }}>
        {days.map((d, i) => {
          const o = ramp(frame, r(42.44) + i * 3, 8);
          return (
            <div
              key={d}
              style={{
                width: 190,
                padding: "18px 0",
                borderRadius: 14,
                textAlign: "center",
                background: `rgba(255,107,107,${0.06 + o * 0.1})`,
                border: `2px solid ${C.danger}${o > 0.5 ? "cc" : "33"}`,
                opacity: 0.25 + o * 0.75,
              }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{d}</div>
              <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, marginTop: 6, opacity: o }}>600 PB</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const SevenPeople: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const move = ramp(frame, r(51.2), 26);
  const months = ramp(frame, r(51.4), off(2.0));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 64 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <Brand name="anthropic" size={92} delay={r(43.4)} />
          <div style={{ display: "flex", gap: 16 }}>
            {Array.from({ length: 7 }, (_, i) => {
              const o = ramp(frame, r(46.1) + i * 3, 10);
              return (
                <div key={i} style={{ opacity: o, translate: `0px ${(1 - o) * 18}px` }}>
                  <PersonGlyph size={84} color={C.neon} />
                </div>
              );
            })}
          </div>
          <div style={{ fontFamily: F.bold, fontSize: 70, color: C.white, opacity: ramp(frame, r(46.6)) }}>7</div>
        </div>

        <div style={{ position: "relative", width: 1400, height: 230 }}>
          {/* the two homes */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 520,
              height: 230,
              borderRadius: 22,
              border: `2px dashed ${GIT_LIGHT}`,
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "center",
              paddingTop: 22,
              boxSizing: "border-box",
              opacity: 0.5 + (1 - move) * 0.5,
            }}
          >
            <GitTag size={44} delay={r(43.6)} />
          </div>
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              width: 520,
              height: 230,
              borderRadius: 22,
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.3 + move * 0.5),
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "center",
              paddingTop: 18,
              boxSizing: "border-box",
              opacity: ramp(frame, r(49.9)),
            }}
          >
            <ScionMark size={54} delay={r(49.9)} />
          </div>
          {/* the monorepo travelling between them */}
          <div
            style={{
              position: "absolute",
              left: 60 + move * 880,
              top: 110,
              width: 400,
              height: 90,
              borderRadius: 14,
              background: C.panel,
              border: `2px solid ${move > 0.5 ? C.neon : GIT_LIGHT}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              fontFamily: F.mono,
              fontSize: 30,
              color: C.white,
              opacity: ramp(frame, r(43.8)),
            }}
          >
            <Icon name="folder" size={40} color={move > 0.5 ? C.neon : GIT_LIGHT} />
            monorepo
          </div>
        </div>

        <div style={{ width: 1400, opacity: ramp(frame, r(51.2)) }}>
          <div style={{ display: "flex", gap: 10 }}>
            {Array.from({ length: 5 }, (_, i) => {
              const on = Math.max(0, Math.min(1, months * 5 - i));
              return (
                <div key={i} style={{ flex: 1, height: 22, borderRadius: 5, background: C.panel, overflow: "hidden" }}>
                  <div style={{ width: `${on * 100}%`, height: "100%", background: C.neon }} />
                </div>
              );
            })}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginTop: 14, textAlign: "center" }}>
            5 months
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const SameWindow: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cards = [
    { icon: "eye" as const, title: "Antique", sub: "code review", at: r(55.6) },
    { icon: "code" as const, title: "Code search", sub: "the whole monorepo", at: r(57.2) },
    { icon: "lock" as const, title: "Access control", sub: "source control IAM", at: r(58.0) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
        <Kicker delay={r(53.7)}>shipped in the same 5 months</Kicker>
        <div style={{ display: "flex", gap: 40 }}>
          {cards.map((c) => (
            <FeatureCard
              key={c.title}
              icon={<Icon name={c.icon} size={56} color={C.neon} />}
              title={c.title}
              sub={c.sub}
              delay={c.at}
              width={460}
            />
          ))}
        </div>

        <div style={{ position: "relative", opacity: ramp(frame, r(58.9)) }}>
          <StackedBars
            values={DAILY}
            share={DAILY_SHARE}
            kinds={[
              { label: "Pull requests", color: GIT },
              { label: "Antique", color: C.neon },
            ]}
            legend={false}
            max={32000}
            width={1500}
            height={300}
            drawAt={r(59.0)}
            drawDuration={off(1.8)}
          />
          <div
            style={{
              position: "absolute",
              left: 140,
              top: 40,
              fontFamily: F.bold,
              fontSize: 96,
              color: C.neon,
              textShadow: textGlow(C.neon, 0.9),
              opacity: ramp(frame, r(60.2)),
            }}
          >
            ×10
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginLeft: 20 }}>merged per day</span>
          </div>
        </div>
      </div>
      <SourceLine opacity={ramp(frame, r(59.0))}>Anthropic engineering blog</SourceLine>
    </AbsoluteFill>
  );
};

export const Twist: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const copies = 10;
  const strike = ramp(frame, r(63.9), 12);
  const crack = ramp(frame, r(66.6), 16);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <GitTag size={92} delay={r(61.5)} />
          <div style={{ position: "relative", opacity: ramp(frame, r(63.0)) }}>
            <div
              style={{
                padding: "14px 34px",
                borderRadius: 999,
                border: `2px solid ${C.gray}`,
                fontFamily: F.bold,
                fontSize: 50,
                color: C.gray,
              }}
            >
              bad tool?
            </div>
            <div
              style={{
                position: "absolute",
                left: -10,
                top: "50%",
                height: 5,
                width: `calc(${strike * 100}% + 20px)`,
                background: C.danger,
                borderRadius: 3,
                boxShadow: glow(C.danger, 0.6),
              }}
            />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26, opacity: ramp(frame, r(65.1)) }}>
          <div style={{ display: "flex", gap: 18 }}>
            {Array.from({ length: copies }, (_, i) => {
              const o = ramp(frame, r(65.2) + i * 2, 8);
              return (
                <div
                  key={i}
                  style={{
                    width: 120,
                    padding: 10,
                    borderRadius: 12,
                    border: `2px solid ${crack > 0 ? C.danger : C.neon}`,
                    boxShadow: glow(crack > 0 ? C.danger : C.neon, 0.4),
                    opacity: o,
                    translate: `0px ${(1 - o) * 20}px`,
                    display: "flex",
                    flexDirection: "column-reverse",
                    gap: 5,
                  }}
                >
                  {Array.from({ length: 8 }, (_, k) => (
                    <div
                      key={k}
                      style={{
                        height: 14,
                        borderRadius: 3,
                        background: `${crack > 0 ? C.danger : C.neon}${k === 7 ? "aa" : "40"}`,
                      }}
                    />
                  ))}
                </div>
              );
            })}
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 34,
              color: C.white,
              letterSpacing: 2,
            }}
          >
            every clone = <span style={{ color: crack > 0 ? C.danger : C.neon }}>the whole repo</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
