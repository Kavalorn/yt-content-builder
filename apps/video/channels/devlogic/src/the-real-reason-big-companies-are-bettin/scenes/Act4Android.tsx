import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { ShareStrip } from "../../shared/ShareStrip";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { CountUp, StatCard } from "../../shared/Stat";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { ReviewQueue } from "../components/ReviewQueue";
import { ramp, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const center: React.CSSProperties = { alignItems: "center", justifyContent: "center" };

/**
 * One heroic rewrite is a spike; the question is the long axis behind it.
 * Android fills that axis with years of production data, and the code it adds
 * is Rust instead of C and C++ — five million lines of it.
 */
export const HoldUp: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const spike = ramp(frame, at(256.7), 14);
  const axis = ramp(frame, at(258.4), 30);
  const years = ramp(frame, at(262.8), 40);
  const swap = ramp(frame, at(266.4), 16);
  const W = 1500;

  return (
    <AbsoluteFill style={{ ...center, gap: 90 }}>
      <div style={{ position: "relative", width: W, height: 260 }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 200,
            height: 3,
            background: C.gray,
            opacity: 0.6,
            transform: `scaleX(${axis})`,
            transformOrigin: "right center",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            width: W - 120,
            top: 120,
            height: 80,
            borderRadius: 8,
            border: `2px dashed ${C.gray}`,
            opacity: axis * (1 - years),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.display,
            fontSize: 60,
            color: C.gray,
          }}
        >
          years?
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            width: W - 120,
            top: 120,
            height: 80,
            borderRadius: 8,
            background: `linear-gradient(90deg, ${C.teal}66, ${C.neon}aa)`,
            boxShadow: glow(C.neon, 0.6),
            transform: `scaleX(${years})`,
            transformOrigin: "left center",
          }}
        />
        <div style={{ position: "absolute", left: 30, top: 0, display: "flex", gap: 30, alignItems: "center" }}>
          <Mark name="google" size={80} delay={at(262.4)} />
          <Mark name="android" size={80} delay={at(262.9)} />
          <Tag delay={at(263.4)} size={26} color={C.white}>
            years of production data
          </Tag>
        </div>
        <div
          style={{
            position: "absolute",
            right: 40,
            top: 200 - 180 * spike,
            width: 40,
            height: 180 * spike,
            borderRadius: 6,
            background: C.qwen,
            boxShadow: glow(C.qwen, 0.8),
          }}
        />
        <div style={{ position: "absolute", right: 0, top: 214, opacity: spike, width: 140, textAlign: "center" }}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.qwen }}>one rewrite</div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <Tag delay={at(265.3)} size={26}>
          new systems code
        </Tag>
        <div style={{ opacity: 1 - swap * 0.55 }}>
          <Mark name="cplusplus" size={88} delay={at(266.0)} label="C / C++" mute={swap} />
        </div>
        <div style={{ fontFamily: F.display, fontSize: 60, color: C.neon, opacity: swap }}>→</div>
        <Mark name="rust" size={88} delay={at(266.6)} label="Rust" />
        <div style={{ marginLeft: 40 }}>
          <StatCard
            value={
              <span>
                ~<CountUp to={5} delay={at(269.6)} duration={20} />M
              </span>
            }
            label="lines of Rust in Android"
            delay={at(269.6)}
            size={86}
            align="flex-start"
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 2025: memory-safety bugs drop under a fifth of Android's vulnerabilities. */
export const BelowTwenty: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 50, width: 1600 }}>
        <Mark name="android" size={72} delay={at(275.4)} />
        <div style={{ opacity: ramp(frame, at(275.6), 12) }}>
          <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>Android vulnerabilities · 2025</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>a first for the platform</div>
        </div>
      </div>
      <ShareStrip
        width={1600}
        height={130}
        slices={[
          { label: "memory safety", value: 19, display: "<20%", accent: C.danger, at: at(276.6), labelAt: at(277.4) },
          { label: "every other kind", value: 81, accent: C.panel, at: at(276.0) },
        ]}
        focus={0}
        focusAt={at(278.4)}
        dimOthers={0.6}
      />
    </AbsoluteFill>
  );
};

