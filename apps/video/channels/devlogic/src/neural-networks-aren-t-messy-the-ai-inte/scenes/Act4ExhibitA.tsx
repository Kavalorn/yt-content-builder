import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DenoiseField } from "../../shared/DenoiseField";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Strike } from "../components/Marks";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";
import { PhotoGrid } from "../components/PhotoGrid";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Glyph-space point (0…100) → pixel offset inside a `Tile` of `size`. */
const inTile = (v: number, size: number) => ((v + 14) / 128) * size;

/** A quoted line with its source, used wherever a paper's own words are on screen. */
const Quote: React.FC<{
  children: React.ReactNode;
  source: string;
  delay: number;
  color?: string;
  size?: number;
  width?: number;
}> = ({ children, source, delay, color = C.white, size = 40, width = 760 }) => (
  <Reveal delay={delay}>
    <div
      style={{
        width,
        padding: "26px 32px",
        borderLeft: `4px solid ${color}`,
        background: "rgba(26,30,35,0.92)",
        borderRadius: "0 14px 14px 0",
      }}
    >
      <div style={{ fontFamily: F.regular, fontStyle: "italic", fontSize: size, lineHeight: 1.3, color: C.white }}>
        “{children}”
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 14 }}>— {source}</div>
    </div>
  </Reveal>
);

/**
 * The neuron in a museum case with its catalogue plate — and the unit it
 * stood for, "the neuron", struck out as the thing worth studying.
 */
export const ExhibitA: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const light = interpolate(frame, [4, 30], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 360, top: 140, width: 760, height: 720 }}>
        <div
          style={{
            position: "absolute",
            left: 120,
            right: 120,
            top: -40,
            height: 600,
            background: `linear-gradient(180deg, ${C.neon}26, transparent 80%)`,
            clipPath: "polygon(35% 0, 65% 0, 100% 100%, 0 100%)",
            opacity: light,
          }}
        />
        <Reveal delay={4}>
          <div
            style={{
              width: 760,
              height: 520,
              borderRadius: 10,
              border: `2px solid ${C.gray}55`,
              background: "linear-gradient(160deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 40,
            }}
          >
            <PhotoGrid size={96} gap={10} cols={3} kinds={["cat", "car", "cat", "car", "cat", "car"]} delay={10} stagger={2} />
            <Neuron size={170} level={0.8} label="4e:55" delay={14} />
          </div>
          <div style={{ width: 820, height: 40, marginLeft: -30, background: "#2A323A", borderRadius: 6 }} />
        </Reveal>
        <div style={{ position: "absolute", left: 200, top: 600, width: 360 }}>
          <Reveal delay={r(230.6)}>
            <div style={{ padding: "16px 22px", borderRadius: 8, background: "#EDE6D6", color: "#1A1E23", textAlign: "center" }}>
              <div style={{ fontFamily: F.bold, fontSize: 40, letterSpacing: 4 }}>EXHIBIT A</div>
              <div style={{ fontFamily: F.mono, fontSize: 20, marginTop: 4 }}>InceptionV1 · 4e:55</div>
            </div>
          </Reveal>
        </div>
      </div>

      <div style={{ position: "absolute", left: 1270, top: 340, display: "flex", flexDirection: "column", gap: 26 }}>
        <Kicker delay={r(233.4)}>unit of study</Kicker>
        <Reveal delay={r(233.8)}>
          <div style={{ position: "relative", padding: "18px 34px", borderRadius: 14, border: `2px solid ${C.teal}`, fontFamily: F.bold, fontSize: 52, color: C.white }}>
            the neuron
            <Strike at={r(236.4)} />
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Three papers on one axis, the neuron pinned to each. Zoom In carries the
 * researcher's name tag and its flat denial; Multimodal Neurons is lit as the
 * one that came close.
 */
