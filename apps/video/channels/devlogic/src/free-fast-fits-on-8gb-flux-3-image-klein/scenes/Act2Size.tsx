import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ClaimCard } from "../../shared/ClaimCard";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker, Mono } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CanvasMock } from "../components/CanvasMock";
import { ParamColumns } from "../components/ParamColumns";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DIR = "yt-video-59";

/** Klein against the open models on BFL's board, as upright columns. */
export const SmallestOnBoard: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <Kicker delay={r(83.7)}>Size first</Kicker>
        <Mono delay={r(87.85)} size={22} style={{ letterSpacing: 4 }}>
          BFL COMPARISON · OPEN MODELS · PARAMETERS
        </Mono>
      </div>
      <ParamColumns
        max={12.9}
        height={420}
        colWidth={320}
        gap={110}
        items={[
          {
            label: "FLUX 3 Image Klein",
            value: 5.6,
            display: "5.6B",
            at: r(84.4),
            accent: C.neon,
            tag: "smallest on the board",
            tagAt: r(89.2),
          },
          {
            label: "Qwen-Image 2.1",
            value: 7,
            display: "7B",
            at: r(92.63),
            mark: <Logo dir={DIR} name="qwen" size={58} delay={r(92.63)} />,
          },
          { label: "Krea 2", value: 12.9, display: "12.9B", at: r(95.97) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** Matchup outcomes for +91 Elo: an expected score of about 0.63, so 10 of 16. */
const DUELS = [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0];

/**
 * Fewer parameters on the left, more rating on the right, and under both the
 * thing Elo is actually made of — head-to-head results. The tile split is the
 * expected score a +91 gap implies, not a published count.
 */
export const FewerButBetter: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const shrink = interpolate(frame, [r(100.6), r(100.6) + 24], [0, 1], { ...clamp, easing: EASE });
  const colH = 330;

  const arrow = (value: number, label: string, at: number) => {
    const g = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: EASE });
    const h = (value / 91) * 240 * g;
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 230 }}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 76,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.8),
            opacity: g,
          }}
        >
          <CountUp to={value} prefix="+" delay={at} duration={24} />
        </div>
        <div style={{ height: 290, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center" }}>
          <svg width={90} height={40} style={{ opacity: g }}>
            <path d="M 45 0 L 90 40 L 0 40 Z" fill={C.neon} />
          </svg>
          <div
            style={{
              width: 44,
              height: h,
              background: `linear-gradient(180deg, ${C.neon}, ${C.neon}22)`,
              boxShadow: glow(C.neon, 0.6),
            }}
          />
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 28, color: C.white, marginTop: 14 }}>{label}</div>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 36 }}>
      <div style={{ display: "flex", gap: 40 }}>
        <Panel delay={r(98.8)} width={700} height={560} padding={40}>
          <Mono size={22} style={{ letterSpacing: 4 }}>
            PARAMETERS VS FLUX.2 [KLEIN]
          </Mono>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 70, height: 440 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>9B</div>
              <div style={{ width: 150, height: colH, borderRadius: "10px 10px 0 0", background: `${C.gray}44`, border: `1px solid ${C.gray}88` }} />
              <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 10 }}>FLUX.2 [klein]</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "relative" }}>
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>5.6B</div>
              <div style={{ width: 150, height: colH, display: "flex", flexDirection: "column", justifyContent: "flex-end", position: "relative" }}>
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: colH * 0.38 * shrink,
                    border: `2px dashed ${C.gray}88`,
                    borderBottom: "none",
                    borderRadius: "10px 10px 0 0",
                  }}
                />
                <div
                  style={{
                    height: colH * (1 - 0.38 * shrink),
                    borderRadius: "10px 10px 0 0",
                    background: `linear-gradient(180deg, ${C.neon}cc, ${C.neon}22)`,
                    boxShadow: glow(C.neon, 0.7),
                  }}
                />
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 20, color: C.neon, marginTop: 10 }}>Klein</div>
              <div
                style={{
                  position: "absolute",
                  top: 70,
                  left: 170,
                  fontFamily: F.display,
                  fontSize: 54,
                  color: C.white,
                  opacity: shrink,
                  whiteSpace: "nowrap",
                }}
              >
                <CountUp to={38} prefix="−" suffix="%" delay={r(100.6)} duration={24} />
              </div>
            </div>
          </div>
        </Panel>
        <Panel delay={r(104.8)} width={760} height={560} padding={40}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Mono size={22} style={{ letterSpacing: 4 }}>
              ELO VS FLUX.2 [KLEIN]
            </Mono>
            <div
              style={{
                padding: "6px 14px",
                borderRadius: 999,
                border: `1px solid ${C.qwen}`,
                color: C.qwen,
                fontFamily: F.mono,
                fontSize: 17,
                opacity: interpolate(frame, [r(106), r(106) + 12], [0, 1], clamp),
              }}
            >
              internal evaluation
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 90, marginTop: 4 }}>
            {arrow(91, "text to image", r(105.6))}
            {arrow(70, "image editing", r(108.4))}
          </div>
        </Panel>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 26,
          opacity: interpolate(frame, [r(111.37), r(111.37) + 12], [0, 1], clamp),
        }}
      >
        <Mono size={22} style={{ letterSpacing: 4, width: 250 }}>
          HEAD-TO-HEAD
        </Mono>
        <div style={{ display: "flex", gap: 10 }}>
          {DUELS.map((w, i) => {
            const at = r(112) + i * 5;
            const k = interpolate(frame, [at, at + 8], [0, 1], { ...clamp, easing: EASE });
            const color = w ? C.neon : C.gray;
            return (
              <div
                key={i}
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 10,
                  border: `1px solid ${C.gray}55`,
                  background: k > 0 ? `${color}${w ? "cc" : "55"}` : "transparent",
                  opacity: 0.35 + 0.65 * k,
                  boxShadow: w && k > 0 ? glow(C.neon, 0.4 * k) : "none",
                }}
              />
            );
          })}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginLeft: 10 }}>
          <Legend color={C.neon} label="Klein wins" />
          <Legend color={C.gray} label="9B wins" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Legend: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
    <div style={{ width: 16, height: 16, borderRadius: 4, background: color }} />
    <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>{label}</span>
  </div>
);

