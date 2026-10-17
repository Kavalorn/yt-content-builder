import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CanvasMock } from "../components/CanvasMock";
import { ClaimTrio } from "../components/ClaimTrio";
import { ParamColumns } from "../components/ParamColumns";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DIR = "yt-video-59";

/** Act 1's three cards come back with their small print legible, then checked. */
export const ThreeConditions: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimTrio
        claims={[
          {
            tag: "FREE",
            icon: "dollar",
            value: "$0",
            sub: "FLUX Kommunity License",
            print: "under $5M annual revenue",
            at: r(424.6),
            readAt: r(427.57),
          },
          {
            tag: "FAST",
            icon: "bolt",
            value: "< 9 s",
            sub: "1 MP image · RTX 4070",
            print: "distilled model · rivals timed with network",
            at: r(424.8),
            readAt: r(435.89),
          },
          {
            tag: "FITS 8 GB",
            icon: "gpu",
            value: "8 GB",
            sub: "VRAM",
            print: "INT8 build · at the very floor",
            at: r(425.0),
            readAt: r(431.15),
          },
        ]}
        printAt={r(425.4)}
        checkAt={r(440.77)}
      />
    </AbsoluteFill>
  );
};

type PathRow = {
  who: string;
  whoIcon: IconName;
  route: string;
  routeSub: string;
  at: number;
  routeAt: number;
};

