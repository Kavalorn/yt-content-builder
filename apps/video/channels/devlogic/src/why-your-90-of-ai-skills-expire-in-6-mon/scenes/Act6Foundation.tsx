import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CodeBlock } from "../../shared/CodeBlock";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { BUCKETS, Buckets } from "../components/Buckets";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Bucket three comes open; the first two stay open behind it. */
export const BucketThree: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Buckets revealAt={0} stagger={0} active={2} opened={[0, 1]} buckets={BUCKETS.map((b, i) => (i === 2 ? { ...b, openAt: r(359.7) } : b))} />
    </AbsoluteFill>
  );
};

const PW = 1400;
const PH = 600;

/** The paradox as two lines crossing on one axis: the cost of making things
 * falls, the value of knowing what to make rises. */
export const Paradox: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const a = interpolate(frame, [r(364.5), r(367.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const b = interpolate(frame, [r(368.2), r(370.8)], [0, 1], { ...clamp, easing: EASE_IO });
  const px = (x: number) => 60 + x * (PW - 420);
  const py = (v: number) => PH - 70 - v * (PH - 140);
  const path = (f: (x: number) => number) =>
    Array.from({ length: 60 }, (_, i) => `${i === 0 ? "M" : "L"} ${px(i / 59)} ${py(f(i / 59))}`).join(" ");
  const cost = (x: number) => 0.9 * Math.pow(1 - x, 2.2) + 0.03;
  const value = (x: number) => 0.15 + 0.8 * Math.pow(x, 1.6);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: PW, height: PH }}>
        <svg width={PW} height={PH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <line x1={px(0)} y1={py(0)} x2={px(1) + 30} y2={py(0)} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} />
          <text x={px(0)} y={py(0) + 48} fill={C.gray} fontFamily={F.mono} fontSize={24}>
            AI: smarter, cheaper →
          </text>
          <path d={path(cost)} fill="none" stroke={C.gray} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={`${a} 1`} />
          <path d={path(value)} fill="none" stroke={C.neon} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={`${b} 1`} style={{ filter: `drop-shadow(0 0 14px ${C.neon})` }} />
        </svg>
        <Reveal delay={r(366.8)} style={{ position: "absolute", left: px(1) + 30, top: py(cost(1)) - 40 }}>
          <div style={{ fontFamily: F.bold, fontSize: 38, color: C.gray, lineHeight: 1.1 }}>
            Cost to
            <br />
            create
          </div>
        </Reveal>
        <Reveal delay={r(370.2)} style={{ position: "absolute", left: px(1) + 30, top: py(value(1)) - 30 }}>
          <div style={{ fontFamily: F.bold, fontSize: 42, color: C.neon, lineHeight: 1.1, textShadow: textGlow(C.neon, 0.8) }}>
            Deep
            <br />
            expertise
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const STAGES = ["Create", "Direction", "Taste", "Verification", "Integration"];
const LIGHT = [0, 379.9, 380.3, 380.8, 381.5];

/**
 * The work as a pipe, each stage as wide as its throughput. Creation is the
 * narrow neck until it opens up; then the narrowest stretch — the bottleneck —
 * is everything after it. Particles crowd through the narrow parts, so the
 * neck is seen, not labelled.
 */
export const Bottleneck: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const open = interpolate(frame, [r(375.4), r(376.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const moved = interpolate(frame, [r(377.3), r(377.9)], [0, 1], clamp);
  const appear = interpolate(frame, [r(372.3), r(372.9)], [0, 1], clamp);
  const W = 1640;
  const H = 460;
  const cy = 250;
  const seg = 288;
  const gap = 50;
  const heights = STAGES.map((_, i) => (i === 0 ? 50 + open * 230 : 120));
  const xOf = (i: number) => i * (seg + gap);
  const hAt = (x: number) => {
    const i = Math.min(STAGES.length - 1, Math.floor(x / (seg + gap)));
    const local = x - xOf(i);
    if (local <= seg) return heights[i];
    return Math.min(heights[i], heights[Math.min(STAGES.length - 1, i + 1)]);
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: W, height: H + 120, opacity: appear }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {STAGES.map((s, i) => {
            const h = heights[i];
            const neck = i === 0 ? 1 - moved : moved;
            return (
              <g key={s}>
                {i < STAGES.length - 1 ? (
                  <rect
                    x={xOf(i) + seg - 2}
                    y={cy - Math.min(h, heights[i + 1]) / 2}
                    width={gap + 4}
                    height={Math.min(h, heights[i + 1])}
                    fill={`${C.teal}22`}
                  />
                ) : null}
                <rect
                  x={xOf(i)}
                  y={cy - h / 2}
                  width={seg}
                  height={h}
                  rx={Math.min(18, h / 2)}
                  fill={`${C.teal}22`}
                  stroke={neck > 0.5 ? C.danger : i === 0 ? C.neon : C.teal}
                  strokeWidth={3}
                />
              </g>
            );
          })}
          {Array.from({ length: 70 }, (_, k) => {
            const x = (frame * 9 + k * 97) % W;
            const lane = (((k * 37) % 70) / 69 - 0.5) * 0.8;
            return <circle key={k} cx={x} cy={cy + lane * hAt(x)} r={5} fill={C.neon} opacity={0.85} />;
          })}
        </svg>

        {/* Bottleneck markers: on Create first, then over the four after it. */}
        <div
          style={{
            position: "absolute",
            left: xOf(0),
            width: seg,
            top: 60,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 3,
            color: C.danger,
            opacity: 1 - moved,
          }}
        >
          BOTTLENECK
        </div>
        <div style={{ position: "absolute", left: xOf(0), width: seg, top: 56, textAlign: "center", fontFamily: F.bold, fontSize: 30, color: C.neon, opacity: open * moved }}>
          instant · ~free
        </div>
        <div
          style={{
            position: "absolute",
            left: xOf(1),
            right: 0,
            top: 64,
            height: 40,
            borderTop: `3px solid ${C.danger}`,
            borderLeft: `3px solid ${C.danger}`,
            borderRight: `3px solid ${C.danger}`,
            borderRadius: "10px 10px 0 0",
            opacity: moved,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div style={{ marginTop: -46, fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.danger, height: 30 }}>BOTTLENECK</div>
        </div>

        {STAGES.map((s, i) => {
          const lit = i > 0 && frame >= r(LIGHT[i]);
          return (
            <div
              key={s}
              style={{
                position: "absolute",
                left: xOf(i),
                width: seg,
                top: H + 10,
                textAlign: "center",
                fontFamily: F.bold,
                fontSize: 36,
                color: lit ? C.neon : C.white,
                textShadow: lit ? textGlow(C.neon, 0.8) : undefined,
              }}
            >
              {s}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const OutputCard: React.FC<{ at: number; title: string; children: React.ReactNode }> = ({ at, title, children }) => (
  <Reveal delay={at} duration={6}>
    <div
      style={{
        position: "relative",
        width: 470,
        height: 420,
        padding: 34,
        borderRadius: 24,
        background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
        border: `2px solid ${C.teal}88`,
        display: "flex",
        flexDirection: "column",
        gap: 22,
      }}
    >
      <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{title}</div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
      <div style={{ position: "absolute", right: -16, top: -18, padding: "6px 16px", borderRadius: 20, background: C.neon, fontFamily: F.mono, fontSize: 24, color: C.bgDeep, boxShadow: glow(C.neon, 0.8) }}>
        1 s
      </div>
    </div>
  </Reveal>
);

/** Code, a cut video scene and a layout — each one out in a second. */
export const OneSecond: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <OutputCard at={r(385.8)} title="Code">
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 14 }}>
          {[0.7, 0.9, 0.5, 0.8, 0.6, 0.75].map((w, i) => (
            <div key={i} style={{ marginLeft: (i % 3) * 26, height: 14, width: `${w * 80}%`, borderRadius: 7, background: i % 2 ? C.teal : `${C.neon}aa` }} />
          ))}
        </div>
      </OutputCard>
      <OutputCard at={r(387.6)} title="Video scene">
        <div style={{ display: "flex", gap: 10, padding: 12, borderRadius: 10, background: C.bgDeep }}>
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ width: 110, height: 150, borderRadius: 6, background: `linear-gradient(180deg, ${C.teal}66, ${C.panel})`, border: `1px solid ${C.gray}44` }} />
          ))}
        </div>
      </OutputCard>
      <OutputCard at={r(388.8)} title="Layout">
        <div style={{ width: "100%", height: 230, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ height: 34, borderRadius: 6, border: `2px solid ${C.gray}88` }} />
          <div style={{ flex: 1, display: "flex", gap: 12 }}>
            <div style={{ flex: 2, borderRadius: 6, border: `2px solid ${C.gray}88` }} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ flex: 1, borderRadius: 6, border: `2px solid ${C.gray}88` }} />
              <div style={{ flex: 1, borderRadius: 6, border: `2px solid ${C.gray}88` }} />
            </div>
          </div>
        </div>
      </OutputCard>
    </AbsoluteFill>
  );
};