export const ThreePapers: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const axis = interpolate(frame, [r(238.6), r(239.6)], [0, 1], { ...clamp, easing: EASE });
  const close = interpolate(frame, [r(255.6), r(256.4)], [0, 1], clamp);

  const papers = [
    { x: 380, year: "2017", title: "Feature Visualization", at: r(239.4) },
    { x: 960, year: "2020", title: "Zoom In", at: r(243.0) },
    { x: 1540, year: "2021", title: "Multimodal Neurons", at: r(254.83) },
  ];

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <line x1={200} y1={300} x2={200 + 1520 * axis} y2={300} stroke={C.teal} strokeWidth={3} />
      </svg>
      {papers.map((p, i) => {
        const isClose = i === 2;
        return (
          <div key={p.year} style={{ position: "absolute", left: p.x - 230, top: 270, width: 460 }}>
            <Reveal delay={p.at}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
                <div style={{ width: 60, height: 60, borderRadius: 60, background: "#161A1F", border: `3px solid ${C.neon}`, boxShadow: glow(C.neon, 0.6) }} />
                <div style={{ fontFamily: F.mono, fontSize: 30, color: C.neon }}>{p.year}</div>
                <div
                  style={{
                    width: 440,
                    padding: "24px 26px",
                    borderRadius: 16,
                    background: "rgba(42,50,58,0.92)",
                    border: `1px solid ${isClose ? C.neon : C.teal}${isClose ? "" : "88"}`,
                    boxShadow: isClose && close > 0 ? glow(C.neon, close * 1.2) : "0 20px 50px rgba(0,0,0,0.45)",
                  }}
                >
                  <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 3 }}>DISTILL</div>
                  <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white, marginTop: 8 }}>{p.title}</div>
                </div>
              </div>
            </Reveal>
          </div>
        );
      })}

      <div style={{ position: "absolute", left: 960 - 160, top: 640 }}>
        <Reveal delay={r(245.6)}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 18px", borderRadius: 999, background: `${C.neon}1e`, border: `1px solid ${C.neon}` }}>
            <Icon name="user" size={30} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>our researcher · co-author</span>
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 960 - 440, top: 740 }}>
        <Quote delay={r(249.0)} source="Zoom In, 2020" color={K.wrong} width={880} size={38}>
          isn&apos;t responding to some commonality of cars and cat faces
        </Quote>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The near miss: a "shared feature?" bubble over the neuron, the paper's own
 * guess with eyes and headlights ringed, a tick for the instinct — and then
 * the bubble dimming as one more piece of evidence slides in.
 */
export const SoClose: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ring = interpolate(frame, [r(265.4), r(266.2)], [0, 1], { ...clamp, easing: EASE });
  const doubt = interpolate(frame, [r(271.6), r(272.6)], [0, 1], clamp);
  const evidence = interpolate(frame, [r(271.0), r(272.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const size = 230;

  const rings = (pts: [number, number][], color: string) =>
    pts.map(([x, y]) => (
      <div
        key={`${x}-${y}`}
        style={{
          position: "absolute",
          left: inTile(x, size) - 22,
          top: inTile(y, size) - 22,
          width: 44,
          height: 44,
          borderRadius: 44,
          border: `3px solid ${color}`,
          boxShadow: glow(color, 0.8),
          opacity: ring * (1 - doubt * 0.6),
          scale: `${0.6 + ring * 0.4}`,
        }}
      />
    ));

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 260, top: 380, display: "flex", alignItems: "center", gap: 60 }}>
        <div style={{ position: "relative" }}>
          <Tile kind="cat" size={size} />
          {rings(
            [
              [38, 50],
              [62, 50],
            ],
            C.neon,
          )}
        </div>
        <Neuron size={170} level={0.7} label="4e:55" />
        <div style={{ position: "relative" }}>
          <Tile kind="car" size={size} />
          {rings(
            [
              [25, 52],
              [75, 52],
            ],
            C.neon,
          )}
        </div>
      </div>

      <div style={{ position: "absolute", left: 600, top: 150, opacity: 1 - doubt * 0.65 }}>
        <Reveal delay={r(260.6)}>
          <div style={{ position: "relative", padding: "22px 40px", borderRadius: 40, background: "#232A31", border: `2px solid ${C.neon}88`, display: "flex", alignItems: "center", gap: 20 }}>
            <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>shared feature?</span>
            <div style={{ opacity: interpolate(frame, [r(267.89), r(268.4)], [0, 1], clamp) }}>
              <Icon name="check" size={56} color={C.neon} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{ position: "absolute", left: 200, top: 104, width: 26, height: 26, borderRadius: 26, background: "#232A31", border: `2px solid ${C.neon}88` }} />
          <div style={{ position: "absolute", left: 230, top: 140, width: 16, height: 16, borderRadius: 16, background: "#232A31", border: `2px solid ${C.neon}88` }} />
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 260, top: 760, opacity: 1 - doubt * 0.65 }}>
        <Quote delay={r(264.6)} source="Multimodal Neurons, 2021" color={C.neon} width={900} size={38}>
          perhaps cat eyes and car lights look similar
        </Quote>
      </div>

      <div
        style={{
          position: "absolute",
          left: interpolate(evidence, [0, 1], [1960, 1420]),
          top: 330,
          width: 380,
          height: 380,
          borderRadius: 18,
          overflow: "hidden",
          border: `2px solid ${C.gray}66`,
          boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
          rotate: "4deg",
        }}
      >
        <DenoiseField cols={32} rows={32} cell={12} progress={1} palette={["#101317", K.animal, K.vehicle]} seed={5} />
      </div>
    </AbsoluteFill>
  );
};

