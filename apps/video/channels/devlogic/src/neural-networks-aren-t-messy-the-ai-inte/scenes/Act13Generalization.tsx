import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchGrowth, type GrowthNode } from "../../shared/BranchGrowth";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { Tangle } from "../../shared/Tangle";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Glyph } from "../components/Glyphs";
import { K } from "../components/palette";
import { Scroll } from "../components/Scroll";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const YELLOW = "#F2D24B";
const GREEN = "#6FD38A";

/** A word with one letter pair lit — the pair the neuron started on. */
const Lit: React.FC<{ text: string; mark: string }> = ({ text, mark }) => {
  const i = text.toLowerCase().indexOf(mark.toLowerCase());
  if (i < 0) return <span>{text}</span>;
  return (
    <span>
      {text.slice(0, i)}
      <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>{text.slice(i, i + mark.length)}</span>
      {text.slice(i + mark.length)}
    </span>
  );
};

/**
 * The name, then the shape: an abstract neuron growing like a branch — one
 * root, offshoots, offshoots of offshoots.
 */
export const TreeBranch: SceneComponent = ({ start }) => {
  const r = rel(start);
  const g = r(933.4);
  const nodes: GrowthNode[] = [
    { x: 160, y: 380, at: r(930.4) },
    { parent: 0, x: 520, y: 220, at: g + 10 },
    { parent: 0, x: 520, y: 540, at: g + 22 },
    { parent: 1, x: 880, y: 120, at: g + 46 },
    { parent: 1, x: 880, y: 300, at: g + 56 },
    { parent: 2, x: 880, y: 500, at: g + 66 },
    { parent: 2, x: 880, y: 660, at: g + 76 },
    { parent: 3, x: 1240, y: 70, at: g + 100 },
    { parent: 4, x: 1240, y: 250, at: g + 110 },
    { parent: 4, x: 1240, y: 360, at: g + 120 },
    { parent: 5, x: 1240, y: 470, at: g + 130 },
    { parent: 6, x: 1240, y: 640, at: g + 140 },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 130, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <Kicker delay={r(922.9)}>the leftover weirdness</Kicker>
        <Reveal delay={r(926.6)} y={24}>
          <div style={{ fontFamily: F.bold, fontSize: 96, color: C.white, textShadow: textGlow(C.neon, 0.6) }}>
            Recursive generalization
          </div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 260, top: 330 }}>
        <BranchGrowth nodes={nodes} width={1400} height={720} nodeSize={34} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The idea's first, forgotten appearance: a highlighted line deep inside the
 * 2021 Multimodal Neurons paper — "conjoined features" — and the link to the
 * mess that nobody drew.
 */
export const Conjoined: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const mark = interpolate(frame, [r(945.4), r(946.4)], [0, 1], { ...clamp, easing: EASE });
  const link = interpolate(frame, [r(949.2), r(950.2)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 220, top: 170 }}>
        <Reveal delay={r(940.0)}>
          <div style={{ width: 720, padding: "36px 40px", borderRadius: 18, background: "rgba(42,50,58,0.94)", border: `1px solid ${C.teal}88`, boxShadow: "0 30px 80px rgba(0,0,0,0.5)" }}>
            <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 3 }}>DISTILL · 2021</div>
            <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, marginTop: 8 }}>Multimodal Neurons</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 30 }}>
              {Array.from({ length: 11 }, (_, i) =>
                i === 8 ? (
                  <div key={i} style={{ position: "relative", height: 40, display: "flex", alignItems: "center" }}>
                    <div style={{ position: "absolute", left: -10, top: 0, bottom: 0, width: `${mark * 62}%`, borderRadius: 6, background: `${C.neon}33` }} />
                    <span style={{ position: "relative", fontFamily: F.mono, fontSize: 30, color: mark > 0.5 ? C.neon : C.gray }}>conjoined features</span>
                  </div>
                ) : (
                  <div key={i} style={{ height: 9, width: `${70 + ((i * 37) % 28)}%`, borderRadius: 5, background: "#3A444E" }} />
                ),
              )}
            </div>
          </div>
        </Reveal>
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d="M900 700 C 1080 700, 1120 560, 1260 560" fill="none" stroke={C.gray} strokeWidth={4} strokeDasharray="10 12" opacity={link} />
      </svg>
      <div style={{ position: "absolute", left: 1270, top: 420, opacity: interpolate(frame, [r(948.6), r(949.2)], [0, 1], clamp) }}>
        <div style={{ padding: 24, borderRadius: 18, border: `1px dashed ${K.wrong}88` }}>
          <Tangle width={380} height={240} threads={7} seed={14} strokeWidth={3} />
        </div>
        <div style={{ textAlign: "center", marginTop: 14, fontFamily: F.mono, fontSize: 26, color: K.wrong }}>the mess</div>
      </div>
      <div style={{ position: "absolute", left: 1040, top: 590, opacity: link }}>
        <Icon name="cross" size={64} color={K.wrong} strokeWidth={2.4} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Watching a neuron form during retraining: it starts on yellow flowers (with
 * the odd dog in frame), then grows toward other nature, green things like
 * balls, and dogs without flowers. Every step is a neighbour; only the list
 * of endpoints looks random.
 */
