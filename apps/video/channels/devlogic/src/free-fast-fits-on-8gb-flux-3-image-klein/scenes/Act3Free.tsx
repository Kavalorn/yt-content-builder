import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { CostSheet } from "../../shared/CostSheet";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SlotFit } from "../../shared/SlotFit";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { ThresholdLine } from "../../shared/ThresholdLine";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DIR = "yt-video-59";

/**
 * Chapter opener, then the license as a settings panel: every use it allows
 * is a switch that flips on as it is named. The K in "Kommunity" gets its own
 * glow on the beat where the voice spells it.
 */
export const ClaimOneFree: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cut = r(171.34);
  const k = interpolate(frame, [r(173.6), r(173.6) + 12], [0, 1], { ...clamp, easing: EASE });

  const rows: { label: string; sub: string; icon: IconName; at: number }[] = [
    { label: "Commercial use", sub: "individuals", icon: "user", at: r(177.6) },
    { label: "Commercial use", sub: "companies under $5M annual revenue", icon: "users", at: r(179.4) },
    { label: "Research", sub: "", icon: "flask", at: r(183.2) },
    { label: "Non-commercial use", sub: "", icon: "eye", at: r(184.2) },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <ChapterCard index="01" kicker="Claim one" title="Free" />
      </Phase>
      <Phase from={cut - 6} to={r(186.0)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          <Reveal delay={cut} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <Icon name="file" size={64} color={C.neon} />
              <div style={{ fontFamily: F.display, fontSize: 76, color: C.white, whiteSpace: "nowrap" }}>
                FLUX{" "}
                <span
                  style={{
                    color: k > 0 ? C.neon : C.white,
                    textShadow: k > 0 ? textGlow(C.neon, 1.4 * k) : "none",
                    borderBottom: `6px solid rgba(21, 242, 214, ${k})`,
                  }}
                >
                  K
                </span>
                ommunity License
              </div>
            </div>
          </Reveal>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {rows.map((row) => (
              <ToggleRow
                key={row.label + row.sub}
                label={row.label}
                sub={row.sub || undefined}
                icon={row.icon}
                on={false}
                flipAt={row.at}
                onColor={C.neon}
                width={1240}
                delay={row.at - 14}
              />
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const money = (v: number) =>
  v >= 1e9 ? `$${v / 1e9}B` : v >= 1e6 ? `$${v / 1e6}M` : `$${v / 1e3}K`;

/**
 * The license as a line on a revenue axis: free on one side, paid routes on
 * the other, permissive licenses struck off, and the people the line was
 * drawn for standing well inside the free side.
 */
export const RevenueLine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const notIn = interpolate(frame, [r(191.44), r(191.44) + 12], [0, 1], { ...clamp, easing: EASE });
  const strike = interpolate(frame, [r(192.3), r(192.3) + 14], [0, 1], { ...clamp, easing: EASE });

  const struck = (node: React.ReactNode, key: string) => (
    <div key={key} style={{ position: "relative", display: "flex", alignItems: "center", gap: 14, opacity: 1 - strike * 0.4 }}>
      {node}
      <div
        style={{
          position: "absolute",
          left: -8,
          right: -8,
          top: "50%",
          height: 5,
          background: C.danger,
          scale: `${strike} 1`,
          transformOrigin: "left center",
        }}
      />
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 26 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 50,
          height: 90,
          opacity: notIn,
          translate: `0px ${(1 - notIn) * -14}px`,
        }}
      >
        {struck(
          <>
            <Logo dir={DIR} name="apache" size={64} delay={r(191.44)} />
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Apache 2.0</span>
          </>,
          "apache",
        )}
        {struck(<span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>MIT</span>, "mit")}
        <div
          style={{
            padding: "10px 24px",
            borderRadius: 999,
            border: `1px solid ${C.white}`,
            fontFamily: F.bold,
            fontSize: 30,
            color: C.white,
            opacity: interpolate(frame, [r(194.32), r(194.32) + 12], [0, 1], clamp),
          }}
        >
          revenue threshold
        </div>
      </div>
      <ThresholdLine
        min={1e4}
        max={1e9}
        ticks={[1e4, 1e5, 1e6, 1e8, 1e9]}
        format={money}
        threshold={5e6}
        thresholdLabel="$5M"
        axisLabel="annual revenue"
        delay={r(186.1)}
        lineAt={r(186.4)}
        zonesAt={r(187.4)}
        below={{ label: "Free commercial use", accent: C.neon }}
        above={{
          label: "Paid",
          accent: C.qwen,
          routes: [
            { label: "self-hosted license", icon: "server", at: r(188.6) },
            { label: "the API", icon: "cloud", at: r(189.6) },
          ],
        }}
        probe={{ label: "you?", path: [3e5, 4e7, 3e5, 4e7, 3e6], at: r(195.6), every: 22 }}
        items={[
          { label: "solo creators", icon: "user", value: 4e4, lane: 1, at: r(199.4) },
          { label: "small studios", icon: "users", value: 1.2e6, lane: 2, at: r(200.4) },
          { label: "indie app devs", icon: "code", value: 2.2e5, lane: 0, at: r(201.6) },
        ]}
        width={1640}
        height={650}
      />
    </AbsoluteFill>
  );
};

/** Top of its maker's chart on the left, the bill for shipping it on the right. */
export const CostsNothing: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <Reveal delay={r(203.6)} x={-24} y={0}>
          <div
            style={{
              width: 440,
              height: 440,
              borderRadius: 32,
              border: `2px solid ${C.neon}`,
              background: `${C.panel}cc`,
              boxShadow: glow(C.neon, 0.7),
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
            }}
          >
            <div style={{ fontFamily: F.display, fontSize: 150, color: C.neon, lineHeight: 1, textShadow: textGlow(C.neon, 1) }}>
              #1
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>on its maker's chart</div>
            <Mono size={22}>FLUX 3 IMAGE KLEIN</Mono>
          </div>
        </Reveal>
        <CostSheet
          title="Shipping it inside your product"
          width={900}
          delay={r(205.0)}
          lines={[
            { label: "Model weights", unit: "download", price: "$0", at: r(206.0) },
            { label: "Per-image fee", unit: "per render", price: "$0", at: r(208.56) },
            { label: "Monthly seat", unit: "per month", price: "$0", at: r(209.7) },
          ]}
          total="$0"
          totalLabel="under $5M revenue"
          totalAt={r(210.4)}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The two checkpoints as two cards; on "hold on to that second one" the
 * distilled card is flagged and the base card steps back.
 */
export const TwoCheckpoints: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const flag = interpolate(frame, [r(219.8), r(219.8) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Kicker delay={r(211.5)}>Built to be adapted</Kicker>
      <div style={{ display: "flex", gap: 60, alignItems: "flex-start" }}>
        <div style={{ opacity: 1 - flag * 0.45 }}>
          <FeatureCard
            icon={<Icon name="sliders" size={64} color={C.neon} />}
            title="Base model"
            value="fine-tuning"
            sub="checkpoint 1"
            delay={r(215.2)}
            width={620}
            height={430}
          />
        </div>
        <div style={{ position: "relative" }}>
          <FeatureCard
            icon={<Icon name="bolt" size={64} color={C.neon} />}
            title="Step distilled"
            value="speed"
            sub="checkpoint 2"
            delay={r(216.8)}
            active={flag > 0}
            width={620}
            height={430}
          />
          <div
            style={{
              position: "absolute",
              top: -30,
              right: 34,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 22px",
              borderRadius: 999,
              background: C.neon,
              boxShadow: glow(C.neon, 1.2),
              opacity: flag,
              translate: `0px ${(1 - flag) * -18}px`,
            }}
          >
            <Icon name="flag" size={28} color={C.bg} strokeWidth={2.2} />
            <span style={{ fontFamily: F.bold, fontSize: 26, color: C.bg }}>remember this one</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Day-one tooling, then the LoRA itself: a small adapter that clicks onto the
 * frozen base, and the generation-time bar that grows by only a sliver.
 */
export const LoraDayOne: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cut = r(231.84);
  const clip = interpolate(frame, [r(233.4), r(233.4) + 16], [0, 1], { ...clamp, easing: EASE });
  const bar = interpolate(frame, [r(235.6), r(235.6) + 20], [0, 1], { ...clamp, easing: EASE });
  const extra = interpolate(frame, [r(237.2), r(237.2) + 14], [0, 1], { ...clamp, easing: EASE });

  const tools: { name: string; mark: React.ReactNode; sub: string; at: number }[] = [
    { name: "Diffusers", mark: <Icon name="code" size={60} color={C.neon} />, sub: "LoRA training", at: r(223.4) },
    { name: "Ostris's AI Toolkit", mark: <Icon name="sliders" size={60} color={C.neon} />, sub: "LoRA training", at: r(225.0) },
    {
      name: "NVIDIA NeMo AutoModel",
      mark: <Logo dir={DIR} name="nvidia" size={72} delay={r(226.6)} />,
      sub: "recipes from the released checkpoints",
      at: r(226.6),
    },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
          <Reveal delay={r(222.0)}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="clock" size={44} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>
                LoRA from <span style={{ color: C.neon }}>day one</span>
              </span>
            </div>
          </Reveal>
          <div style={{ display: "flex", gap: 36 }}>
            {tools.map((t) => (
              <Reveal key={t.name} delay={t.at} y={24}>
                <div
                  style={{
                    width: 500,
                    height: 330,
                    borderRadius: 24,
                    border: `1px solid ${C.teal}`,
                    background: `${C.panel}cc`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 22,
                    padding: 30,
                    boxSizing: "border-box",
                  }}
                >
                  <div style={{ height: 80, display: "flex", alignItems: "center" }}>{t.mark}</div>
                  <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, textAlign: "center" }}>{t.name}</div>
                  <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, textAlign: "center" }}>{t.sub}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={cut - 6} to={r(239.42)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <Reveal delay={cut} y={20}>
              <div
                style={{
                  width: 640,
                  height: 260,
                  borderRadius: 24,
                  background: `repeating-linear-gradient(90deg, ${C.panel} 0 34px, #252c33 34px 36px)`,
                  border: `2px solid ${C.gray}66`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                }}
              >
                <Icon name="lock" size={44} color={C.gray} />
                <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Klein base</span>
                <Mono size={20}>FROZEN</Mono>
              </div>
            </Reveal>
            <div
              style={{
                width: 250,
                height: 200,
                marginLeft: 10,
                borderRadius: 20,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}1e`,
                boxShadow: glow(C.neon, 0.9),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                opacity: interpolate(clip, [0, 0.3], [0, 1], clamp),
                translate: `${(1 - clip) * 220}px 0px`,
              }}
            >
              <span style={{ fontFamily: F.display, fontSize: 52, color: C.neon }}>LoRA</span>
              <Mono size={18} color={C.white}>
                product shots
              </Mono>
              <Mono size={18} color={C.white}>
                house style
              </Mono>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 24, opacity: bar }}>
            <Mono size={22} style={{ width: 260, letterSpacing: 3 }}>
              GENERATION TIME
            </Mono>
            <div style={{ display: "flex", alignItems: "center", height: 56 }}>
              <div
                style={{
                  width: 900 * bar,
                  height: 56,
                  borderRadius: "10px 0 0 10px",
                  background: `linear-gradient(90deg, ${C.teal}66, ${C.teal})`,
                }}
              />
              <div
                style={{
                  width: 45 * extra,
                  height: 56,
                  borderRadius: "0 10px 10px 0",
                  background: C.neon,
                  boxShadow: glow(C.neon, 1),
                }}
              />
            </div>
            <span style={{ fontFamily: F.display, fontSize: 54, color: C.neon, opacity: extra }}>≈ +5%</span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The one subscribe beat (rule 14), then the turn into act 4: the same free
 * weights hovering over a card they are too wide for.
 */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(246.2);
  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <SubscribeCard delay={r(239.6)} pressAt={r(242.6)} />
      </Phase>
      <Phase from={cut - 6} to={r(250.19)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={cut}>Free weights · your card</Kicker>
          <SlotFit
            capacity={8}
            from={11.2}
            label="free weights"
            slotLabel="8 GB card"
            width={1200}
            delay={cut + 4}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
