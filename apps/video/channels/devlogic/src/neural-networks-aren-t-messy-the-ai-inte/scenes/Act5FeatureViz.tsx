import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DenoiseField, type FieldPattern } from "../../shared/DenoiseField";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Microscope } from "../components/Microscope";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Frame: React.FC<{
  size: number;
  children: React.ReactNode;
  accent?: string;
  label?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ size, children, accent = C.gray, label, delay = 0, style }) => (
  <Reveal delay={delay}>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, ...style }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: 18,
          overflow: "hidden",
          border: `2px solid ${accent}88`,
          boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
        }}
      >
        {children}
      </div>
      {label ? <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>{label}</div> : null}
    </div>
  </Reveal>
);

/**
 * The technique's name over three of its famous products — each a different
 * neuron's "dream", generated rather than photographed.
 */
export const FeatureViz: SceneComponent = ({ start }) => {
  const r = rel(start);
  const imgs: { pattern: FieldPattern; palette: [string, string, string]; seed: number }[] = [
    { pattern: "rings", palette: ["#0E1115", C.teal, "#F4E3B0"], seed: 2 },
    { pattern: "psych", palette: ["#101317", "#8B7BF7", C.neon], seed: 3 },
    { pattern: "psych", palette: ["#101317", K.animal, "#FF7AA8"], seed: 4 },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Kicker delay={r(300.6)}>the tool</Kicker>
        <Reveal delay={r(301.06)} y={24}>
          <div style={{ fontFamily: F.bold, fontSize: 104, color: C.white, textShadow: textGlow(C.neon, 0.6) }}>
            Feature visualization
          </div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 470, display: "flex", justifyContent: "center", gap: 50 }}>
        {imgs.map((im, i) => (
          <Frame key={i} size={400} delay={r(306.2) + i * 10}>
            <DenoiseField
              cols={40}
              rows={40}
              cell={10}
              pattern={im.pattern}
              palette={im.palette}
              seed={im.seed}
              at={r(306.2) + i * 10}
              over={50}
            />
          </Frame>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The recipe, run: static on the left, nudged step by step while the chosen
 * neuron's number climbs on the right, until a picture is left.
 */
export const Recipe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const runAt = r(315.24);
  const runTo = r(323.8);
  const t = interpolate(frame, [runAt, runTo], [0, 1], { ...clamp, easing: EASE_IO });
  const done = interpolate(frame, [r(324.08), r(324.7)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 300, top: 220 }}>
        <Frame size={600} delay={r(313.42)} accent={done > 0 ? C.neon : C.gray} style={{ filter: done > 0 ? `drop-shadow(0 0 ${30 * done}px ${C.neon}66)` : undefined }}>
          <DenoiseField cols={50} rows={50} cell={12} pattern="psych" palette={["#101317", C.teal, C.neon]} seed={8} at={runAt} over={runTo - runAt} stepEvery={2} />
        </Frame>
      </div>

      <div style={{ position: "absolute", left: 1080, top: 240, display: "flex", alignItems: "flex-end", gap: 70 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ position: "relative", width: 90, height: 480, borderRadius: 14, background: "#1C2228", border: `1px solid ${C.teal}88`, overflow: "hidden" }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: `${(0.04 + t * 0.94) * 100}%`,
                background: `linear-gradient(0deg, ${C.teal}, ${C.neon})`,
                boxShadow: glow(C.neon, 0.6),
              }}
            />
          </div>
          <Icon name="bolt" size={44} color={C.neon} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <Neuron size={220} level={0.05 + t * 0.9} value={(t * 9.6 + 0.2).toFixed(1)} delay={r(314.6)} />
          <Reveal delay={r(315.6)}>
            <div style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>
              step <span style={{ color: C.white }}>
                <CountUp from={0} to={512} delay={runAt} duration={runTo - runAt} group={false} />
              </span>
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Two questions as two circles: what the neuron means, and the cheapest way
 * to raise its number. They mostly overlap — then they drift apart.
 */
export const WhatItOptimizes: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const meet = interpolate(frame, [r(335.84), r(337.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const split = interpolate(frame, [r(338.74), r(339.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const sep = 520 - meet * 330 + split * 330;

  const circle = (x: number, color: string, title: string, icon: React.ReactNode, at: number, struck?: boolean) => (
    <div style={{ position: "absolute", left: x - 260, top: 290 }}>
      <Reveal delay={at}>
        <div
          style={{
            width: 520,
            height: 520,
            borderRadius: 520,
            border: `3px solid ${color}`,
            background: `${color}14`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 18,
            opacity: struck ? 0.55 : 1,
          }}
        >
          {icon}
          <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white, textAlign: "center", maxWidth: 320 }}>{title}</div>
        </div>
      </Reveal>
    </div>
  );

  return (
    <AbsoluteFill>
      {circle(960 - sep / 2, C.neon, "what it means", <Icon name="target" size={70} color={C.neon} />, r(329.84))}
      {circle(960 + sep / 2, K.animal, "easiest way up", <Icon name="bolt" size={70} color={K.animal} />, r(331.96))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 860, display: "flex", justifyContent: "center", opacity: split }}>
        <div style={{ fontFamily: F.mono, fontSize: 36, color: K.wrong }}>≠</div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The same neuron through two instruments. Left: the early, murky picture.
 * Middle: what transformation robustness demands — the image must survive a
 * shift, a turn and a resize. Right: the identical neuron, crisp.
 */
export const MurkyToCrisp: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const jig = (at: number) => interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: EASE });

  const demos = [
    { label: "shift", at: r(353.6), style: (k: number) => ({ translate: `${k * 26}px ${k * -14}px` }) },
    { label: "rotate", at: r(354.6), style: (k: number) => ({ rotate: `${k * 14}deg` }) },
    { label: "resize", at: r(355.7), style: (k: number) => ({ scale: `${1 - k * 0.2}` }) },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 140, top: 270 }}>
        <Frame size={460} delay={r(341.82)} label="early" accent={C.gray}>
          <DenoiseField cols={46} rows={46} cell={10} pattern="v" palette={["#101317", C.teal, C.neon]} seed={9} at={r(341.9)} over={60} murky={1} />
        </Frame>
      </div>

      <div style={{ position: "absolute", left: 660, top: 220, width: 600, display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
        <Kicker delay={r(349.14)}>transformation robustness</Kicker>
        <div style={{ display: "flex", gap: 30 }}>
          {demos.map((d) => {
            const k = jig(d.at);
            return (
              <Reveal key={d.label} delay={d.at - 6}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 160, height: 160, borderRadius: 14, border: `1px dashed ${C.gray}66`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div style={{ width: 110, height: 110, borderRadius: 10, overflow: "hidden", border: `1px solid ${C.neon}88`, ...d.style(k) }}>
                      <DenoiseField cols={22} rows={22} cell={5} pattern="v" palette={["#101317", C.teal, C.neon]} progress={1} />
                    </div>
                  </div>
                  <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{d.label}</div>
                </div>
              </Reveal>
            );
          })}
        </div>
        <svg width={420} height={60} style={{ opacity: interpolate(frame, [r(357.4), r(358.1)], [0, 1], clamp) }}>
          <path d="M10 30 L400 30" stroke={C.neon} strokeWidth={4} />
          <path d="M384 16 L404 30 L384 44" stroke={C.neon} strokeWidth={4} fill="none" />
        </svg>
      </div>

      <div style={{ position: "absolute", left: 1320, top: 270 }}>
        <Frame size={460} delay={r(358.26)} label="robust" accent={C.neon}>
          <DenoiseField cols={46} rows={46} cell={10} pattern="v" palette={["#101317", C.teal, C.neon]} seed={9} at={r(358.3)} over={36} />
        </Frame>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The lesson of the act as two objects: the network, locked and untouched;
 * the microscope, coming into focus. Then the line in the author's own words.
 */
export const BetterMicroscope: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const focus = interpolate(frame, [r(363.3), r(364.6)], [0, 1], { ...clamp, easing: EASE_IO });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 360, top: 230, display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <Reveal delay={6}>
          <svg width={420} height={300} viewBox="0 0 420 300">
            {[0, 1, 2].map((c) =>
              [0, 1, 2, 3].map((i) =>
                c < 2
                  ? [0, 1, 2, 3].map((j) => (
                      <line key={`${c}-${i}-${j}`} x1={60 + c * 150} y1={45 + i * 70} x2={60 + (c + 1) * 150} y2={45 + j * 70} stroke={C.teal} strokeWidth={1.5} opacity={0.5} />
                    ))
                  : null,
              ),
            )}
            {[0, 1, 2].map((c) =>
              [0, 1, 2, 3].map((i) => (
                <circle key={`n${c}-${i}`} cx={60 + c * 150} cy={45 + i * 70} r={18} fill="#161A1F" stroke={C.neon} strokeWidth={3} />
              )),
            )}
          </svg>
        </Reveal>
        <Reveal delay={r(361.4)}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.mono, fontSize: 30, color: C.gray }}>
            <Icon name="lock" size={40} color={C.gray} />
            unchanged
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 1170, top: 200, display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <Reveal delay={r(363.06)}>
          <Microscope size={320} color={focus > 0.5 ? C.neon : C.gray} focus={focus} style={{ filter: focus > 0.5 ? `drop-shadow(0 0 16px ${C.neon}88)` : undefined }} />
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 760, display: "flex", justifyContent: "center" }}>
        <Reveal delay={r(367.94)}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div style={{ fontFamily: F.bold, fontSize: 70, color: C.white }}>
              “Same neurons. <span style={{ color: C.neon, textShadow: textGlow(C.neon) }}>Better microscope.</span>”
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>— the essay&apos;s author</div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
