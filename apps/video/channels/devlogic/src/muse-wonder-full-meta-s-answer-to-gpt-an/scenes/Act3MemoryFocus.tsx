import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { ControlLoop } from "../../shared/ControlLoop";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FocusRoute } from "../components/FocusRoute";
import { MetaLogo } from "../components/Marks";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Kicker over a big title — how each of the two pieces is introduced. */
const PieceHeader: React.FC<{ kicker: string; title: string; at: number }> = ({ kicker, title, at }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
    <Kicker delay={at}>{kicker}</Kicker>
    <Title size={96} delay={at + 4}>
      {title}
    </Title>
  </div>
);

/** A placeholder chat bubble: shape of a message, no words. */
const Bubble: React.FC<{ w: number; right?: boolean; dim?: boolean; h?: number; children?: React.ReactNode; color?: string }> = ({
  w,
  right = false,
  dim = false,
  h = 40,
  children,
  color,
}) => (
  <div style={{ display: "flex", justifyContent: right ? "flex-end" : "flex-start" }}>
    <div
      style={{
        width: w,
        minHeight: h,
        borderRadius: 14,
        background: color ? `${color}1F` : right ? `${C.teal}${dim ? "33" : "66"}` : `${C.panel}${dim ? "88" : "EE"}`,
        border: color ? `2px solid ${color}` : `1px solid ${C.gray}22`,
        boxShadow: color ? glow(color, 0.6) : "none",
        display: "flex",
        alignItems: "center",
        padding: children ? "10px 18px" : 0,
        fontFamily: F.mono,
        fontSize: 24,
        color: C.white,
      }}
    >
      {children}
    </div>
  </div>
);

const SESSIONS = ["SESSION 1 · MON", "SESSION 2 · WED", "SESSION 3 · FRI"];

