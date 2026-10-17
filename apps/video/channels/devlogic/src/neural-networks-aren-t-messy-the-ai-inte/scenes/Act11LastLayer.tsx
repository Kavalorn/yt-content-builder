import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Tangle } from "../../shared/Tangle";
import { C, EASE, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Strike } from "../components/Marks";
import { Microscope as Scope } from "../components/Microscope";
import { NeuronGrid, stepValue } from "../components/NeuronGrid";
import { K } from "../components/palette";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const LADDER = [
  { label: "tools of the era", sub: "InceptionV1 · 2014", value: "~0–5%" },
  { label: "better microscope", sub: "same 2014 network", value: "~50%" },
  { label: "retrained", sub: "modern regularization", value: "~70%" },
  { label: "ConvNeXt", sub: "same size · same data", value: "~99%" },
];

/**
 * The act's one picture: InceptionV1's last layer as 100 units with the
 * readable share lit, and beside it the ladder of what changed at each step —
 * the microscope, the training, the architecture — never just the number.
 * Used by three scenes in a row so the cut between them changes nothing but
 * the state.
 */
const ReadableBoard: React.FC<{
  steps: { at: number; value: number }[];
  rungs: number[];
  active: number;
  delay?: number;
}> = ({ steps, rungs, active, delay = 0 }) => {
  const frame = useCurrentFrame();
  const v = stepValue(frame, steps);

  return (
    <>
      <div style={{ position: "absolute", left: 180, top: 210 }}>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginBottom: 20, opacity: interpolate(frame, [delay, delay + 12], [0, 1], clamp) }}>
          last layer · readable units
        </div>
        <NeuronGrid steps={steps} delay={delay} cell={54} gap={10} />
      </div>
      <div style={{ position: "absolute", left: 930, top: 170, fontFamily: F.bold, fontSize: 150, color: v > 40 ? C.neon : C.white, textShadow: v > 40 ? textGlow(C.neon, 0.7) : "none", opacity: interpolate(frame, [delay, delay + 12], [0, 1], clamp) }}>
        {Math.round(v)}%
      </div>
      <div style={{ position: "absolute", left: 930, top: 400, display: "flex", flexDirection: "column", gap: 14 }}>
        {LADDER.map((row, i) => {
          const at = rungs[i];
          if (at === undefined) return null;
          const isOn = i === active;
          return (
            <Reveal key={row.label} delay={at}>
              <div
                style={{
                  width: 820,
                  display: "flex",
                  alignItems: "center",
                  gap: 24,
                  padding: "16px 24px",
                  borderRadius: 14,
                  background: isOn ? `${C.neon}14` : "rgba(26,30,35,0.8)",
                  border: `2px solid ${isOn ? C.neon : "#2E3740"}`,
                  boxShadow: isOn ? glow(C.neon, 0.4) : "none",
                }}
              >
                <div style={{ fontFamily: F.mono, fontSize: 26, color: isOn ? C.neon : C.gray, width: 40 }}>{i + 1}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: F.bold, fontSize: 34, color: isOn ? C.white : C.gray }}>{row.label}</div>
                  <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 4 }}>{row.sub}</div>
                </div>
                <div style={{ fontFamily: F.bold, fontSize: 40, color: isOn ? C.neon : mixHex(C.gray, C.white, 0.3) }}>{row.value}</div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </>
  );
};

/**
 * Chaos in the last layer: the grid with almost nothing lit, the earlier
 * estimate quoted, the researcher's five percent, and the explanation that
 * was reached for — superposition — tagged under it.
 */
export const Chaos: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <ReadableBoard steps={[{ at: r(781.6), value: 5 }]} rungs={[r(781.43)]} active={0} delay={r(773.73)} />
      <div style={{ position: "absolute", left: 930, top: 620, width: 820 }}>
        <Reveal delay={r(777.2)}>
          <div style={{ padding: "20px 26px", borderLeft: `4px solid ${C.gray}`, background: "rgba(26,30,35,0.9)", borderRadius: "0 12px 12px 0" }}>
            <div style={{ fontFamily: F.regular, fontStyle: "italic", fontSize: 32, color: C.white }}>
              “essentially no interpretable neurons on InceptionV1&apos;s final layer”
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 10 }}>— an earlier estimate</div>
          </div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 930, top: 860, display: "flex", alignItems: "center", gap: 22, opacity: interpolate(frame, [r(785.4), r(786.2)], [0, 1], clamp) }}>
        <Tangle width={200} height={70} threads={5} seed={6} strokeWidth={3} />
        <div style={{ fontFamily: F.bold, fontSize: 40, color: K.wrong }}>superposition?</div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The test, step one and two: a better microscope on the very same 2014
 * network lights half the grid; retraining the same design lights seventy.
 */