/**
 * The density gap at Android's scale, counted rather than charted: five
 * thousand cells for C and C++, and one for Rust, ringed so the eye can find it.
 */
export const FiveThousandToOne: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const one = ramp(frame, at(286.4), 14);
  // The ring breathes in brightness, not size: no slow scaling (rule 5).
  const pulse = 0.55 + 0.45 * Math.sin(frame / 6) ** 2;

  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 20 }}>
          <Mark name="cplusplus" size={64} delay={at(281.8)} label="C and C++" />
          <UnitGrid
            cols={100}
            rows={50}
            cell={8}
            gap={2}
            accent={C.danger}
            label="~5,000"
            sub="memory-safety bugs at 5M lines"
            litOver={60}
            delay={at(282.6)}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30, width: 300 }}>
          <Mark name="rust" size={64} delay={at(286.3)} label="Rust" />
          <div style={{ position: "relative", width: 160, height: 160, display: "flex", alignItems: "center", justifyContent: "center", opacity: one }}>
            <div
              style={{
                position: "absolute",
                width: 120,
                height: 120,
                borderRadius: 60,
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.8),
                opacity: pulse,
              }}
            />
            <div style={{ width: 8, height: 8, background: C.neon, boxShadow: glow(C.neon, 1) }} />
          </div>
          <div style={{ opacity: one, textAlign: "center" }}>
            <div style={{ fontFamily: F.display, fontSize: 80, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>~1</div>
            <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>expected</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BUF = 16;
const GUARD = 4;

/**
 * The first near miss, as memory: a write runs off the end of an image
 * decoder's buffer, hits the hardened allocator's guard and stops there. The
 * card says what it was; the chips say why it never mattered.
 */
export const NearMiss: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const write = interpolate(frame, [at(293.0), at(295.6)], [0, BUF + 1.2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const hit = write > BUF + 0.4;
  const cell = 64;

  return (
    <AbsoluteFill style={{ ...center, gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Mark name="google" size={70} delay={at(290.4)} />
        <Panel delay={at(290.6)} padding={28} width={760}>
          <div style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>CVE-2025-48530</div>
          <div style={{ fontFamily: F.mono, fontSize: 21, color: C.gray, marginTop: 8 }}>
            CrabbyAVIF · image decoder · unsafe Rust
          </div>
        </Panel>
      </div>

      <div style={{ position: "relative", opacity: ramp(frame, at(291.6), 14) }}>
        <div style={{ display: "flex", gap: 6 }}>
          {Array.from({ length: BUF + GUARD }, (_, i) => {
            const guard = i >= BUF;
            const filled = write > i + 0.5 && !guard;
            const struck = guard && i === BUF && hit;
            return (
              <div
                key={i}
                style={{
                  width: cell,
                  height: cell,
                  borderRadius: 6,
                  border: `2px solid ${guard ? (struck ? C.danger : C.gray) : C.teal}`,
                  background: guard
                    ? `repeating-linear-gradient(135deg, ${C.gray}44 0 6px, transparent 6px 14px)`
                    : filled
                      ? `${C.neon}88`
                      : "transparent",
                  boxShadow: struck ? glow(C.danger, 1.2) : undefined,
                }}
              />
            );
          })}
        </div>
        <div style={{ display: "flex", marginTop: 16, fontFamily: F.mono, fontSize: 22 }}>
          <div style={{ width: BUF * (cell + 6), color: C.teal }}>buffer</div>
          <div style={{ color: C.gray }}>guard · Scudo</div>
        </div>
        <div
          style={{
            position: "absolute",
            left: BUF * (cell + 6) - 30,
            top: -80,
            opacity: hit ? 1 : 0,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Icon name="shield" size={44} color={C.danger} />
          <span style={{ fontFamily: F.bold, fontSize: 28, color: C.danger }}>overflow stopped</span>
        </div>
      </div>

      <div style={{ display: "flex", gap: 40 }}>
        {[
          { text: "never in a public release", at: 297.5, android: false },
          { text: "unexploitable · hardened allocator", at: 299.6, android: true },
        ].map((c) => {
          const e = ramp(frame, at(c.at), 12);
          return (
            <div
              key={c.text}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 26px",
                borderRadius: 30,
                border: `1.5px solid ${C.neon}88`,
                opacity: e,
                translate: `0px ${(1 - e) * 12}px`,
              }}
            >
              <Icon name="check" size={30} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>{c.text}</span>
              {c.android ? <Mark name="android" size={40} delay={at(c.at)} /> : null}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Google's surprise: delivery, not security. Three measures of shipping a
 * change, each bar starting at C++'s length and collapsing to Rust's.
 */
export const Delivery: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const sec = ramp(frame, at(305.8), 12);
  const del = ramp(frame, at(307.6), 12);

  return (
    <AbsoluteFill style={{ ...center, gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <Mark name="google" size={72} delay={at(305.8)} />
        <span
          style={{
            fontFamily: F.display,
            fontSize: 76,
            color: C.gray,
            opacity: sec * (1 - del * 0.6),
            textDecoration: del > 0.5 ? "line-through" : "none",
          }}
        >
          security
        </span>
        <span style={{ fontFamily: F.display, fontSize: 76, color: C.neon, opacity: del, textShadow: textGlow(C.neon, 0.9) }}>
          delivery
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <div style={{ display: "flex", gap: 50, alignItems: "center" }}>
          <Mark name="cplusplus" size={56} delay={at(309.9)} label="C++" />
          <Mark name="rust" size={56} delay={at(310.4)} label="Rust" />
          <Tag delay={at(310.6)} size={22}>
            medium & large changes
          </Tag>
        </div>
        <SpeedupBars
          width={1500}
          beforeName="C++"
          afterName="Rust"
          beforeColor={C.gray}
          afterColor={C.neon}
          legend={false}
          rows={[
            { label: "rollback rate", before: 4, after: 1, beforeLabel: "C++", afterLabel: "Rust", factor: "4× lower", at: at(310.8), collapseAt: at(312.6), focus: true },
            { label: "revisions", before: 100, after: 80, beforeLabel: "C++", afterLabel: "Rust", factor: "−20%", at: at(316.2), collapseAt: at(317.4) },
            { label: "time in code review", before: 100, after: 75, beforeLabel: "C++", afterLabel: "Rust", factor: "−25%", at: at(318.4), collapseAt: at(319.6) },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * When the agent writes the code, typing is free and review is the queue.
 * Changes pile up in front of one reviewer; on Rust the review step runs a
 * quarter shorter and bounces back a quarter as often. Google's line closes it.
 */
export const Bottleneck: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const rust = ramp(frame, at(328.4), 14);

  return (
    <AbsoluteFill style={{ ...center, gap: 40 }}>
      <ReviewQueue
        startAt={at(322.4)}
        arriveEvery={9}
        before={{ every: 26, rollback: 0.3 }}
        after={{ every: 19, rollback: 0.075 }}
        switchAt={at(328.4)}
        width={1600}
        height={460}
        gateMark={<Mark name="rust" size={44} delay={at(328.4)} />}
      />
      <div style={{ display: "flex", gap: 60, opacity: rust, translate: `0px ${(1 - rust) * 14}px` }}>
        <Tag size={28} color={C.neon}>
          review −25%
        </Tag>
        <Tag size={28} color={C.neon}>
          rollbacks ÷4
        </Tag>
      </div>
      <div style={{ opacity: ramp(frame, at(331.4), 16), textAlign: "center", maxWidth: 1300 }}>
        <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, fontStyle: "italic" }}>
          “The safer path is now also the faster one.”
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 8 }}>Google · Android security blog</div>
      </div>
    </AbsoluteFill>
  );
};