/** The ranking with its standing stamped on: the maker graded its own model. */
export const InternalCaveat: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimCard
        headline={
          <>
            <span style={{ color: C.neon }}>#1</span> among open image models
          </>
        }
        source="BLACK FOREST LABS · INTERNAL EVALUATION"
        lines={["text to image · image editing", "graded by the maker"]}
        status="rumor"
        statusLabel="strong claim · not a verdict"
        statusAt={r(120.9)}
        delay={r(117.0)}
        width={1280}
        size={66}
      />
    </AbsoluteFill>
  );
};

/** Deterministic little "reference images" for the multi-reference beat. */
const RefTile: React.FC<{ i: number; at: number }> = ({ i, at }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  const hue = [C.teal, "#123B40", "#2A323A", "#0F6E6A", "#1C2329"][i % 5];
  const cx = 20 + ((i * 37) % 80);
  const cy = 18 + ((i * 23) % 40);
  return (
    <svg
      width={128}
      height={84}
      viewBox="0 0 128 84"
      style={{
        borderRadius: 10,
        border: `1px solid ${C.teal}`,
        opacity: e,
        translate: `0px ${(1 - e) * -16}px`,
      }}
    >
      <rect width={128} height={84} fill={hue} />
      <circle cx={cx} cy={cy} r={10 + (i % 3) * 4} fill={i % 2 ? C.neon : "#E9FFFC"} opacity={0.8} />
      <polygon points={`0,84 ${30 + (i % 4) * 12},${44 + (i % 3) * 6} 128,84`} fill="#0E1115" opacity={0.8} />
    </svg>
  );
};

/**
 * Shrinking kept the toolset: three jobs, ten references feeding one picture,
 * then the picture itself taking a placed element and a fenced edit.
 */
