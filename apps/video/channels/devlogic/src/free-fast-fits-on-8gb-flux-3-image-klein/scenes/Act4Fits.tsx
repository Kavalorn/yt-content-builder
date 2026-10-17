import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BitWidth } from "../../shared/BitWidth";
import { ChapterCard } from "../../shared/ChapterCard";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { LaptopFrame } from "../../shared/LaptopFrame";
import { Logo } from "../../shared/Logo";
import { Perimeter } from "../../shared/Perimeter";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SlotFit } from "../../shared/SlotFit";
import { CountUp } from "../../shared/Stat";
import { Highlight, Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CanvasMock } from "../components/CanvasMock";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DIR = "yt-video-59";

const BF16 = [
  { label: "sign", bits: 1 },
  { label: "exponent", bits: 8 },
  { label: "mantissa", bits: 7 },
];
const FP8 = [
  { label: "sign", bits: 1 },
  { label: "exp", bits: 4 },
  { label: "mant", bits: 3 },
];

const chip: React.CSSProperties = {
  padding: "10px 22px",
  borderRadius: 999,
  border: `1px solid ${C.neon}`,
  background: `${C.neon}16`,
  fontFamily: F.bold,
  fontSize: 28,
  color: C.neon,
  whiteSpace: "nowrap",
};

