import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AgentTui } from "../../shared/AgentTui";
import { BitWidth } from "../../shared/BitWidth";
import { FilmStrip } from "../../shared/FilmStrip";
import { Icon } from "../../shared/Icons";
import { MacStudio } from "../../shared/MacStudio";
import { MemoryStack } from "../../shared/MemoryStack";
import { ParamField } from "../../shared/ParamField";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { Desk } from "../components/Desk";
import { Mark } from "../components/Mark";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Apple mark + chip name, sitting on top of each Mac. */
const ChipTag: React.FC<{ at: number }> = ({ at }) => (
  <Reveal delay={at}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "10px 22px 10px 12px",
        borderRadius: 14,
        background: `${C.panel}ee`,
        border: `1px solid ${C.gray}44`,
      }}
    >
      <Mark name="apple" size={46} delay={at} />
      <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>M5 Ultra</span>
    </div>
  </Reveal>
);

/**
 * Two boxes, two 512 GB pools, then one pool: the gap between the two bars
 * fills and the two labels give way to one. Meta's own sentence for it closes
 * the scene, attributed.
 */
export const TwoMacs: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const mem = interpolate(frame, [t(143.6), t(144.8)], [0, 1], { ...clamp, easing: EASE });
  const merge = interpolate(frame, [t(149.66), t(150.7)], [0, 1], { ...clamp, easing: EASE });
  const quote = useEnter(t(152.76), 18);
  const W = 1040;
  const mac = 420;
  const lx = 0;
  const rx = W - mac;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={t(139.2)}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Mark name="meta" size={40} delay={t(139.2)} />
          <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.gray }}>META&apos;S RIG</span>
        </div>
      </Reveal>

      <div style={{ display: "flex", justifyContent: "space-between", width: W, alignItems: "flex-end" }}>
        <MacStudio width={mac} delay={t(139.4)} lit={mem}>
          <ChipTag at={t(140.4)} />
        </MacStudio>
        <MacStudio width={mac} delay={t(139.7)} lit={mem}>
          <ChipTag at={t(140.7)} />
        </MacStudio>
      </div>
      <Desk width={W + 140} delay={t(139.3)} />

      <div style={{ position: "relative", width: W, height: 120, marginTop: -30 }}>
        {[lx, rx].map((x) => (
          <div
            key={x}
            style={{
              position: "absolute",
              left: x,
              top: 54,
              width: mac,
              height: 46,
              borderRadius: 10,
              background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
              boxShadow: glow(C.neon, 0.5 * mem),
              transformOrigin: "left center",
              scale: `${mem} 1`,
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            left: mac - 2,
            top: 54,
            width: rx - mac + 4,
            height: 46,
            background: `linear-gradient(90deg, ${C.neon}, ${C.teal}, ${C.neon})`,
            scale: `${merge} 1`,
            boxShadow: glow(C.neon, 0.5 * merge),
          }}
        />
        {[lx, rx].map((x) => (
          <div
            key={`l-${x}`}
            style={{
              position: "absolute",
              left: x,
              width: mac,
              top: 0,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 36,
              color: C.white,
              opacity: mem * (1 - merge),
            }}
          >
            512 GB <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2 }}>UNIFIED</span>
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: -12,
            textAlign: "center",
            fontFamily: F.display,
            fontSize: 54,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.8),
            opacity: merge,
          }}
        >
          ≈1 TB
        </div>
      </div>

      <div style={{ height: 120, opacity: quote, translate: `0px ${(1 - quote) * 16}px`, textAlign: "center", maxWidth: 1400 }}>
        <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white, lineHeight: 1.3 }}>
          <span style={{ color: C.teal }}>“</span>two Mac Studios behave like{" "}
          <span style={{ color: C.neon }}>one supercomputer</span> with a terabyte of unified memory
          <span style={{ color: C.teal }}>”</span>
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray, marginTop: 12 }}>META · LAUNCH POST</div>
      </div>
    </AbsoluteFill>
  );
};

/** One equation line, printed under the bits it is about. */
const Sum: React.FC<{ bytes: string; result: string; color: string; at: number }> = ({ bytes, result, color, at }) => (
  <Reveal delay={at}>
    <div style={{ fontFamily: F.bold, fontSize: 58, color: C.white, display: "flex", gap: 22, alignItems: "baseline" }}>
      <span>816B</span>
      <span style={{ color: C.gray }}>×</span>
      <span>{bytes}</span>
      <span style={{ color: C.gray }}>≈</span>
      <span style={{ color, textShadow: textGlow(color, 0.7) }}>{result}</span>
    </div>
  </Reveal>
);

