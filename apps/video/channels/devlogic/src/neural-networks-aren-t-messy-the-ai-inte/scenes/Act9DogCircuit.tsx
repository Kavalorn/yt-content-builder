import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { DenoiseField } from "../../shared/DenoiseField";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Glyph } from "../components/Glyphs";
import { VMark } from "../components/Marks";
import { Microscope } from "../components/Microscope";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The film's one subscribe beat, with the detective's V behind it. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", opacity: 0.18 }}>
        <VMark at={4} size={760} sw={4} glow={2} />
      </div>
      <SubscribeCard delay={r(614.2)} pressAt={r(617.4)} />
    </AbsoluteFill>
  );
};

/** One neuron wired into a fan of others; used for the car → dogs circuit. */
const Fan: React.FC<{
  at: number;
  x: number;
  y: number;
  spread?: number;
  targets?: number;
  scale?: number;
}> = ({ at, x, y, spread = 360, targets = 5, scale = 1 }) => {
  const frame = useCurrentFrame();
  const wire = interpolate(frame, [at, at + 24], [0, 1], { ...clamp, easing: EASE });
  const tx = x + 420 * scale;
  const ys = Array.from({ length: targets }, (_, i) => y - spread / 2 + (i * spread) / (targets - 1));
  return (
    <>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {ys.map((ty) => (
          <path
            key={ty}
            d={`M${x + 70 * scale} ${y} C ${x + 220 * scale} ${y}, ${tx - 160 * scale} ${ty}, ${tx - 50 * scale} ${ty}`}
            pathLength={1}
            fill="none"
            stroke={K.vehicle}
            strokeWidth={4 * scale}
            strokeDasharray="1 1"
            strokeDashoffset={1 - wire}
            style={{ filter: `drop-shadow(0 0 6px ${K.vehicle})` }}
          />
        ))}
      </svg>
      <div style={{ position: "absolute", left: x - 75 * scale, top: y - 75 * scale }}>
        <Neuron size={150 * scale} level={0.85} accent={K.vehicle} delay={at - 10}>
          <Glyph kind="carSide" size={90 * scale} color={K.vehicle} sw={4} />
        </Neuron>
      </div>
      {ys.map((ty, i) => (
        <div key={ty} style={{ position: "absolute", left: tx - 50 * scale, top: ty - 50 * scale }}>
          <Neuron size={100 * scale} level={wire * 0.6} accent={K.animal} delay={at + i * 3}>
            <Glyph kind="dog" size={60 * scale} color={K.animal} sw={4} />
          </Neuron>
        </div>
      ))}
    </>
  );
};

/**
 * Exhibit B: a 2019 circuit tool that could show only two things —
 * feature-visualisation thumbnails and weights — and in it a car neuron
 * pouring into a row of dog neurons, taken to Chris Olah.
 */