// ── 148.12 · Piece one: Active Memory ───────────────────────────
export const ActiveMemory: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const END = r(162.2) + 30;
  const up = interpolate(frame, [r(152.4), r(153.2)], [0, 1], { ...clamp, easing: EASE });
  const down = interpolate(frame, [r(154.6), r(155.6)], [0, 1], { ...clamp, easing: EASE });
  const tether = interpolate(frame, [r(159.6), r(160.6)], [0, 1], { ...clamp, easing: EASE });
  const kept = frame >= r(160.6);

  // Geometry of the three-session strip.
  const W = 1500;
  const cardW = 460;
  const cardTop = 150;
  const x1 = cardW / 2;
  const x3 = W - cardW / 2;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(157.16)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <PieceHeader kicker="Piece one" title="Active Memory" at={r(148.6)} />

          <div style={{ position: "relative", width: W, height: 560 }}>
            {/* Memory rail */}
            <Reveal delay={r(150.8)} y={10} style={{ position: "absolute", left: 0, right: 0, top: 0 }}>
              <div
                style={{
                  height: 80,
                  borderRadius: 16,
                  border: `1px solid ${C.neon}55`,
                  background: `${C.neon}0D`,
                  display: "flex",
                  alignItems: "center",
                  gap: 24,
                  padding: "0 28px",
                }}
              >
                <Icon name="layers" size={36} color={C.neon} />
                <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 4, color: C.neon }}>MEMORY</span>
                <div style={{ flex: 1 }} />
                <div
                  style={{
                    opacity: up,
                    translate: `0px ${(1 - up) * 30}px`,
                    padding: "8px 20px",
                    borderRadius: 999,
                    background: C.neon,
                    color: C.bg,
                    fontFamily: F.mono,
                    fontSize: 24,
                  }}
                >
                  uses pnpm
                </div>
                <div
                  style={{
                    opacity: up,
                    translate: `0px ${(1 - up) * 30}px`,
                    padding: "8px 20px",
                    borderRadius: 999,
                    border: `1px solid ${C.neon}`,
                    color: C.neon,
                    fontFamily: F.mono,
                    fontSize: 24,
                  }}
                >
                  strict TypeScript
                </div>
              </div>
            </Reveal>

            <svg width={W} height={560} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
              <path
                d={`M ${x1} ${cardTop + 150} L ${x1} 80`}
                stroke={C.neon}
                strokeWidth={3}
                strokeDasharray="8 8"
                fill="none"
                opacity={up}
              />
              <path
                d={`M ${x3} 80 L ${x3} ${cardTop + 270}`}
                stroke={C.neon}
                strokeWidth={4}
                fill="none"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - down}
                style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }}
              />
            </svg>

            <div style={{ position: "absolute", left: 0, right: 0, top: cardTop, display: "flex", justifyContent: "space-between" }}>
              {SESSIONS.map((s, i) => (
                <Reveal key={s} delay={r(150.6) + i * 10} y={24}>
                  <div
                    style={{
                      width: cardW,
                      height: 390,
                      borderRadius: 20,
                      background: `${C.bg}F2`,
                      border: `1px solid ${C.gray}44`,
                      padding: 26,
                      display: "flex",
                      flexDirection: "column",
                      gap: 16,
                    }}
                  >
                    <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray }}>{s}</span>
                    {i === 0 ? (
                      <>
                        <Bubble w={300} right />
                        <Bubble w={360} />
                        <Bubble w={280} right color={up > 0 ? C.neon : undefined}>
                          I use pnpm
                        </Bubble>
                        <Bubble w={340} />
                      </>
                    ) : i === 1 ? (
                      <>
                        <Bubble w={260} right />
                        <Bubble w={380} />
                        <Bubble w={300} right />
                        <Bubble w={340} />
                      </>
                    ) : (
                      <>
                        <Bubble w={320} right />
                        <Bubble w={360} />
                        <Bubble w={240} right />
                        <Bubble w={360} color={down > 0.5 ? C.neon : undefined}>
                          pnpm add zod
                        </Bubble>
                      </>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(157.16)} to={END}>
        <div style={{ position: "relative", width: 1300, display: "flex", gap: 40 }}>
          {/* Message numbers and the tether between them */}
          <div style={{ width: 110, position: "relative" }}>
            <Reveal delay={r(157.3)} y={10} style={{ position: "absolute", top: 22, right: 0 }}>
              <span style={{ fontFamily: F.mono, fontSize: 30, color: C.neon }}>#1</span>
            </Reveal>
            <Reveal delay={r(159.2)} y={10} style={{ position: "absolute", bottom: 50, right: 0 }}>
              <span style={{ fontFamily: F.mono, fontSize: 30, color: kept ? C.neon : C.gray }}>#21</span>
            </Reveal>
            <div
              style={{
                position: "absolute",
                right: 20,
                top: 74,
                bottom: 100,
                width: 4,
                borderRadius: 2,
                background: C.neon,
                boxShadow: glow(C.neon, 0.8),
                scale: `1 ${tether}`,
                transformOrigin: "top center",
              }}
            />
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 18 }}>
            <Reveal delay={r(157.3)} y={16}>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 18 }}>
                <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.neon }}>REQUIREMENT</span>
                <Bubble w={620} right color={C.neon} h={76}>
                  Don&apos;t change the public API.
                </Bubble>
              </div>
            </Reveal>
            {[520, 700, 440, 640, 560].map((w, i) => (
              <Reveal key={i} delay={r(157.9) + i * 4} y={10}>
                <Bubble w={w} right={i % 2 === 1} dim h={44} />
              </Reveal>
            ))}
            <Reveal delay={r(158.4)} y={0}>
              <div style={{ textAlign: "center", fontFamily: F.mono, fontSize: 24, letterSpacing: 6, color: C.gray }}>
                · · · 19 MESSAGES · · ·
              </div>
            </Reveal>
            <Reveal delay={r(159.2)} y={16}>
              <div
                style={{
                  width: 820,
                  borderRadius: 16,
                  background: C.bgDeep,
                  border: `2px solid ${kept ? C.neon : `${C.gray}44`}`,
                  boxShadow: kept ? glow(C.neon, 0.6) : "none",
                  padding: "22px 28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  fontFamily: F.mono,
                  fontSize: 28,
                }}
              >
                <span style={{ color: C.gray }}>refactor(auth): internals only</span>
                <span style={{ color: kept ? C.neon : C.white, display: "flex", alignItems: "center", gap: 14 }}>
                  <Icon name="check" size={30} color={kept ? C.neon : C.gray} /> public API unchanged
                </span>
              </div>
            </Reveal>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 162.20 · Piece two: Active Focus ────────────────────────────