const RW = 760;
const RH = 440;

/**
 * What only the specialist catches: the injectable, unbounded query in
 * generated code, and the retention cliff in a generated video with broken
 * pacing.
 */
export const ExpertSees: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [r(399.6), r(401.6)], [0, 1], { ...clamp, easing: EASE_IO });
  const rx = (x: number) => 50 + x * (RW - 80);
  const ry = (v: number) => RH - 50 - v * (RH - 90);
  const curve = (f: (x: number) => number) =>
    Array.from({ length: 60 }, (_, i) => `${i === 0 ? "M" : "L"} ${rx(i / 59)} ${ry(f(i / 59))}`).join(" ");
  const healthy = (x: number) => 1 - 0.45 * Math.pow(x, 0.6);
  const broken = (x: number) => (x < 0.08 ? 1 - x * 1.5 : 0.88 * Math.exp(-(x - 0.08) * 9) + 0.06);

  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ width: 1720 }}>
        <Kicker delay={r(391.4)}>The specialist&apos;s eye</Kicker>
      </div>
      <div style={{ display: "flex", gap: 60, alignItems: "flex-start" }}>
        <CodeBlock
          delay={r(392.0)}
          markAt={r(395.6)}
          title="generated.ts"
          width={900}
          size={25}
          lines={[
            { text: "export async function getOrders(req) {" },
            { text: "const id = req.query.id;", indent: 1 },
            { text: "const rows = await db.query(", indent: 1 },
            { text: "`SELECT * FROM orders WHERE user = ${id}`", indent: 2, mark: "bad", note: "injectable" },
            { text: ");", indent: 1 },
            { text: "return rows.map(enrich);", indent: 1, mark: "bad", note: "no limit · dies under load" },
            { text: "}" },
          ]}
        />
        <Reveal delay={r(399.2)}>
          <div style={{ width: RW, padding: "24px 0", borderRadius: 24, background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`, border: `2px solid ${C.teal}66` }}>
            <div style={{ padding: "0 34px", display: "flex", justifyContent: "space-between", fontFamily: F.bold, fontSize: 32, color: C.white }}>
              Audience retention
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>generated video</span>
            </div>
            <div style={{ position: "relative", width: RW, height: RH }}>
              <svg width={RW} height={RH} style={{ position: "absolute", inset: 0 }}>
                <line x1={rx(0)} y1={ry(0)} x2={rx(1)} y2={ry(0)} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} />
                <path d={curve(healthy)} fill="none" stroke={C.teal} strokeWidth={4} strokeDasharray="10 10" opacity={0.8} />
                <path d={curve(broken)} fill="none" stroke={C.danger} strokeWidth={6} pathLength={1} strokeDasharray={`${draw} 1`} style={{ filter: `drop-shadow(0 0 10px ${C.danger})` }} />
              </svg>
              <Reveal delay={r(402.6)} style={{ position: "absolute", left: rx(0.2), top: ry(0.5) }}>
                <div style={{ fontFamily: F.bold, fontSize: 34, color: C.danger, textShadow: textGlow(C.danger, 0.6) }}>pacing broken</div>
              </Reveal>
              <Reveal delay={r(400.0)} style={{ position: "absolute", left: rx(0.62), top: ry(healthy(0.62)) - 46 }}>
                <div style={{ fontFamily: F.mono, fontSize: 22, color: C.teal }}>healthy</div>
              </Reveal>
            </div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const FOUNDATIONS: { label: string; icon: IconName; at: number }[] = [
  { label: "Systems thinking", icon: "branch", at: 405.2 },
  { label: "Architecture", icon: "layers", at: 406.4 },
  { label: "Human psychology", icon: "users", at: 407.3 },
  { label: "Laws of physics", icon: "bolt", at: 408.6 },
  { label: "Logic", icon: "code", at: 409.5 },
  { label: "Security", icon: "shield", at: 410.2 },
];

const Block: React.FC<{ children: React.ReactNode; color: string; struck?: number }> = ({ children, color, struck = 0 }) => (
  <div
    style={{
      position: "relative",
      width: 380,
      height: 130,
      borderRadius: 20,
      background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
      border: `2px solid ${color}`,
      boxShadow: glow(color, 0.4),
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
      fontFamily: F.bold,
      fontSize: 36,
      color: C.white,
    }}
  >
    {children}
    <div style={{ position: "absolute", left: 20, right: 20, top: "50%", height: 6, borderRadius: 3, background: C.danger, scale: `${struck} 1`, transformOrigin: "left center" }} />
  </div>
);

/**
 * The foundations, brick by brick, swept by time and untouched; then AI as a
 * multiplier applied to two different bases — ten times one, replacement for
 * the other.
 */
export const Multiplier: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sweep = interpolate(frame, [r(411.4), r(413.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const grow = interpolate(frame, [r(415.2), r(420.6)], [0, 1], { ...clamp, easing: EASE_IO });
  const times = 1 + Math.round(grow * 9);
  const struck = interpolate(frame, [r(426.4), r(427.0)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(413.96)} style={{ flexDirection: "column", gap: 50 }}>
        <div style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(3, 480px)", gap: 30 }}>
          {FOUNDATIONS.map((f) => (
            <Reveal key={f.label} delay={r(f.at)}>
              <div
                style={{
                  height: 150,
                  borderRadius: 18,
                  background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
                  border: `2px solid ${C.neon}aa`,
                  boxShadow: glow(C.neon, 0.5),
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  padding: "0 34px",
                  fontFamily: F.bold,
                  fontSize: 38,
                  color: C.white,
                }}
              >
                <Icon name={f.icon} size={52} color={C.neon} /> {f.label}
              </div>
            </Reveal>
          ))}
          {sweep > 0 && sweep < 1 ? (
            <div
              style={{
                position: "absolute",
                top: -20,
                bottom: -20,
                left: `${sweep * 100}%`,
                width: 4,
                background: C.white,
                boxShadow: glow(C.white, 1),
              }}
            />
          ) : null}
        </div>
        <Reveal delay={r(411.4)}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.mono, fontSize: 28, color: C.gray }}>
            <Icon name="clock" size={34} color={C.gray} /> 10+ years · still standing
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(413.96)} to={r(429.13) + 10} style={{ flexDirection: "column", gap: 80, alignItems: "flex-start", paddingLeft: 170 }}>
        <Kicker delay={r(414.2)}>AI · force multiplier</Kicker>
        <Reveal delay={r(414.4)} style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <Block color={C.neon}>
            <Icon name="layers" size={44} color={C.neon} /> Foundations
          </Block>
          <div style={{ fontFamily: F.bold, fontSize: 70, color: C.gray }}>×</div>
          <Block color={C.teal}>
            <Icon name="sparkle" size={44} color={C.neon} /> AI
          </Block>
          <div style={{ fontFamily: F.bold, fontSize: 70, color: C.gray }}>=</div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ height: 70, width: 60 + grow * 340, borderRadius: 14, background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`, boxShadow: glow(C.neon, 1) }} />
            <div style={{ fontFamily: F.bold, fontSize: 80, color: C.neon, textShadow: textGlow(C.neon, 1) }}>{times}×</div>
          </div>
        </Reveal>
        <Reveal delay={r(422.3)} style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <Block color={C.gray} struck={struck}>
            <Icon name="pointer" size={44} color={C.gray} /> Surface buttons
          </Block>
          <div style={{ fontFamily: F.bold, fontSize: 70, color: C.gray }}>×</div>
          <Block color={C.teal}>
            <Icon name="sparkle" size={44} color={C.neon} /> AI
          </Block>
          <div style={{ fontFamily: F.bold, fontSize: 70, color: C.gray }}>=</div>
          <Reveal delay={r(426.4)}>
            <div style={{ fontFamily: F.bold, fontSize: 72, color: C.danger, textShadow: textGlow(C.danger, 1) }}>Replaced</div>
          </Reveal>
        </Reveal>
      </Phase>
    </AbsoluteFill>
  );
};