/** Chapter opener, then one weight drawn as the sixteen bits BF16 gives it. */
export const BytesPerWeight: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cut = r(253.35);
  const arrow = interpolate(frame, [r(256.6), r(256.6) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <ChapterCard index="02" kicker="Claim two" title="Fits on 8 GB" />
      </Phase>
      <Phase from={cut - 6} to={r(263.59)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <Reveal delay={r(255.1)} y={18}>
              <div
                style={{
                  padding: "26px 46px",
                  borderRadius: 20,
                  border: `2px solid ${C.neon}`,
                  background: `${C.panel}dd`,
                  fontFamily: F.mono,
                  fontSize: 72,
                  color: C.white,
                  boxShadow: glow(C.neon, 0.6),
                }}
              >
                0.0371
              </div>
            </Reveal>
            <div style={{ opacity: arrow, translate: `${(1 - arrow) * -16}px 0px`, display: "flex", alignItems: "center", gap: 24 }}>
              <svg width={90} height={30}>
                <path d="M 0 15 L 76 15 M 62 3 L 80 15 L 62 27" stroke={C.teal} strokeWidth={4} fill="none" />
              </svg>
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>one parameter</span>
            </div>
          </div>
          <BitWidth
            fields={BF16}
            label="BF16"
            total="2 bytes"
            cell={54}
            gap={6}
            labelWidth={200}
            delay={r(260.3)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The multiplication, then its result hanging over the card's edge. */
export const DoesNotFit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const eq = interpolate(frame, [r(265.4), r(265.4) + 12], [0, 1], { ...clamp, easing: EASE });

  const term = (t: React.ReactNode, sub: string, at: number, color: string = C.white) => (
    <Reveal delay={at} y={18}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <div style={{ fontFamily: F.display, fontSize: 96, color, lineHeight: 1 }}>{t}</div>
        <Mono size={20} style={{ letterSpacing: 3 }}>
          {sub}
        </Mono>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
        {term("5.6B", "PARAMETERS", r(263.7))}
        <span style={{ fontFamily: F.display, fontSize: 80, color: C.teal }}>×</span>
        {term("2", "BYTES EACH", r(264.4))}
        <span style={{ fontFamily: F.display, fontSize: 80, color: C.teal, opacity: eq }}>=</span>
        <div style={{ opacity: eq, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <div style={{ fontFamily: F.display, fontSize: 110, color: C.neon, lineHeight: 1, textShadow: textGlow(C.neon, 1) }}>
            <CountUp to={11.2} decimals={1} suffix=" GB" delay={r(265.4)} duration={22} />
          </div>
          <Mono size={20} style={{ letterSpacing: 3 }}>
            GENERATOR WEIGHTS ONLY
          </Mono>
        </div>
      </div>
      <SlotFit
        capacity={8}
        from={11.2}
        dropAt={r(269.5)}
        label="BF16 weights"
        slotLabel="8 GB card"
        width={1300}
        delay={r(267.6)}
      />
    </AbsoluteFill>
  );
};

/**
 * Eight bits per weight: the same block narrows to half and drops in with
 * room to spare; then the build that actually carries the 8 GB claim, on the
 * card it names.
 */
export const HalfTheSize: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(282.57);
  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <BitWidth fields={BF16} label="BF16" total="2 bytes" cell={34} dim delay={r(272.7)} stagger={0.4} />
            <BitWidth fields={FP8} label="8-bit" total="1 byte" cell={34} delay={r(273.3)} stagger={0.6} />
          </div>
          <SlotFit
            capacity={8}
            from={11.2}
            to={5.6}
            shrinkAt={r(274.75)}
            dropAt={r(276.0)}
            label="same model · 8 bits per weight"
            slotLabel="8 GB card"
            headroomLabel="left over"
            width={1200}
            blockHeight={130}
            delay={r(272.8)}
          />
          <Reveal delay={r(277.6)} y={12}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Icon name="check" size={34} color={C.neon} strokeWidth={2.4} />
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
                FP8 · 5.6 GB · <span style={{ color: C.neon }}>BFL's published figure</span>
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={cut - 6} to={r(294.67)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
            <Reveal delay={r(285.6)} y={14}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <Logo dir={DIR} name="nvidia" size={64} delay={r(285.6)} />
                <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>GeForce RTX</span>
              </div>
            </Reveal>
            <GpuBoard label="8 GB VRAM" tags={["minimum"]} mem={4} width={640} delay={r(286.2)} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 30, width: 760 }}>
            <Reveal delay={cut}>
              <div style={{ fontFamily: F.display, fontSize: 92, color: C.neon, textShadow: textGlow(C.neon, 1), lineHeight: 1 }}>
                INT8 build
              </div>
            </Reveal>
            <BitWidth fields={[{ label: "integer", bits: 8 }]} label="INT8" total="1 byte" cell={46} labelWidth={150} delay={r(283.6)} />
            <div style={{ display: "flex", gap: 16 }}>
              <Reveal delay={r(291.6)} y={12}>
                <div style={chip}>ComfyUI</div>
              </Reveal>
              <Reveal delay={r(292.6)} y={12}>
                <div style={chip}>Diffusers</div>
              </Reveal>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Three compressed builds side by side with their bit widths (no sizes — the
 * release publishes only the FP8 one), then the two words that matter: the
 * 8 GB card is the floor, and the figure covers the generator alone.
 */
export const TheFloor: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cut = r(301.63);
  const nv = interpolate(frame, [r(298.2), r(298.2) + 14], [0, 1], { ...clamp, easing: EASE });

  const builds = [
    { name: "FP8", fields: FP8, at: r(294.9) },
    { name: "INT8", fields: [{ label: "integer", bits: 8 }], at: r(295.4) },
    { name: "NVFP4", fields: [{ label: "4-bit", bits: 4 }], at: r(296.2) },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
          <div style={{ display: "flex", gap: 32 }}>
            {builds.map((b) => (
              <Reveal key={b.name} delay={b.at} y={24}>
                <div
                  style={{
                    width: 500,
                    height: 300,
                    borderRadius: 24,
                    border: `1px solid ${b.name === "NVFP4" ? C.neon : C.teal}`,
                    background: `${C.panel}cc`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 30,
                  }}
                >
                  <div style={{ fontFamily: F.display, fontSize: 72, color: C.white }}>{b.name}</div>
                  <BitWidth fields={b.fields} cell={36} gap={5} labelWidth={0} delay={b.at + 8} />
                </div>
              </Reveal>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 22, opacity: nv, translate: `0px ${(1 - nv) * 14}px` }}>
            <Logo dir={DIR} name="nvidia" size={64} delay={r(298.2)} />
            <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>developed with NVIDIA</span>
          </div>
        </div>
      </Phase>

      <Phase from={cut - 6} to={r(312.65)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div style={{ fontFamily: F.display, fontSize: 104, color: C.white, lineHeight: 1 }}>
            <Highlight delay={r(302.4)} accent={C.qwen}>
              as little as
            </Highlight>{" "}
            8 GB
          </div>
          <SlotFit
            capacity={8}
            from={5.6}
            dropAt={cut - 4}
            label="generator weights only"
            slotLabel="8 GB card"
            floorLabel="the floor"
            floorAt={r(305.0)}
            headroomLabel="everything else"
            width={1200}
            blockHeight={140}
            accent={C.neon}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Why fitting matters, in three moves: the family stepping down to smaller
 * hardware, the weights leaving someone else's server for your machine, and
 * the line that keeps your data on your side — next to a laptop doing the
 * edit itself.
 */
export const OwnMachine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const c1 = r(318.93);
  const c2 = r(324.71);
  const move = interpolate(frame, [r(321.4), r(321.4) + 30], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={c1 + 6}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 80 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
            <Mono size={24} style={{ letterSpacing: 4 }}>
              FLUX.2 [KLEIN]
            </Mono>
            <GpuBoard mem={8} width={560} accent={C.teal} delay={r(312.8)} />
          </div>
          <Reveal delay={r(314.6)} x={-20} y={0}>
            <svg width={140} height={60}>
              <path d="M 0 30 L 120 30 M 100 10 L 126 30 L 100 50" stroke={C.neon} strokeWidth={5} fill="none" />
            </svg>
          </Reveal>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
            <Mono size={24} color={C.neon} style={{ letterSpacing: 4 }}>
              FLUX 3 IMAGE KLEIN
            </Mono>
            <GpuBoard mem={4} width={400} delay={r(315.2)} power={false} />
            <Reveal delay={r(316.4)} y={10}>
              <div style={chip}>even smaller hardware</div>
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={c1 - 6} to={c2 + 6}>
        <div style={{ position: "relative", width: 1500, height: 520 }}>
          {[
            { x: 0, icon: "cloud" as const, label: "someone else's server", color: C.gray },
            { x: 1000, icon: "gpu" as const, label: "your own machine", color: C.neon },
          ].map((n, i) => (
            <Reveal key={n.label} delay={c1 + i * 8} y={18} style={{ position: "absolute", left: n.x, top: 60 }}>
              <div
                style={{
                  width: 500,
                  height: 400,
                  borderRadius: 28,
                  border: `2px solid ${n.color}`,
                  background: `${C.panel}cc`,
                  boxShadow: i === 1 ? glow(C.neon, 0.4 + 0.6 * move) : "none",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  paddingBottom: 40,
                  boxSizing: "border-box",
                  gap: 16,
                }}
              >
                <Icon name={n.icon} size={110} color={n.color} />
                <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{n.label}</span>
              </div>
            </Reveal>
          ))}
          <div
            style={{
              position: "absolute",
              left: 110 + move * 1000,
              top: 110,
              width: 280,
              height: 90,
              borderRadius: 14,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}26`,
              boxShadow: glow(C.neon, 0.8),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.bold,
              fontSize: 34,
              color: C.white,
              opacity: interpolate(frame, [c1 + 10, c1 + 22], [0, 1], clamp),
            }}
          >
            Klein weights
          </div>
        </div>
      </Phase>

      <Phase from={c2 - 6} to={r(334.63)}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <Perimeter
            width={900}
            height={600}
            cardWidth={300}
            delay={c2}
            insideLabel="your infrastructure"
            outsideLabel="outside"
            insideIcon="server"
            outsideIcon="cloud"
            lineLabel="data sovereignty"
            lineAt={c2 + 10}
            items={[
              { label: "Klein weights", icon: "layers", side: "inside", y: 0.24, at: c2 + 14 },
              { label: "your images", icon: "image", side: "inside", y: 0.5, at: c2 + 22 },
              { label: "fine-tune", icon: "sliders", side: "inside", y: 0.76, at: c2 + 30 },
            ]}
            packets={[
              { label: "data", from: "inside", y: 0.5, at: r(327.6), blocked: true, color: C.neon },
            ]}
          />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
            <LaptopFrame width={720} lit={1} delay={r(329.6)}>
              <CanvasMock
                width={560}
                delay={r(330.2)}
                fence={{ x: 900, y: 700, w: 620, h: 190, label: "edit", at: r(331.0), actAt: r(331.8) }}
              />
            </LaptopFrame>
            <Reveal delay={r(330.6)} y={12}>
              <div style={chip}>on-device editing</div>
            </Reveal>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Usable as a bar of two halves: fitting is filled, speed is still open. */
export const HalfOfUsable: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [r(334.8), r(334.8) + 18], [0, 1], { ...clamp, easing: EASE });
  const other = interpolate(frame, [r(337.13), r(337.13) + 12], [0, 1], { ...clamp, easing: EASE });
  const pulse = 0.5 + 0.5 * Math.sin(frame / 5);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Kicker delay={r(334.7)}>Usable</Kicker>
      <div style={{ display: "flex", gap: 14 }}>
        <div
          style={{
            width: 700,
            height: 200,
            borderRadius: "24px 0 0 24px",
            border: `2px solid ${C.neon}`,
            background: `linear-gradient(90deg, ${C.neon}55, ${C.neon}22)`,
            boxShadow: glow(C.neon, fill),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            opacity: fill,
          }}
        >
          <Icon name="check" size={64} color={C.neon} strokeWidth={2.6} />
          <span style={{ fontFamily: F.display, fontSize: 72, color: C.white }}>FITS</span>
        </div>
        <div
          style={{
            width: 700,
            height: 200,
            borderRadius: "0 24px 24px 0",
            border: `2px dashed ${other > 0 ? C.neon : `${C.gray}88`}`,
            boxShadow: other > 0 ? glow(C.neon, other * pulse) : "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            opacity: 0.4 + 0.6 * Math.max(fill, other),
          }}
        >
          <Icon name="bolt" size={64} color={other > 0 ? C.neon : C.gray} strokeWidth={2} />
          <span style={{ fontFamily: F.display, fontSize: 72, color: other > 0 ? C.white : C.gray }}>SPEED</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