export const SecondExhibit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(626.3)}>
        <Reveal delay={r(621.0)}>
          <div style={{ padding: "26px 60px", borderRadius: 10, background: "#EDE6D6", color: "#1A1E23", textAlign: "center", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
            <div style={{ fontFamily: F.bold, fontSize: 80, letterSpacing: 6 }}>EXHIBIT B</div>
            <div style={{ fontFamily: F.mono, fontSize: 30, marginTop: 6, opacity: interpolate(frame, [r(624.03), r(624.6)], [0, 1], clamp) }}>
              a circuit
            </div>
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(626.3)} to={r(644.49) + 10}>
        <div style={{ position: "absolute", left: 160, top: 170 }}>
          <AppWindow title="circuit explorer · 2019" width={1100} height={720} delay={r(626.6)}>
            <div style={{ position: "absolute", left: 30, top: 30, display: "flex", gap: 14, opacity: interpolate(frame, [r(631.0), r(631.6)], [0, 1], clamp) }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} style={{ width: 90, height: 90, borderRadius: 8, overflow: "hidden", border: `1px solid ${C.gray}55` }}>
                  <DenoiseField cols={18} rows={18} cell={5} progress={1} seed={20 + i} palette={["#101317", i % 2 ? K.animal : K.vehicle, "#E6E0F8"]} />
                </div>
              ))}
              <div style={{ alignSelf: "center", marginLeft: 12, fontFamily: F.mono, fontSize: 20, color: C.gray }}>feature viz</div>
            </div>
            <div style={{ position: "absolute", left: 30, top: 150, fontFamily: F.mono, fontSize: 20, color: C.gray, opacity: interpolate(frame, [r(633.0), r(633.6)], [0, 1], clamp) }}>
              weights
            </div>
          </AppWindow>
        </div>
        <div style={{ position: "absolute", left: 160, top: 170 + 52, width: 1100, height: 668 }}>
          <Fan at={r(639.6)} x={260} y={400} spread={380} scale={1} />
        </div>

        <div style={{ position: "absolute", left: 1370, top: 340, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <Reveal delay={r(637.13)}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <div style={{ display: "flex", gap: 30 }}>
                <Icon name="user" size={110} color={C.neon} strokeWidth={1.4} />
                <Icon name="user" size={110} color={C.white} strokeWidth={1.4} />
              </div>
              <div style={{ display: "flex", gap: 30, fontFamily: F.mono, fontSize: 22, color: C.gray }}>
                <span style={{ color: C.neon }}>researcher</span>
                <span>Chris Olah</span>
              </div>
            </div>
          </Reveal>
          <Reveal delay={r(641.0)}>
            <div style={{ marginTop: 30, fontFamily: F.bold, fontSize: 120, color: C.white, textShadow: textGlow(C.neon, 0.6) }}>?</div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The story that got told: the car locked away inside a group of dog neurons
 * and read back out later — "secret storage". It became superposition's first
 * example, the tools behind it went unchecked, and the count of circuits with
 * that shape stayed at one.
 */
export const SecretStorage: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const inT = interpolate(frame, [r(645.4), r(647.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const outT = interpolate(frame, [r(651.6), r(653.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const carX = outT > 0 ? interpolate(outT, [0, 1], [960, 1560]) : interpolate(inT, [0, 1], [360, 960]);
  const carOp = outT > 0 ? outT : 1 - inT * 0.85;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(657.6)}>
        <div style={{ position: "absolute", left: 960 - 290, top: 300, width: 580, height: 480, borderRadius: 30, border: `3px dashed ${K.wrong}`, background: `${K.wrong}0c` }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: -64, display: "flex", justifyContent: "center", alignItems: "center", gap: 14 }}>
            <Icon name="lock" size={44} color={K.wrong} />
            <Reveal delay={r(648.0)}>
              <span style={{ fontFamily: F.bold, fontSize: 40, color: K.wrong }}>secret storage?</span>
            </Reveal>
          </div>
          <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "repeat(3, 120px)", justifyContent: "center", alignContent: "center", gap: 30 }}>
            {Array.from({ length: 6 }, (_, i) => (
              <Neuron key={i} size={120} level={0.3 + inT * 0.5 - outT * 0.3} accent={K.animal} delay={r(644.6) + i * 3}>
                <Glyph kind="dog" size={74} color={K.animal} sw={4} />
              </Neuron>
            ))}
          </div>
        </div>
        <div style={{ position: "absolute", left: carX - 100, top: 450, opacity: carOp }}>
          <Glyph kind="carSide" size={200} color={K.vehicle} sw={3} style={{ filter: `drop-shadow(0 0 12px ${K.vehicle})` }} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 870, display: "flex", justifyContent: "center" }}>
          <Reveal delay={r(654.39)}>
            <div style={{ padding: "12px 30px", borderRadius: 12, border: `2px solid ${C.white}`, fontFamily: F.mono, fontSize: 30, color: C.white }}>
              superposition · example #1
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(657.6)} to={r(671.73) + 10}>
        <div style={{ position: "absolute", left: 220, top: 300, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <Microscope size={260} color={C.gray} focus={0.2} />
          <Reveal delay={r(659.4)}>
            <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>tools · unchecked</div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 760, top: 260 }}>
          <Kicker delay={r(662.55)}>circuits with this shape</Kicker>
          <div style={{ display: "flex", gap: 30, marginTop: 40 }}>
            {[0, 1, 2].map((i) => (
              <Reveal key={i} delay={i === 0 ? r(662.8) : r(667.2) + i * 6}>
                <div
                  style={{
                    width: 260,
                    height: 300,
                    borderRadius: 20,
                    border: i === 0 ? `2px solid ${K.vehicle}` : `2px dashed ${C.gray}55`,
                    background: i === 0 ? "rgba(42,50,58,0.9)" : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {i === 0 ? (
                    <div style={{ position: "relative", width: 220, height: 220 }}>
                      <svg width={220} height={220} viewBox="0 0 220 220">
                        {[30, 70, 110, 150, 190].map((y) => (
                          <line key={y} x1={40} y1={110} x2={180} y2={y} stroke={K.vehicle} strokeWidth={3} />
                        ))}
                        <circle cx={40} cy={110} r={20} fill="#161A1F" stroke={K.vehicle} strokeWidth={4} />
                        {[30, 70, 110, 150, 190].map((y) => (
                          <circle key={`d${y}`} cx={180} cy={y} r={14} fill="#161A1F" stroke={K.animal} strokeWidth={4} />
                        ))}
                      </svg>
                    </div>
                  ) : (
                    <div style={{ fontFamily: F.bold, fontSize: 90, color: `${C.gray}55` }}>?</div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
          <div style={{ marginTop: 30, fontFamily: F.bold, fontSize: 64, color: C.white }}>
            <span style={{ color: K.vehicle }}>1</span>
            <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, marginLeft: 20, opacity: interpolate(frame, [r(667.4), r(668.0)], [0, 1], clamp) }}>
second one published: none
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A car and a dog side by side at the same angle, with the shared pose drawn. */
const PosePair: React.FC<{ angle: number; flip?: boolean; at: number }> = ({ angle, flip, at }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const axis = interpolate(frame, [at + 16, at + 30], [0, 1], { ...clamp, easing: EASE });
  const tf = `${flip ? "scaleX(-1) " : ""}rotate(${angle}deg)`;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, opacity: e, translate: `0px ${(1 - e) * 20}px` }}>
      {(["dogSide", "carSide"] as const).map((k) => (
        <div key={k} style={{ position: "relative", width: 260, height: 200, borderRadius: 18, background: "#171B20", border: `1px solid ${C.panel}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ transform: tf }}>
            <Glyph kind={k} size={170} color={k === "dogSide" ? K.animal : K.vehicle} sw={3} />
          </div>
          <div
            style={{
              position: "absolute",
              left: 30,
              right: 30,
              top: "50%",
              height: 4,
              marginTop: -2,
              background: C.neon,
              boxShadow: glow(C.neon, 0.8),
              transform: tf,
              scale: `${axis} 1`,
              opacity: 0.85,
            }}
          />
        </div>
      ))}
    </div>
  );
};

/**
 * What cars and dogs really share: pose. Three pairs, each car and dog at
 * the same body angle with the axis drawn through both. Then the count —
 * more than a hundred pose neurons — as a field of cells, one arrow each.
 */
export const Pose: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const n = 104;
  const fill = interpolate(frame, [r(679.6), r(684.6)], [0, n], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(678.5)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(675.79)}>shared pose</Kicker>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 240, display: "flex", justifyContent: "center", gap: 70 }}>
          <PosePair angle={0} at={r(673.6)} />
          <PosePair angle={-18} at={r(674.4)} flip />
          <PosePair angle={14} at={r(675.2)} />
        </div>
      </Phase>

      <Phase from={r(678.5)} to={r(690.2) + 10}>
        <div style={{ position: "absolute", left: 160, top: 300, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontFamily: F.bold, fontSize: 200, color: C.neon, textShadow: textGlow(C.neon, 1) }}>
            <CountUp from={0} to={100} delay={r(679.6)} duration={r(684.6) - r(679.6)} suffix="+" />
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>pose neurons · InceptionV1</div>
          <div style={{ display: "flex", gap: 20, marginTop: 20, opacity: interpolate(frame, [r(684.0), r(684.6)], [0, 1], clamp) }}>
            <Glyph kind="carSide" size={80} color={K.vehicle} sw={4} />
            <Glyph kind="dogSide" size={80} color={K.animal} sw={4} />
            <Glyph kind="boat" size={80} color={C.gray} sw={4} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 860, top: 220, display: "grid", gridTemplateColumns: "repeat(13, 60px)", gap: 12 }}>
          {Array.from({ length: n }, (_, i) => {
            const on = Math.max(0, Math.min(1, fill - i));
            const dimAll = interpolate(frame, [r(688.17), r(688.9)], [0, 1], clamp);
            return (
              <div
                key={i}
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 60,
                  border: `2px solid ${mixHex("#2A323A", C.neon, on)}`,
                  background: `${C.neon}${on > 0 ? "1a" : "00"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: 0.35 + on * 0.65 - dimAll * 0.25,
                }}
              >
                <div style={{ width: 30, height: 3, background: C.neon, rotate: `${(i * 37) % 180}deg`, opacity: on }} />
              </div>
            );
          })}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