export const NoFeaturesLost: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(134.07);
  const jobs: { icon: IconName; label: string; at: number }[] = [
    { icon: "chat", label: "Text to image", at: r(127.9) },
    { icon: "sliders", label: "Image editing", at: r(129.0) },
    { icon: "layers", label: "Multi-reference", at: r(130.2) },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            {jobs.map((j) => (
              <Reveal key={j.label} delay={j.at} x={-20} y={0}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 22,
                    width: 520,
                    padding: "24px 30px",
                    borderRadius: 18,
                    border: `1px solid ${C.teal}`,
                    background: `${C.panel}cc`,
                  }}
                >
                  <Icon name={j.icon} size={46} color={C.neon} />
                  <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{j.label}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 128px)", gap: 12 }}>
              {Array.from({ length: 10 }).map((_, i) => (
                <RefTile key={i} i={i} at={r(130.6) + i * 3} />
              ))}
            </div>
            <Reveal delay={r(131.6)} y={10}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <Icon name="download" size={36} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>up to 10 references</span>
              </div>
            </Reveal>
            <CanvasMock width={560} delay={r(132.4)} />
          </div>
        </div>
      </Phase>

      <Phase from={cut - 6} to={r(145.31)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <div style={{ display: "flex", gap: 20 }}>
            {[
              { t: "native 4K", at: r(137.7) },
              { t: "pixel-perfect edits", at: r(139.3) },
              { t: "bounding boxes", at: r(140.6) },
            ].map((c) => (
              <Reveal key={c.t} delay={c.at} y={12}>
                <div
                  style={{
                    padding: "12px 26px",
                    borderRadius: 999,
                    border: `1px solid ${C.neon}`,
                    background: `${C.neon}14`,
                    fontFamily: F.bold,
                    fontSize: 30,
                    color: C.neon,
                  }}
                >
                  {c.t}
                </div>
              </Reveal>
            ))}
          </div>
          <CanvasMock
            width={1280}
            delay={cut}
            place={{ x: 200, y: 120, w: 300, h: 340, label: "place", at: r(140.8), actAt: r(141.8) }}
            fence={{ x: 900, y: 700, w: 620, h: 190, label: "edit only here", at: r(143.2), actAt: r(144.0) }}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Point on a cubic from a to b with horizontal tangents. */
const bez = (ax: number, ay: number, bx: number, by: number, t: number) => {
  const mx = (ax + bx) / 2;
  const u = 1 - t;
  const x = u * u * u * ax + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * bx;
  const y = u * u * u * ay + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * by;
  return { x, y };
};

/**
 * Three kinds of training data, each tagged with what it teaches, all wired
 * into one picture that lights up on "grounded in the real world".
 */
export const GroundedTraining: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const W = 1640;
  const H = 640;
  const nodeW = 470;
  const ys = [100, 320, 540];
  const canvasX = 880;
  const canvasW = W - canvasX;
  const sources = [
    { name: "Images", teach: "spatial detail", at: r(145.6), teachAt: r(150.3) },
    { name: "Video", teach: "motion · physics", at: r(146.4), teachAt: r(152.4) },
    { name: "Audio", teach: "events · interactions", at: r(147.2), teachAt: r(154.8) },
  ];

  const glyph = (i: number) => {
    if (i === 0) return <Icon name="image" size={54} color={C.neon} />;
    if (i === 1)
      return (
        <svg width={70} height={54} viewBox="0 0 70 54">
          <rect x={1} y={1} width={68} height={52} rx={6} fill="none" stroke={C.neon} strokeWidth={2.5} />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={8 + k * 20} y={14} width={14} height={26} rx={2} fill={`${C.neon}88`} />
          ))}
        </svg>
      );
    return <Waveform bars={12} width={70} height={54} color={C.neon} seed="audio-node" speed={0.8} />;
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 28 }}>
      <Kicker delay={r(145.4)}>Inherited from FLUX 3</Kicker>
      <div style={{ position: "relative", width: W, height: H }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {sources.map((s, i) => {
            const draw = interpolate(frame, [s.teachAt, s.teachAt + 20], [0, 1], { ...clamp, easing: EASE });
            const ax = nodeW;
            const ay = ys[i];
            const bx = canvasX;
            const by = H / 2;
            const d = `M ${ax} ${ay} C ${(ax + bx) / 2} ${ay}, ${(ax + bx) / 2} ${by}, ${bx} ${by}`;
            const pulses = [0, 1, 2].map((k) => {
              const t = (((frame - s.teachAt) / 40 + k / 3) % 1 + 1) % 1;
              return bez(ax, ay, bx, by, t);
            });
            return (
              <g key={s.name}>
                <path
                  d={d}
                  fill="none"
                  stroke={C.neon}
                  strokeWidth={3}
                  strokeDasharray={900}
                  strokeDashoffset={900 * (1 - draw)}
                  opacity={0.8}
                />
                {draw >= 1
                  ? pulses.map((p, k) => <circle key={k} cx={p.x} cy={p.y} r={6} fill={C.neon} />)
                  : null}
              </g>
            );
          })}
        </svg>
        {sources.map((s, i) => {
          const teach = interpolate(frame, [s.teachAt, s.teachAt + 12], [0, 1], { ...clamp, easing: EASE });
          return (
            <div key={s.name} style={{ position: "absolute", left: 0, top: ys[i] - 85 }}>
              <Reveal delay={s.at} x={-24} y={0}>
                <div
                  style={{
                    width: nodeW,
                    height: 170,
                    boxSizing: "border-box",
                    padding: "0 30px",
                    borderRadius: 20,
                    border: `1px solid ${teach > 0 ? C.neon : C.teal}`,
                    background: `${C.panel}dd`,
                    display: "flex",
                    alignItems: "center",
                    gap: 26,
                  }}
                >
                  <div style={{ width: 80, display: "flex", justifyContent: "center" }}>{glyph(i)}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{s.name}</span>
                    <span style={{ fontFamily: F.mono, fontSize: 24, color: C.neon, opacity: teach }}>{s.teach}</span>
                  </div>
                </div>
              </Reveal>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: canvasX, top: H / 2 - (canvasW * 9) / 32 }}>
          <CanvasMock width={canvasW} delay={r(146)} glowAt={r(157.2)} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * "Compromise" struck for "strategy", then the claim map: two of the three
 * claims wired straight to the parameter count, the third hanging off a
 * license instead.
 */
export const SmallIsStrategy: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(160.3), r(160.3) + 12], [0, 1], { ...clamp, easing: EASE });
  const strat = interpolate(frame, [r(161.57), r(161.57) + 12], [0, 1], { ...clamp, easing: EASE });
  const wire = interpolate(frame, [r(163.3), r(163.3) + 22], [0, 1], { ...clamp, easing: EASE });
  const legal = interpolate(frame, [r(166.49), r(166.49) + 18], [0, 1], { ...clamp, easing: EASE });

  const W = 1400;
  const hub = { x: 450, y: 70 };
  const claims = [
    { t: "FITS 8 GB", x: 200, color: C.neon, on: wire },
    { t: "FAST", x: 700, color: C.neon, on: wire },
    { t: "FREE", x: 1180, color: C.qwen, on: legal },
  ];
  const chipY = 340;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <div style={{ position: "relative", opacity: interpolate(frame, [r(159.6), r(159.6) + 10], [0, 1], clamp) }}>
          <span style={{ fontFamily: F.display, fontSize: 96, color: C.gray }}>compromise</span>
          <div
            style={{
              position: "absolute",
              left: -10,
              right: -10,
              top: "52%",
              height: 8,
              background: C.danger,
              scale: `${strike} 1`,
              transformOrigin: "left center",
            }}
          />
        </div>
        <span
          style={{
            fontFamily: F.display,
            fontSize: 110,
            color: C.neon,
            textShadow: textGlow(C.neon, 1),
            opacity: strat,
            translate: `0px ${(1 - strat) * 20}px`,
          }}
        >
          strategy
        </span>
      </div>

      <div style={{ position: "relative", width: W, height: 440, opacity: interpolate(frame, [r(163.07), r(163.07) + 10], [0, 1], clamp) }}>
        <svg width={W} height={440} style={{ position: "absolute", inset: 0 }}>
          {claims.slice(0, 2).map((c) => (
            <path
              key={c.t}
              d={`M ${hub.x} ${hub.y + 60} C ${hub.x} ${chipY - 120}, ${c.x} ${hub.y + 160}, ${c.x} ${chipY - 40}`}
              fill="none"
              stroke={C.neon}
              strokeWidth={4}
              strokeDasharray={700}
              strokeDashoffset={700 * (1 - wire)}
              style={{ filter: `drop-shadow(0 0 8px ${C.neon})` }}
            />
          ))}
          <line
            x1={1180}
            y1={hub.y + 60}
            x2={1180}
            y2={chipY - 40}
            stroke={C.qwen}
            strokeWidth={4}
            strokeDasharray="14 10"
            opacity={legal}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            left: hub.x - 130,
            top: hub.y - 50,
            width: 260,
            height: 110,
            borderRadius: 20,
            border: `2px solid ${C.neon}`,
            background: `${C.panel}ee`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: glow(C.neon, 0.7),
            fontFamily: F.display,
            fontSize: 64,
            color: C.white,
          }}
        >
          5.6B
        </div>
        <div
          style={{
            position: "absolute",
            left: 1180 - 120,
            top: hub.y - 50,
            width: 240,
            height: 110,
            borderRadius: 20,
            border: `2px solid ${C.qwen}`,
            background: `${C.panel}ee`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            opacity: legal,
            translate: `0px ${(1 - legal) * -16}px`,
          }}
        >
          <Icon name="file" size={44} color={C.qwen} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.qwen }}>license</span>
        </div>
        {claims.map((c) => (
          <div
            key={c.t}
            style={{
              position: "absolute",
              left: c.x - 150,
              top: chipY - 40,
              width: 300,
              height: 90,
              borderRadius: 999,
              border: `2px solid ${c.on > 0 ? c.color : `${C.gray}66`}`,
              background: c.on > 0 ? `${c.color}1c` : `${C.panel}aa`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.display,
              fontSize: 46,
              color: c.on > 0 ? c.color : C.gray,
              boxShadow: c.on > 0 ? glow(c.color, 0.5 * c.on) : "none",
            }}
          >
            {c.t}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
