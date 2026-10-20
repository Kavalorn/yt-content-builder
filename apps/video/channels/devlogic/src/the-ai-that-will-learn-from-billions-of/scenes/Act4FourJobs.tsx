import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CollisionEvent } from "../../shared/CollisionEvent";
import { HubSpokes } from "../../shared/HubSpokes";
import { ModelBadge } from "../../shared/ModelBadge";
import { OutlierCloud, type CloudProbe } from "../../shared/OutlierCloud";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { HERO } from "../components/events";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const TopLeft: React.FC<{ children: React.ReactNode; at: number; accent?: string }> = ({ children, at, accent = C.neon }) => (
  <div style={{ position: "absolute", top: 170, left: 140 }}>
    <Kicker delay={at} accent={accent}>
      {children}
    </Kicker>
  </div>
);

const Tag: React.FC<{ text: string; at: number; color: string; style: React.CSSProperties }> = ({ text, at, color, style }) => {
  const e = useEnter(at, 12);
  return (
    <div
      style={{
        position: "absolute",
        padding: "6px 18px",
        borderRadius: 999,
        background: `${color}22`,
        border: `1px solid ${color}`,
        boxShadow: glow(color, 0.5),
        fontFamily: F.mono,
        fontSize: 20,
        letterSpacing: 2,
        textTransform: "uppercase",
        color,
        whiteSpace: "nowrap",
        opacity: e,
        zIndex: 5,
        ...style,
      }}
    >
      {text}
    </div>
  );
};

/**
 * One model, the four jobs the announcement names around it — each wired on
 * when it is said. Tags then sort them the way the narration does: the
 * first two are routine, the third is the dream.
 */
export const FourJobs: SceneComponent = ({ start }) => {
  const r = rel(start);
  // HubSpokes geometry for 4 spokes at 1600×760, cardWidth 340: top, right,
  // bottom, left card centres.
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: 1600, height: 760, marginTop: 60 }}>
        <HubSpokes
          hub={{ label: "Large Physics Model", sub: "pretrained" }}
          spokes={[
            { label: "reconstruct", sub: "collisions", at: r(226.7) },
            { label: "identify", sub: "particles", at: r(228.3) },
            { label: "flag", sub: "unexpected signals", at: r(230.1), accent: C.qwen },
            { label: "evaluate", sub: "future detector designs", at: r(232.1) },
          ]}
          delay={r(220.7)}
        />
        <Tag text="daily work" at={r(235.6)} color={C.neon} style={{ left: 990, top: 80, translate: "0px -50%" }} />
        <Tag text="daily work" at={r(235.9)} color={C.neon} style={{ left: 1420, top: 452, translate: "-50% 0px" }} />
        <Tag text="the dream" at={r(238.6)} color={C.qwen} style={{ left: 990, top: 680, translate: "0px -50%" }} />
      </div>
    </AbsoluteFill>
  );
};

const KNOWN = [
  { sym: "μ", name: "muon" },
  { sym: "e", name: "electron" },
  { sym: "γ", name: "photon" },
  { sym: "j", name: "jet" },
];