export const ActiveFocus: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 40 }}>
        <PieceHeader kicker="Piece two" title="Active Focus" at={r(162.3)} />
        <Reveal delay={r(164.2)} y={12}>
          <div
            style={{
              marginBottom: 22,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 22px",
              borderRadius: 999,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}14`,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 2,
              color: C.neon,
            }}
          >
            &gt;_ for developers
          </div>
        </Reveal>
      </div>

      <FocusRoute
        showAt={r(166.0)}
        straightAt={r(166.6)}
        detourAt={r(168.5)}
        throughAt={r(170.5)}
        infoAt={r(172.0)}
        askAt={r(174.6)}
        checkAt={r(176.3)}
        approveAt={r(177.9)}
        goalAt={r(178.8)}
        width={1600}
        height={520}
      />
    </AbsoluteFill>
  );
};

// ── 179.60 · Write access: a pull request, or a bad afternoon ───
export const WriteAccess: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const caret = Math.floor(frame / 15) % 2 === 0;

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 46 }}>
      <Reveal delay={r(179.7)} y={20}>
        <div
          style={{
            width: 1240,
            borderRadius: 18,
            background: C.bgDeep,
            border: `1px solid ${C.gray}44`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "14px 24px",
              background: C.panel,
              fontFamily: F.mono,
              fontSize: 22,
              color: C.gray,
              letterSpacing: 2,
            }}
          >
            <Icon name="lock" size={24} color={C.qwen} />
            <span>agent · your-repo</span>
            <div style={{ flex: 1 }} />
            <span style={{ color: C.qwen }}>WRITE ACCESS</span>
          </div>
          <div style={{ padding: "26px 34px", display: "flex", flexDirection: "column", gap: 14, fontFamily: F.mono, fontSize: 34 }}>
            <span style={{ color: C.white }}>
              <span style={{ color: C.neon }}>$ </span>git push --force origin main
            </span>
            <Reveal delay={r(181.0)} y={6}>
              <span style={{ color: C.qwen }}>
                Proceed? [y/N] <span style={{ opacity: caret ? 1 : 0 }}>▍</span>
              </span>
            </Reveal>
          </div>
        </div>
      </Reveal>

      <BranchFork
        delay={r(183.9)}
        width={1500}
        height={360}
        trunk={{ label: "Important action", sub: "write access" }}
        branches={[
          { label: "Pull request", sub: "checked in first", accent: C.neon },
          { label: "A very bad afternoon", sub: "just ran it", accent: C.danger },
        ]}
        active={0}
        activeAt={r(186.0)}
      />
    </AbsoluteFill>
  );
};

const TASKS = [0.92, 0.7, 1, 0.78, 0.86, 0.64];

// ── 187.84 · FocusBench, SWE-Marathon, and the loop ─────────────
export const TheLoop: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const END = r(211.02) + 30;
  const scope = interpolate(frame, [r(207.9), r(209.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(196.54)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <MetaLogo size={56} delay={r(187.9)} />
            <Kicker delay={r(188.0)}>How Meta measures it</Kicker>
          </div>
          <div style={{ display: "flex", gap: 60 }}>
            <FeatureCard
              delay={r(189.4)}
              width={640}
              height={340}
              icon={<Icon name="target" size={70} color={C.neon} />}
              title="FocusBench"
              value="Focus"
            />
            <FeatureCard
              delay={r(191.6)}
              width={640}
              height={340}
              icon={<Icon name="clock" size={70} color={C.neon} />}
              title="SWE-Marathon"
              value="Sustained execution"
              sub="long-running software projects"
            />
          </div>
        </div>
      </Phase>

      <Phase from={r(196.54)} to={END}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <Kicker delay={r(196.7)}>Trained on</Kicker>
            <div style={{ width: 900, display: "flex", flexDirection: "column", gap: 10 }}>
              {TASKS.map((t, i) => {
                const at = r(197.2) + i * 5;
                const p = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: EASE });
                const color = [C.neon, C.teal, C.white][i % 3];
                return (
                  <div
                    key={i}
                    style={{
                      width: `${t * 100}%`,
                      height: 14,
                      borderRadius: 7,
                      background: `linear-gradient(90deg, ${color}22, ${color}CC)`,
                      scale: `${p} 1`,
                      transformOrigin: "left center",
                    }}
                  />
                );
              })}
            </div>
          </div>

          <ControlLoop
            delay={r(199.0)}
            stagger={6}
            width={1560}
            height={300}
            stages={[
              { label: "Track requirements" },
              { label: "Edit across codebase" },
              { label: "Test" },
              { label: "Revise" },
            ]}
            returnLabel="repeat"
            returnAt={r(201.0)}
            runAt={r(203.4)}
            runEvery={120}
          />

          <Reveal delay={r(207.7)} y={14}>
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>small apps</span>
              <div style={{ width: 760, height: 12, borderRadius: 6, background: `${C.panel}CC`, position: "relative" }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: 6,
                    background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
                    boxShadow: glow(C.neon, 0.6),
                    scale: `${scope} 1`,
                    transformOrigin: "left center",
                  }}
                />
              </div>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.neon, textShadow: textGlow(C.neon, 0.5) }}>
                complex software
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 211.02 · Subscribe, then the objection ──────────────────────
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const END = r(219.65) + 30;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(217.62)}>
        <SubscribeCard delay={r(211.1)} pressAt={r(213.0)} />
      </Phase>

      <Phase from={r(217.62)} to={END}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Reveal delay={r(217.7)} y={20}>
            <div
              style={{
                width: 200,
                height: 200,
                borderRadius: 100,
                border: `4px solid ${C.qwen}`,
                boxShadow: glow(C.qwen, 0.8),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.display,
                fontSize: 130,
                color: C.qwen,
              }}
            >
              ?
            </div>
          </Reveal>
          <Reveal delay={r(218.0)} y={12}>
            <span style={{ fontFamily: F.mono, fontSize: 32, letterSpacing: 8, color: C.qwen }}>OBJECTION</span>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