export const Microscope: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const lostTag = interpolate(frame, [r(804.6), r(805.4)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <ReadableBoard
        steps={[
          { at: -30, value: 5 },
          { at: r(797.6), value: 50 },
          { at: r(811.6), value: 70 },
        ]}
        rungs={[-30, r(795.2), r(809.59)]}
        active={frame >= r(809.59) ? 2 : 1}
        delay={-30}
      />
      <div style={{ position: "absolute", left: 1500, top: 230, opacity: interpolate(frame, [r(795.2), r(796.0)], [0, 1], clamp) }}>
        <Scope size={130} color={C.neon} focus={1} />
      </div>
      <div style={{ position: "absolute", left: 180, top: 925, display: "flex", alignItems: "center", gap: 14, opacity: lostTag }}>
        <Icon name="file" size={36} color={C.gray} />
        <span style={{ position: "relative", fontFamily: F.mono, fontSize: 26, color: C.gray }}>
          2014 checkpoints &amp; training details
          <Strike at={r(806.4)} color={C.gray} thickness={3} angle={0} />
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 26, color: K.wrong }}>lost</span>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Step three: ConvNeXt — same size, same data, with residual connections and
 * layer normalization, upgrades made only to train better — and the last
 * layer goes to about ninety-nine percent; first layer to last, readable.
 */
export const Architecture: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const span = interpolate(frame, [r(834.4), r(836.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <ReadableBoard
        steps={[
          { at: -30, value: 70 },
          { at: r(831.21), value: 99 },
        ]}
        rungs={[-30, -30, -30, r(815.6)]}
        active={3}
        delay={-30}
      />
      <div style={{ position: "absolute", left: 1500, top: 230, display: "flex", flexDirection: "column", gap: 10 }}>
        {["residual connections", "LayerNorm"].map((t, i) => (
          <Reveal key={t} delay={r(819.4) + i * 14}>
            <div style={{ padding: "8px 18px", borderRadius: 999, border: `1px solid ${C.teal}`, fontFamily: F.mono, fontSize: 22, color: C.white, whiteSpace: "nowrap" }}>
              + {t}
            </div>
          </Reveal>
        ))}
        <Reveal delay={r(824.6)}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 6 }}>built to train better</div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 180, top: 910, width: 1580, opacity: interpolate(frame, [r(833.6), r(834.2)], [0, 1], clamp) }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: F.mono, fontSize: 22, color: C.gray, marginBottom: 10 }}>
          <span>first layer</span>
          <span>last layer</span>
        </div>
        <div style={{ height: 14, borderRadius: 8, background: "#2A323A", overflow: "hidden" }}>
          <div style={{ width: `${span * 100}%`, height: "100%", background: `linear-gradient(90deg, ${C.teal}, ${C.neon})`, boxShadow: glow(C.neon, 0.6) }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Where the mess came from: a weak microscope stacked on a network that
 * learned badly — and "law of nature" struck off the bottom of the stack.
 */
export const NotALaw: SceneComponent = ({ start }) => {
  const r = rel(start);
  const slab = (label: string, icon: React.ReactNode, at: number, color: string) => (
    <Reveal delay={at}>
      <div style={{ width: 760, display: "flex", alignItems: "center", gap: 30, padding: "24px 34px", borderRadius: 16, border: `2px solid ${color}`, background: `${color}12` }}>
        {icon}
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{label}</div>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {slab("weak microscope", <Scope size={90} color={K.animal} focus={0.1} />, r(842.6), K.animal)}
          {slab("network that learned badly", <Icon name="layers" size={90} color={K.wrong} strokeWidth={1.4} />, r(843.8), K.wrong)}
          <Reveal delay={r(839.9)}>
            <div style={{ position: "relative", width: 760, padding: "18px 34px", borderRadius: 16, border: `2px dashed ${C.gray}66`, fontFamily: F.mono, fontSize: 34, color: C.gray }}>
              law of nature
              <Strike at={r(840.8)} />
            </div>
          </Reveal>
        </div>
        <Reveal delay={r(844.6)}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <div style={{ fontFamily: F.bold, fontSize: 80, color: C.gray }}>=</div>
            <Tangle width={300} height={200} threads={6} seed={9} strokeWidth={3} />
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