export const FlowerNeuron: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const play = interpolate(frame, [r(953.4), r(971.0)], [0, 1], clamp);
  const icon = (k: "flower" | "ball" | "dog" | "dogSide", c: string) => <Glyph kind={k} size={56} color={c} sw={5} />;
  const nodes: GrowthNode[] = [
    { x: 150, y: 330, at: r(958.31), color: YELLOW, icon: icon("flower", YELLOW), label: "yellow flowers" },
    { parent: 0, x: 620, y: 140, at: r(965.71), color: GREEN, icon: <Icon name="globe" size={50} color={GREEN} />, label: "other nature" },
    { parent: 0, x: 620, y: 520, at: r(963.4), color: K.animal, icon: icon("dog", K.animal), label: "flowers + dog" },
    { parent: 1, x: 1110, y: 140, at: r(967.25), color: GREEN, icon: icon("ball", GREEN), label: "green balls" },
    { parent: 2, x: 1110, y: 520, at: r(969.05), color: K.animal, icon: icon("dogSide", K.animal), label: "dogs, no flowers" },
  ];
  const sense = interpolate(frame, [r(971.65), r(972.4)], [0, 1], clamp);
  const random = interpolate(frame, [r(973.87), r(974.6)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 180, top: 150, width: 1560 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: F.mono, fontSize: 22, color: C.gray, marginBottom: 10 }}>
          <span>retraining InceptionV1</span>
          <span>training steps →</span>
        </div>
        <div style={{ position: "relative", height: 8, borderRadius: 4, background: "#2A323A" }}>
          <div style={{ width: `${play * 100}%`, height: "100%", borderRadius: 4, background: C.neon, boxShadow: glow(C.neon, 0.5) }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 200, top: 280 }}>
        <BranchGrowth nodes={nodes} width={1500} height={660} growOver={22} />
      </div>
      {[
        { x: 200 + 385, y: 280 + 235 },
        { x: 200 + 385, y: 280 + 425 },
        { x: 200 + 865, y: 280 + 140 },
        { x: 200 + 865, y: 280 + 520 },
      ].map((p, i) => (
        <div key={i} style={{ position: "absolute", left: p.x - 22, top: p.y - 22, opacity: sense }}>
          <Icon name="check" size={44} color={C.neon} strokeWidth={2.6} />
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", justifyContent: "center", opacity: random }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "14px 30px", borderRadius: 16, border: `2px dashed ${C.gray}`, background: "rgba(26,30,35,0.9)" }}>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>end result:</span>
          {icon("flower", YELLOW)}
          <Icon name="globe" size={50} color={GREEN} />
          {icon("ball", GREEN)}
          {icon("dogSide", K.animal)}
          <span style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>?</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The same growth in a language model, twice: "iy" → Miyazaki → DIY → "do it
 * yourself" (which no longer contains iy), and a geology neuron that reaches
 * Cesium, the JavaScript library for maps of the Earth.
 */
export const LanguageToo: SceneComponent = ({ start }) => {
  const r = rel(start);
  const text: GrowthNode[] = [
    { x: 120, y: 120, at: r(978.69), label: <Lit text="iy" mark="iy" /> },
    { parent: 0, x: 520, y: 50, at: r(980.2), label: <Lit text="Miyazaki" mark="iy" /> },
    { parent: 0, x: 520, y: 200, at: r(982.33), label: <Lit text="DIY" mark="iy" /> },
    { parent: 2, x: 1000, y: 200, at: r(984.6), label: "do it yourself" },
  ];
  const geo: GrowthNode[] = [
    { x: 120, y: 90, at: r(988.9), label: "geology", color: GREEN },
    { parent: 0, x: 540, y: 90, at: r(990.0), label: "maps of the Earth", color: GREEN },
    { parent: 1, x: 1040, y: 90, at: r(991.0), label: "Cesium", color: GREEN },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 160, top: 150 }}>
        <Kicker delay={r(976.4)}>language model neurons</Kicker>
      </div>
      <div style={{ position: "absolute", left: 240, top: 250 }}>
        <BranchGrowth nodes={text} width={1300} height={260} />
      </div>
      <div style={{ position: "absolute", left: 1290, top: 405 }}>
        <Reveal delay={r(985.6)}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>no “iy” left</div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 240, top: 640 }}>
        <BranchGrowth nodes={geo} width={1300} height={180} />
      </div>
      <div style={{ position: "absolute", left: 1460, top: 662 }}>
        <Logo dir="yt-video-58" name="javascript" size={76} delay={r(988.73)} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The difference, side by side: two unrelated islands lashed together with a
 * knot (packed) against a branch that grew one neighbour at a time. Then
 * which one tells you something.
 */
export const Opposite: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const grewLit = interpolate(frame, [r(1004.73), r(1005.4)], [0, 1], clamp);
  const packedDim = interpolate(frame, [r(1007.59), r(1008.2)], [0, 1], clamp);
  const icon = (k: "flower" | "ball" | "dogSide", c: string) => <Glyph kind={k} size={46} color={c} sw={5} />;
  const branch: GrowthNode[] = [
    { x: 60, y: 120, at: r(1000.4), color: YELLOW, icon: icon("flower", YELLOW) },
    { parent: 0, x: 280, y: 60, at: r(1000.9), color: GREEN, icon: <Icon name="globe" size={40} color={GREEN} /> },
    { parent: 1, x: 500, y: 60, at: r(1001.4), color: GREEN, icon: icon("ball", GREEN) },
    { parent: 0, x: 280, y: 210, at: r(1001.2), color: K.animal, icon: icon("dogSide", K.animal) },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 160, top: 210, width: 740, opacity: 1 - packedDim * 0.55 }}>
        <Kicker delay={r(996.93)} accent={K.wrong}>
          packed · unrelated
        </Kicker>
        <div style={{ marginTop: 40, display: "flex", alignItems: "center", gap: 20 }}>
          <Reveal delay={r(997.4)}>
            <Tile kind="dog" size={190} />
          </Reveal>
          <Reveal delay={r(997.9)}>
            <Tangle width={200} height={120} threads={4} seed={2} strokeWidth={4} />
          </Reveal>
          <Reveal delay={r(998.4)}>
            <Scroll size={190} />
          </Reveal>
        </div>
        <div style={{ marginTop: 40, display: "flex", alignItems: "center", gap: 14, fontFamily: F.bold, fontSize: 38, color: K.wrong, opacity: packedDim }}>
          tells you nothing
        </div>
      </div>

      <div style={{ position: "absolute", left: 960, top: 0, width: 4, height: 1080, background: `linear-gradient(180deg, transparent, ${C.panel}, transparent)` }} />

      <div style={{ position: "absolute", left: 1040, top: 210, width: 740 }}>
        <Kicker delay={r(1000.09)}>grew · similar</Kicker>
        <div style={{ marginTop: 30, position: "relative", padding: 20, borderRadius: 20, boxShadow: grewLit > 0 ? glow(C.neon, grewLit) : "none", border: `1px solid ${C.neon}${grewLit > 0 ? "88" : "00"}` }}>
          <BranchGrowth nodes={branch} width={640} height={280} growOver={12} />
        </div>
        <div style={{ marginTop: 30, display: "flex", alignItems: "center", gap: 14, fontFamily: F.bold, fontSize: 38, color: C.neon, opacity: grewLit, textShadow: textGlow(C.neon, 0.5) }}>
          <Icon name="eye" size={48} color={C.neon} />
          how it thinks
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 130, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative", fontFamily: F.mono, fontSize: 28, color: C.gray, opacity: interpolate(frame, [r(994.8), r(995.4)], [0, 1], clamp) }}>
          superposition ⟷ generalization
        </div>
      </div>
    </AbsoluteFill>
  );
};