const ExampleColumn: React.FC<{ sym: string; name: string; at: number; empty?: boolean; glowAt?: number }> = ({
  sym,
  name,
  at,
  empty = false,
  glowAt,
}) => {
  const frame = useCurrentFrame();
  const e = useEnter(at, 14);
  const fill = interpolate(frame, [at, at + 24], [0, 1], clamp);
  const lit = glowAt === undefined ? 0 : interpolate(frame, [glowAt, glowAt + 14], [0, 1], clamp);
  const cols = 8;
  const rows = 14;
  const color = empty ? C.qwen : C.neon;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: e, translate: `0px ${(1 - e) * 16}px` }}>
      <div
        style={{
          padding: 14,
          borderRadius: 16,
          border: empty ? `2px dashed ${C.qwen}` : `1px solid ${lit > 0 ? C.neon : `${C.teal}55`}`,
          boxShadow: lit > 0 ? glow(C.neon, lit) : empty ? glow(C.qwen, 0.5) : "none",
          background: `${C.bgDeep}cc`,
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 16px)`,
          gap: 4,
          position: "relative",
        }}
      >
        {Array.from({ length: cols * rows }, (_, i) => (
          <div
            key={i}
            style={{
              width: 16,
              height: 16,
              borderRadius: 3,
              background: empty ? "transparent" : C.neon,
              opacity: empty ? 0 : i / (cols * rows) < fill ? 0.35 + 0.45 * lit + ((i * 37) % 11) / 40 : 0,
            }}
          />
        ))}
        {empty ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.bold,
              fontSize: 96,
              color: C.qwen,
            }}
          >
            0
          </div>
        ) : null}
      </div>
      <div style={{ fontFamily: F.bold, fontSize: 40, color: empty ? C.qwen : C.white }}>{sym}</div>
      <Mono size={22} color={color}>
        {name}
      </Mono>
    </div>
  );
};

/**
 * A classifier is only as wide as its labelled folders: four full columns of
 * known particles, and a fifth for new physics that stays empty. On "the
 * opposite" the known columns light together as the thing to learn instead.
 */
export const NoExample: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bracket = interpolate(frame, [r(250.4), r(251.2)], [0, 1], { ...clamp, easing: EASE });
  const header = useEnter(r(244.4), 12);
  const colW = 8 * 16 + 7 * 4 + 28;
  const gap = 70;
  const knownW = colW * 4 + gap * 3;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TopLeft at={r(241.5)} accent={C.qwen}>
        Hunting new physics
      </TopLeft>
      <div style={{ position: "relative", marginTop: 100 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap }}>
          {KNOWN.map((k, i) => (
            <ExampleColumn key={k.name} sym={k.sym} name={k.name} at={r(244.5) + i * 6} glowAt={r(250.4)} />
          ))}
          <ExampleColumn sym="?" name="new physics" at={r(247.9)} empty />
        </div>
        <div style={{ marginTop: 36, opacity: header }}>
          <Mono size={22} color={C.gray} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
            labelled training examples
          </Mono>
        </div>
        <svg width={knownW} height={40} style={{ position: "absolute", left: 0, top: -46, overflow: "visible", opacity: bracket }}>
          <path d={`M0,36 L0,14 L${knownW},14 L${knownW},36`} fill="none" stroke={C.neon} strokeWidth={3} style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }} />
        </svg>
        <div style={{ position: "absolute", left: 0, width: knownW, top: -48, textAlign: "center", opacity: bracket }}>
          <Mono size={22} color={C.neon} style={{ letterSpacing: 3, textTransform: "uppercase", display: "inline-block", background: C.bg, padding: "0 14px" }}>
            known physics
          </Mono>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const INSIDE: Omit<CloudProbe, "at">[] = [
  { x: 0.3, y: -0.25 },
  { x: -0.45, y: 0.3 },
];
const OUTLIER: Omit<CloudProbe, "at"> = { x: 1.55, y: -0.7 };

/** The cloud of ordinary is learned in front of the viewer; then real events
 * arrive — two settle into it, one lands outside and is flagged. */
export const Ordinary: SceneComponent = ({ start }) => {
  const r = rel(start);
  const legend = useEnter(r(260.0), 12);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TopLeft at={r(252.3)}>Trained on simulation</TopLeft>
      <div style={{ position: "relative", marginTop: 40 }}>
        <OutlierCloud
          fillAt={r(252.6)}
          fillOver={r(258.6) - r(252.6)}
          boundaryAt={r(257.2)}
          cloudLabel="ordinary"
          cloudLabelAt={r(257.6)}
          probes={[
            { ...INSIDE[0], at: r(260.4) },
            { ...INSIDE[1], at: r(261.1) },
            { ...OUTLIER, at: r(262.6), label: "doesn’t fit" },
          ]}
        />
        <div style={{ position: "absolute", right: 20, top: 0, display: "flex", alignItems: "center", gap: 12, opacity: legend }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: C.white, boxShadow: `0 0 8px ${C.white}` }} />
          <Mono size={22} color={C.white}>
            real events
          </Mono>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Same cloud, read honestly: the flag is a pointer, not a discovery; the
 * cloud is named for what it is; and every event outside it earns a look. */
export const LookHere: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const flag = frame >= r(268.7) ? "look here" : "doesn’t fit";
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TopLeft at={r(270.7)}>Trained on simulation</TopLeft>
      <div style={{ position: "relative", marginTop: 40 }}>
        <OutlierCloud
          fillAt={-400}
          fillOver={10}
          boundaryAt={-300}
          cloudLabel="known physics"
          cloudSub="what the simulation encodes"
          cloudLabelAt={r(273.6)}
          struck={{ label: "discovery", at: r(267.0) }}
          probes={[
            { ...INSIDE[0], at: -200 },
            { ...INSIDE[1], at: -180 },
            { ...OUTLIER, at: -120, label: flag },
            { x: -1.45, y: 0.75, at: r(276.6), label: "second look" },
            { x: 0.35, y: 1.5, at: r(277.4), label: "second look" },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

const FlowArrow: React.FC<{ at: number; color: string; width?: number }> = ({ at, color, width = 150 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <svg width={width} height={30} style={{ overflow: "visible", opacity: p > 0 ? 1 : 0 }}>
      <line x1={0} y1={15} x2={(width - 18) * p} y2={15} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <polygon points={`${(width - 18) * p + 18},15 ${(width - 18) * p},4 ${(width - 18) * p},26`} fill={color} />
    </svg>
  );
};

/**
 * The fourth job runs the other way. Today's detector feeds the model; then
 * the model points out at a detector that is still only a drawing, and the
 * drawing is stamped as not built.
 */
export const FlipDirection: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const left = useEnter(r(282.4), 14);
  const right = useEnter(r(285.0), 14);
  const stamp = useEnter(r(288.2), 10);
  const sweep = interpolate(frame, [r(286.0), r(289.6)], [0, 1], clamp);
  const leftDim = interpolate(frame, [r(285.0), r(285.8)], [1, 0.45], clamp);
  const size = 440;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TopLeft at={r(280.4)}>Job 4 · detector design</TopLeft>
      <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: 60 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, opacity: left * leftDim }}>
          <CollisionEvent particles={HERO} size={size} truth={0} drawAt={-60} seed={11} />
          <Mono size={24} color={C.white} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
            today
          </Mono>
        </div>
        <div style={{ opacity: leftDim }}>
          <FlowArrow at={r(282.8)} color={C.teal} />
        </div>
        <ModelBadge name="Large Physics Model" delay={r(280.4)} orbSize={170} nameSize={30} />
        <FlowArrow at={r(285.2)} color={C.neon} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 20, opacity: right }}>
          <div style={{ position: "relative", width: size, height: size }}>
            <CollisionEvent blueprint size={size} particles={[]} delay={r(285.0)} />
            {sweep > 0 && sweep < 1 ? (
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: sweep * size,
                  width: 3,
                  background: C.neon,
                  boxShadow: `0 0 18px ${C.neon}`,
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                translate: "-50% -50%",
                rotate: "-8deg",
                padding: "10px 26px",
                border: `3px solid ${C.qwen}`,
                borderRadius: 10,
                background: `${C.bgDeep}dd`,
                fontFamily: F.mono,
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: 4,
                color: C.qwen,
                whiteSpace: "nowrap",
                opacity: stamp,
              }}
            >
              NOT BUILT
            </div>
          </div>
          <Mono size={24} color={C.neon} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
            tomorrow
          </Mono>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Close of the act: the same hub, the four jobs restated as the questions
 * they answer, landing together. */
export const FourQuestions: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ marginTop: 60 }}>
        <HubSpokes
          hub={{ label: "one pretrained model" }}
          cardWidth={390}
          stagger={4}
          delay={r(290.1)}
          spokes={[
            { label: "what happened?", sub: "reconstruct", at: r(291.8) },
            { label: "what is it?", sub: "identify", at: r(291.95) },
            { label: "is it strange?", sub: "flag", at: r(292.1), accent: C.qwen },
            { label: "is it a good design?", sub: "evaluate", at: r(292.25) },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};