/** Three kinds of builder, each with the route the conditions point them to. */
export const PickYourPath: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const rows: PathRow[] = [
    {
      who: "Solo dev · 8 GB card",
      whoIcon: "user",
      route: "INT8 + distilled",
      routeSub: "in ComfyUI",
      at: r(445.5),
      routeAt: r(448.6),
    },
    {
      who: "Your own style",
      whoIcon: "sparkle",
      route: "Base model",
      routeSub: "fine-tune it",
      at: r(452.7),
      routeAt: r(454.4),
    },
    {
      who: "Past $5M revenue",
      whoIcon: "dollar",
      route: "Self-hosted license",
      routeSub: "or the hosted API",
      at: r(456.4),
      routeAt: r(458.6),
    },
  ];
  const current = rows.reduce((acc, row, i) => (frame >= row.at ? i : acc), 0);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        {rows.map((row, i) => {
          const go = interpolate(frame, [row.routeAt, row.routeAt + 16], [0, 1], { ...clamp, easing: EASE });
          const on = i === current;
          const accent = i === 2 ? C.qwen : C.neon;
          return (
            <Reveal key={row.who} delay={row.at} y={18}>
              <div style={{ display: "flex", alignItems: "center", opacity: on ? 1 : 0.5 }}>
                <div
                  style={{
                    width: 620,
                    height: 190,
                    borderRadius: 24,
                    border: `1px solid ${C.teal}`,
                    background: `${C.panel}cc`,
                    display: "flex",
                    alignItems: "center",
                    gap: 26,
                    padding: "0 40px",
                    boxSizing: "border-box",
                  }}
                >
                  <Icon name={row.whoIcon} size={64} color={C.white} />
                  <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{row.who}</span>
                </div>
                <svg width={200} height={40} style={{ opacity: go }}>
                  <line x1={20} y1={20} x2={20 + 150 * go} y2={20} stroke={accent} strokeWidth={5} />
                  <path d={`M ${160 * go + 10} 6 L ${180 * go} 20 L ${160 * go + 10} 34`} stroke={accent} strokeWidth={5} fill="none" />
                </svg>
                <div
                  style={{
                    width: 620,
                    height: 190,
                    borderRadius: 24,
                    border: `2px solid ${accent}`,
                    background: `${accent}14`,
                    boxShadow: on ? glow(accent, 0.7 * go) : "none",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    gap: 8,
                    padding: "0 40px",
                    boxSizing: "border-box",
                    opacity: go,
                    translate: `${(1 - go) * -30}px 0px`,
                  }}
                >
                  <span style={{ fontFamily: F.bold, fontSize: 46, color: accent }}>{row.route}</span>
                  <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{row.routeSub}</span>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The hosted path: the model id, the two switches the API adds, a fenced edit
 * where everything outside the box comes back untouched, and the price tag.
 */
export const HostedApi: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const price = interpolate(frame, [r(474.97), r(474.97) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 22, width: 760 }}>
          <Reveal delay={r(463.3)}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="cloud" size={52} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>BFL API</span>
            </div>
          </Reveal>
          <Reveal delay={r(465.6)} y={12}>
            <div
              style={{
                alignSelf: "flex-start",
                display: "inline-flex",
                padding: "12px 24px",
                borderRadius: 12,
                border: `1px solid ${C.neon}`,
                background: C.bgDeep,
                fontFamily: F.mono,
                fontSize: 30,
                color: C.neon,
              }}
            >
              flux-3-image-klein
            </div>
          </Reveal>
          <ToggleRow label="Prompt upsampling" icon="sparkle" on={false} flipAt={r(468.3)} onColor={C.neon} width={760} delay={r(467.4)} />
          <ToggleRow label="Pixel restoration" icon="image" on={false} flipAt={r(469.7)} onColor={C.neon} width={760} delay={r(468.8)} />
          <div
            style={{
              marginTop: 14,
              display: "flex",
              alignItems: "baseline",
              gap: 20,
              opacity: price,
              translate: `0px ${(1 - price) * 20}px`,
            }}
          >
            <Mono size={24} style={{ letterSpacing: 3 }}>
              FROM
            </Mono>
            <span style={{ fontFamily: F.display, fontSize: 104, color: C.neon, textShadow: textGlow(C.neon, 1), lineHeight: 1 }}>
              $0.009
            </span>
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>per 1K image</span>
          </div>
        </div>
        <CanvasMock
          width={860}
          delay={r(464.0)}
          fence={{ x: 900, y: 700, w: 620, h: 190, label: "edit", at: r(470.6), actAt: r(471.6) }}
          keepLabel="everything else: unchanged"
        />
      </div>
    </AbsoluteFill>
  );
};

type Tool = { name: string; mark: React.ReactNode; at: number };

/** Where the weights live, and the tooling row, logos above names. */
export const DayOneTooling: SceneComponent = ({ start }) => {
  const r = rel(start);
  const tools: Tool[] = [
    { name: "ComfyUI", mark: <Icon name="layers" size={56} color={C.neon} />, at: r(483.5) },
    { name: "Diffusers", mark: <Icon name="code" size={56} color={C.neon} />, at: r(484.3) },
    { name: "TensorRT-LLM", mark: <Icon name="cpu" size={56} color={C.neon} />, at: r(485.3) },
    { name: "SGLang Diffusion", mark: <Icon name="terminal" size={56} color={C.neon} />, at: r(486.5) },
    { name: "vLLM-Omni", mark: <Logo dir={DIR} name="vllm" size={60} delay={r(487.8)} />, at: r(487.8) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Reveal delay={r(478.8)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 30,
            padding: "30px 56px",
            borderRadius: 28,
            border: `2px solid ${C.neon}`,
            background: `${C.panel}cc`,
            boxShadow: glow(C.neon, 0.6),
          }}
        >
          <Logo dir={DIR} name="huggingface" size={96} delay={r(479.4)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>Hugging Face</span>
            <Mono size={22} style={{ letterSpacing: 3 }}>
              OPEN WEIGHTS
            </Mono>
          </div>
        </div>
      </Reveal>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <Kicker delay={r(482.6)}>Day one</Kicker>
        <div style={{ display: "flex", gap: 24 }}>
          {tools.map((t) => (
            <Reveal key={t.name} delay={t.at} y={20}>
              <div
                style={{
                  width: 300,
                  height: 220,
                  borderRadius: 22,
                  border: `1px solid ${C.teal}`,
                  background: `${C.panel}cc`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 22,
                }}
              >
                <div style={{ height: 64, display: "flex", alignItems: "center" }}>{t.mark}</div>
                <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white, textAlign: "center" }}>{t.name}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The FLUX 3 open-weights line: Action, then Klein, then an open slot. */
export const FamilyLine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const nodes = [
    { name: "FLUX 3 Action", sub: "7B · robot control", icon: "target" as IconName, at: r(494.0), order: "1st" },
    { name: "FLUX 3 Image Klein", sub: "5.6B · images", icon: "image" as IconName, at: r(490.2), order: "2nd" },
  ];
  const line = interpolate(frame, [r(489.6), r(489.6) + 30], [0, 1], { ...clamp, easing: EASE });
  const more = interpolate(frame, [r(499.13), r(499.13) + 14], [0, 1], { ...clamp, easing: EASE });
  const nodeW = 440;
  const gapX = 90;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Kicker delay={r(489.5)}>FLUX 3 · open weights</Kicker>
      <div style={{ position: "relative", display: "flex", gap: gapX, alignItems: "center" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: "50%",
            height: 4,
            width: (nodeW * 3 + gapX * 2) * line,
            background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`,
          }}
        />
        {nodes.map((n) => {
          const k = interpolate(frame, [n.at, n.at + 14], [0, 1], { ...clamp, easing: EASE });
          const klein = n.order === "2nd";
          return (
            <div
              key={n.name}
              style={{
                position: "relative",
                width: nodeW,
                height: 300,
                borderRadius: 28,
                border: `2px solid ${klein ? C.neon : C.teal}`,
                background: `${C.panel}f2`,
                boxShadow: klein ? glow(C.neon, 0.8) : "none",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 14,
                opacity: k,
                translate: `0px ${(1 - k) * 20}px`,
              }}
            >
              <Mono size={22} color={klein ? C.neon : C.gray} style={{ letterSpacing: 4 }}>
                {n.order.toUpperCase()}
              </Mono>
              <Icon name={n.icon} size={64} color={klein ? C.neon : C.white} />
              <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, textAlign: "center" }}>{n.name}</span>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{n.sub}</span>
            </div>
          );
        })}
        <div
          style={{
            position: "relative",
            width: nodeW,
            height: 300,
            borderRadius: 28,
            border: `2px dashed ${C.gray}88`,
            background: `${C.bg}f2`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            opacity: more,
            translate: `0px ${(1 - more) * 20}px`,
          }}
        >
          <Mono size={22} style={{ letterSpacing: 4 }}>
            NEXT
          </Mono>
          <span style={{ fontFamily: F.display, fontSize: 72, color: C.gray }}>?</span>
          <span style={{ fontFamily: F.bold, fontSize: 32, color: C.gray }}>more to follow</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The closing image: the size chart with its tallest column going dark, and
 * the small one lit inside a machine under a desk.
 */
export const UnderYourDesk: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const dim = interpolate(frame, [r(503.45), r(503.45) + 20], [0, 1], { ...clamp, easing: EASE });
  const lit = interpolate(frame, [r(506.79), r(506.79) + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 110 }}>
        <div style={{ position: "relative" }}>
          <ParamColumns
            max={12.9}
            height={380}
            colWidth={170}
            gap={36}
            items={[
              { label: "Klein", value: 5.6, display: "5.6B", at: r(501.8), accent: C.neon },
              { label: "Qwen-Image", value: 7, display: "7B", at: r(502.0) },
              { label: "FLUX.2 [klein]", value: 9, display: "9B", at: r(502.2) },
              { label: "Krea 2", value: 12.9, display: "12.9B", at: r(502.4) },
            ]}
          />
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              width: 170,
              height: 520,
              background: C.bg,
              opacity: dim * 0.72,
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Reveal delay={r(504.6)} y={20}>
            <div style={{ width: 820, height: 26, borderRadius: 8, background: C.panel, border: `1px solid ${C.teal}` }} />
            <div style={{ display: "flex", justifyContent: "space-between", width: 820 }}>
              <div style={{ width: 22, height: 470, background: C.panel }} />
              <div
                style={{
                  marginTop: 50,
                  width: 440,
                  height: 400,
                  borderRadius: 18,
                  border: `2px solid ${lit > 0 ? C.neon : C.teal}`,
                  background: C.bgDeep,
                  boxShadow: lit > 0 ? glow(C.neon, 0.4 + lit) : "none",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 26,
                }}
              >
                <GpuBoard width={360} mem={4} power={false} accent={lit > 0 ? C.neon : C.teal} delay={r(505.0)} />
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 32,
                    color: C.neon,
                    textShadow: textGlow(C.neon, lit),
                    opacity: lit,
                  }}
                >
                  FLUX 3 Image Klein
                </span>
              </div>
              <div style={{ width: 22, height: 470, background: C.panel }} />
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};