/**
 * The fit, as arithmetic and as geometry. At 16 bits per weight the model
 * runs off the end of the pool; at roughly a byte it fits. Both tracks share
 * one scale so the second is visibly the first, halved.
 */
export const DoTheMath: SceneComponent = ({ start }) => {
  const t = rel(start);
  const split = t(164.24);
  const scale = 1632 * 1.08;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 120, width: "100%", display: "flex", justifyContent: "center" }}>
        <Reveal delay={t(157.5)}>
          <Kicker>do the math</Kicker>
        </Reveal>
      </div>

      <Phase from={t(158.3)} to={split + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
          <BitWidth fields={[{ label: "16-bit", bits: 16, accent: C.qwen }]} label="one weight" total="2 bytes" delay={t(158.52)} cell={34} />
          <Sum bytes="2 bytes" result="1.63 TB" color={C.danger} at={t(159.6)} />
          <MemoryStack
            segments={[{ label: "Weights · 16-bit", gb: 1632, accent: C.qwen }]}
            capacity={1024}
            capacityLabel="2 × Mac Studio · ≈1 TB"
            scaleMax={scale}
            width={1500}
            height={86}
            delay={t(160.6)}
          />
        </div>
      </Phase>

      <Phase from={split} to={t(169.28) + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
          <BitWidth fields={[{ label: "≈8-bit", bits: 8, accent: C.neon }]} label="one weight" total="≤ 1 byte" delay={split + 4} cell={34} />
          <Sum bytes="≈1 byte" result="≈0.82 TB" color={C.neon} at={split + 14} />
          <MemoryStack
            segments={[{ label: "Weights · ≈1 byte", gb: 816, accent: C.neon }]}
            capacity={1024}
            capacityLabel="2 × Mac Studio · ≈1 TB"
            scaleMax={scale}
            width={1500}
            height={86}
            delay={split + 20}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Memory on the left, the chip on the right, and the 1.2 TB/s bus between
 * them — carrying only the lit slice. The two tags under it settle the point:
 * not the whole model, just the active part.
 */
export const Bandwidth: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const pipe = interpolate(frame, [t(170.0), t(171.0)], [0, 1], { ...clamp, easing: EASE });
  const every = 14;
  const route = t(171.2);
  const PW = 460;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <ParamField
          cells={816}
          cols={34}
          cell={11}
          gap={3}
          active={42}
          routeAt={route}
          rerouteEvery={every}
          revealOver={14}
          label="Unified memory"
          sub="816B weights"
          delay={t(169.4)}
          seed="bus"
        />

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, marginBottom: 80, opacity: pipe }}>
          <div style={{ fontFamily: F.display, fontSize: 56, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>1.2 TB/s</div>
          <svg width={PW} height={70}>
            <rect x={0} y={10} width={PW} height={50} rx={25} fill={C.bgDeep} stroke={`${C.neon}88`} strokeWidth={2} />
            {frame >= route
              ? Array.from({ length: 9 }, (_, i) => {
                  const x = ((frame * 9 + i * (PW / 9)) % PW) - 10;
                  return <rect key={i} x={x} y={27} width={26} height={16} rx={6} fill={C.neon} opacity={0.9} style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }} />;
                })
              : null}
          </svg>
          <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray }}>MEMORY BANDWIDTH</div>
        </div>

        <Reveal delay={t(169.9)}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, marginBottom: 80 }}>
            <div
              style={{
                width: 250,
                height: 250,
                borderRadius: 24,
                background: `linear-gradient(135deg, ${C.panel}, ${C.bgDeep})`,
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.7),
                display: "grid",
                gridTemplateColumns: "repeat(6, 1fr)",
                gap: 6,
                padding: 26,
              }}
            >
              {Array.from({ length: 36 }, (_, i) => (
                <div key={i} style={{ borderRadius: 3, background: (i * 5) % 7 < 2 ? `${C.neon}aa` : `${C.teal}55` }} />
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Mark name="apple" size={40} delay={t(169.9)} />
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>M5 Ultra</span>
            </div>
          </div>
        </Reveal>
      </div>

      <div style={{ display: "flex", gap: 40, height: 84 }}>
        <Reveal delay={t(177.42)}>
          <div
            style={{
              position: "relative",
              padding: "18px 34px",
              borderRadius: 14,
              border: `1px solid ${C.gray}55`,
              fontFamily: F.bold,
              fontSize: 38,
              color: C.gray,
            }}
          >
            all 816B
            <div style={{ position: "absolute", left: 18, right: 18, top: "50%", height: 4, background: C.danger, rotate: "-5deg" }} />
          </div>
        </Reveal>
        <Reveal delay={t(178.44)}>
          <div
            style={{
              padding: "18px 34px",
              borderRadius: 14,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}14`,
              boxShadow: glow(C.neon, 0.7),
              fontFamily: F.bold,
              fontSize: 38,
              color: C.white,
            }}
          >
            only the <span style={{ color: C.neon }}>42B</span> slice
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** A Mastodon-style timeline drawn in code, for the phone screen. */
const Timeline: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const fixed = interpolate(frame, [at, at + 14], [0, 1], clamp);
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: C.bgDeep, padding: "56px 18px 18px", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: `linear-gradient(135deg, #8EC5FF, #5A7BFF)` }} />
        <span style={{ fontFamily: F.bold, fontSize: 22, color: C.white }}>Ice Cubes</span>
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} style={{ display: "flex", gap: 12, padding: 12, borderRadius: 12, background: `${C.panel}aa` }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", background: i % 2 ? C.teal : "#5A7BFF", flexShrink: 0 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 7, flex: 1 }}>
            <div style={{ width: "45%", height: 8, borderRadius: 4, background: C.white, opacity: 0.8 }} />
            <div style={{ width: "95%", height: 6, borderRadius: 3, background: C.gray, opacity: 0.5 }} />
            <div style={{ width: `${60 + i * 7}%`, height: 6, borderRadius: 3, background: C.gray, opacity: 0.5 }} />
            {i === 1 ? (
              <div
                style={{
                  marginTop: 4,
                  alignSelf: "flex-start",
                  padding: "3px 10px",
                  borderRadius: 999,
                  fontFamily: F.mono,
                  fontSize: 13,
                  color: C.bg,
                  background: C.neon,
                  opacity: fixed,
                }}
              >
                NEW
              </div>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
};

const Done: React.FC<{ label: string; at: number }> = ({ label, at }) => (
  <Reveal delay={at} y={14}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "14px 26px",
        borderRadius: 999,
        border: `1.5px solid ${C.neon}`,
        background: `${C.neon}14`,
        fontFamily: F.bold,
        fontSize: 32,
        color: C.white,
      }}
    >
      <Icon name="check" size={32} color={C.neon} />
      {label}
    </div>
  </Reveal>
);

/**
 * The demo, on device: the agent's own terminal on the left, the app it was
 * working on, on the right, and the three outcomes ticked off underneath.
 */
export const IceCubes: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
        <AgentTui
          title="Muse Code"
          model="Muse Spark Open · local"
          width={1060}
          height={560}
          size={26}
          delay={t(180.1)}
          lines={[
            { kind: "user", text: "Fix the open bugs, add the feature, build it.", at: t(181.6) },
            { kind: "agent", text: "Reading the Ice Cubes project…", at: t(183.0) },
            { kind: "tool", text: "edit  Swift sources", at: t(184.4) },
            { kind: "tool", text: "add   new view", at: t(185.6) },
            { kind: "tool", text: "xcodebuild build", at: t(186.9) },
            { kind: "dim", text: "** BUILD SUCCEEDED **", at: t(188.6) },
          ]}
          status="2 × Mac Studio · no cloud"
        />
        <div style={{ display: "flex", gap: 22, height: 70 }}>
          <Done label="Bug fixes" at={t(189.92)} />
          <Done label="New features" at={t(190.7)} />
          <Done label="Full build" at={t(191.6)} />
        </div>
      </div>
      <Reveal delay={t(182.4)} x={30} y={0}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <PhoneFrame width={310} lit={0.6}>
            <Timeline at={t(190.7)} />
          </PhoneFrame>
          <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray }}>MASTODON · iOS</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The second demo: footage reviewed frame by frame, picks cropped to vertical. */
export const Resolve: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <FilmStrip
        frames={12}
        width={1600}
        scanAt={t(193.4)}
        scanOver={84}
        picks={[4, 9]}
        cropAt={t(196.6)}
        label="DaVinci Resolve · review"
        delay={t(192.9)}
        seed="resolve"
      />
    </AbsoluteFill>
  );
};

/** The subscribe beat, then the two numbers still owed. */
export const Subscribe: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <SubscribeCard pressAt={t(202.8)} delay={t(199.6)} />
      <div style={{ display: "flex", gap: 30, height: 80 }}>
        <Reveal delay={t(205.52)}>
          <div style={{ padding: "16px 30px", borderRadius: 14, border: `1px solid ${C.gray}55`, fontFamily: F.bold, fontSize: 36, color: C.white }}>
            1M <span style={{ color: C.gray }}>context</span>
          </div>
        </Reveal>
        <Reveal delay={t(205.9)}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 30px", borderRadius: 14, border: `1px solid ${C.gray}55`, fontFamily: F.bold, fontSize: 36, color: C.white }}>
            <Icon name="eye" size={36} color={C.neon} />
            <span style={{ color: C.gray }}>vision</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