/** Whisker strokes and chrome glints laid over the dream image. */
const Whiskers: React.FC<{ t: number }> = ({ t }) => (
  <g stroke="#F4F1EA" strokeWidth={3} fill="none" strokeLinecap="round" opacity={t}>
    {[
      "M70 180 Q150 170 250 200",
      "M60 220 Q150 215 255 225",
      "M70 262 Q150 262 250 248",
      "M90 330 Q170 320 260 345",
      "M80 370 Q170 372 262 366",
    ].map((d) => (
      <path key={d} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t} />
    ))}
  </g>
);

const Chrome: React.FC<{ t: number }> = ({ t }) => (
  <g opacity={t}>
    <defs>
      <linearGradient id="chrome" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.45" stopColor="#B8C2CC" />
        <stop offset="0.55" stopColor="#58626C" />
        <stop offset="1" stopColor="#E8EEF2" />
      </linearGradient>
    </defs>
    {[
      [360, 150, 150, 22],
      [340, 240, 190, 18],
      [380, 330, 130, 26],
      [350, 410, 170, 16],
    ].map(([x, y, w, h]) => (
      <rect key={`${x}-${y}`} x={x} y={y} width={w * t} height={h} rx={h / 2} fill="url(#chrome)" />
    ))}
  </g>
);

/**
 * The synthetic image itself: amber-and-violet psychedelia with whiskers drawn
 * in on the left and chrome on the right as they are named. Then the verdict
 * in the paper's own words, and the two tiles bolted together by it.
 */
export const ThePicture: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const wh = interpolate(frame, [r(280.47), r(281.6)], [0, 1], { ...clamp, easing: EASE });
  const ch = interpolate(frame, [r(282.77), r(283.7)], [0, 1], { ...clamp, easing: EASE });
  const glue = interpolate(frame, [r(292.31), r(293.0)], [0, 1], { ...clamp, easing: EASE });

  const callout = (label: string, at: number, x: number, y: number) => (
    <div style={{ position: "absolute", left: x, top: y }}>
      <Reveal delay={at}>
        <div style={{ padding: "10px 22px", borderRadius: 999, background: "#0E1115", border: `2px solid ${C.white}`, fontFamily: F.mono, fontSize: 30, color: C.white }}>
          {label}
        </div>
      </Reveal>
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(286.6)}>
        <div style={{ position: "absolute", left: 960 - 300, top: 200 }}>
          <Reveal delay={r(276.19)}>
            <div style={{ position: "relative", width: 600, height: 600, borderRadius: 20, overflow: "hidden", border: `2px solid ${C.gray}66`, boxShadow: "0 40px 100px rgba(0,0,0,0.6)" }}>
              <DenoiseField cols={50} rows={50} cell={12} at={r(276.19)} over={70} palette={["#101317", K.animal, K.vehicle]} seed={5} />
              <svg width={600} height={600} style={{ position: "absolute", inset: 0 }}>
                <Whiskers t={wh} />
                <Chrome t={ch} />
              </svg>
            </div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 120, display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(276.4)}>synthetic · what 4e:55 wants to see</Kicker>
        </div>
        {callout("whiskers", r(280.8), 380, 380)}
        {callout("chrome", r(283.0), 1320, 460)}
      </Phase>

      <Phase from={r(286.6)} to={r(294.07) + 10}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 200, display: "flex", justifyContent: "center" }}>
          <Reveal delay={r(288.61)}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <div style={{ fontFamily: F.mono, fontSize: 40, color: C.gray }}>genuinely</div>
              <div style={{ fontFamily: F.mono, fontWeight: 700, fontSize: 120, color: K.wrong, textShadow: textGlow(K.wrong, 0.8) }}>
                OR(cat, car)
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>— Multimodal Neurons, 2021</div>
            </div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 600, display: "flex", justifyContent: "center", alignItems: "center", gap: 20 }}>
          <Tile kind="cat" size={220} delay={r(292.31)} style={{ translate: `${(1 - glue) * -80}px 0px` }} />
          <div style={{ width: 70, height: 16, borderRadius: 4, background: K.wrong, opacity: glue, boxShadow: glow(K.wrong, 0.7) }} />
          <Tile kind="car" size={220} delay={r(292.31)} style={{ translate: `${(1 - glue) * 80}px 0px` }} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The picture handed back to the process that made it: the image dissolves
 * to static while a question mark waits on how it got there.
 */
export const HowMade: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const back = interpolate(frame, [r(295.0), r(298.4)], [1, 0], { ...clamp, easing: EASE_IO });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <div style={{ width: 520, height: 520, borderRadius: 20, overflow: "hidden", border: `2px solid ${C.gray}66` }}>
          <DenoiseField cols={44} rows={44} cell={520 / 44} progress={back} palette={["#101317", K.animal, K.vehicle]} seed={5} />
        </div>
        <Reveal delay={r(295.6)}>
          <div style={{ fontFamily: F.bold, fontSize: 260, color: C.neon, textShadow: textGlow(C.neon, 1) }}>?</div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
