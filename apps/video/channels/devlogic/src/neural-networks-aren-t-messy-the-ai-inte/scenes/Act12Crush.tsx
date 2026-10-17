import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Glyph } from "../components/Glyphs";
import { Strike } from "../components/Marks";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** One plate holding a tiny line drawing (curve, loop, circle, spiral, web). */
const Plate: React.FC<{ size?: number; color?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({
  size = 110,
  color = C.neon,
  children,
  style,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: 14,
      background: "radial-gradient(circle at 50% 40%, #252C34, #15191E 85%)",
      border: `2px solid ${color}88`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      ...style,
    }}
  >
    <svg width={size * 0.74} height={size * 0.74} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
      <g fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        {children}
      </g>
    </svg>
  </div>
);

const SPIRAL = (() => {
  let d = "";
  for (let i = 0; i <= 80; i++) {
    const a = i * 0.32;
    const rr = 4 + i * 0.5;
    d += `${i === 0 ? "M" : "L"}${(50 + rr * Math.cos(a)).toFixed(1)} ${(50 + rr * Math.sin(a)).toFixed(1)} `;
  }
  return d;
})();

const WEB = (
  <>
    {[0, 45, 90, 135].map((a) => (
      <line key={a} x1={50} y1={50} x2={50 + 44 * Math.cos((a * Math.PI) / 180)} y2={50 + 44 * Math.sin((a * Math.PI) / 180)} />
    ))}
    {[0, 45, 90, 135].map((a) => (
      <line key={`m${a}`} x1={50} y1={50} x2={50 - 44 * Math.cos((a * Math.PI) / 180)} y2={50 - 44 * Math.sin((a * Math.PI) / 180)} />
    ))}
    {[14, 26, 38].map((rr) => (
      <polygon key={rr} points={Array.from({ length: 8 }, (_, i) => `${50 + rr * Math.cos((i * Math.PI) / 4)},${50 + rr * Math.sin((i * Math.PI) / 4)}`).join(" ")} />
    ))}
  </>
);

/**
 * The skeptic's objection — a roomy network never needs to pack — and the
 * answer: take the room away on purpose. Two jaws close on the box.
 */
export const Skeptic: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const press = interpolate(frame, [r(853.6), r(855.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const w = 1100 - press * 620;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 170, display: "flex", justifyContent: "center", width: "100%" }}>
        <Reveal delay={r(847.6)}>
          <div style={{ padding: "10px 26px", borderRadius: 999, border: `2px dashed ${C.gray}`, fontFamily: F.mono, fontSize: 30, color: C.gray }}>
            more room → never packs?
          </div>
        </Reveal>
      </div>
      <div style={{ position: "relative", width: w, height: 420, borderRadius: 24, border: `3px solid ${C.teal}`, background: "rgba(26,30,35,0.7)", display: "flex", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: 24, padding: 40, overflow: "hidden" }}>
        {Array.from({ length: 8 }, (_, i) => (
          <Reveal key={i} delay={r(848.4) + i * 3}>
            <div style={{ width: 90, height: 90, borderRadius: 90, border: `3px solid ${C.neon}`, background: `${C.neon}18` }} />
          </Reveal>
        ))}
      </div>
      {[-1, 1].map((side) => (
        <div
          key={side}
          style={{
            position: "absolute",
            left: side < 0 ? 960 - w / 2 - 70 : 960 + w / 2 + 10,
            top: 540 - 240,
            width: 60,
            height: 480,
            borderRadius: 10,
            background: "linear-gradient(90deg, #3A444E, #5A6570)",
            opacity: interpolate(frame, [r(852.93), r(853.4)], [0, 1], clamp),
            boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

/**
 * Layer 3b — 480 units — crushed to ten, 48 times less room with no route
 * around it. Then what superposition predicts there: one unit carrying a
 * curve, an orange spiral and a spider web on top of each other.
 */
export const Crush: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const crush = interpolate(frame, [r(860.2), r(862.6)], [0, 1], { ...clamp, easing: EASE_IO });
  const cols = 30;
  const rows = 16;
  const keep = new Set([47, 98, 133, 190, 241, 266, 318, 355, 402, 437]);
  const keepList = Array.from(keep);
  const cell = 26;
  const gap = 6;
  const gridW = cols * cell + (cols - 1) * gap;
  const gx = 960 - gridW / 2;
  const gy = 300;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(869.4)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center", gap: 30, alignItems: "center" }}>
          <Kicker delay={r(856.4)}>InceptionV1 · layer 3b</Kicker>
          <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>
            {crush < 0.5 ? "480" : "10"}
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginLeft: 12 }}>neurons</span>
          </div>
        </div>
        {Array.from({ length: cols * rows }, (_, i) => {
          const x = gx + (i % cols) * (cell + gap);
          const y = gy + Math.floor(i / cols) * (cell + gap);
          const k = keepList.indexOf(i);
          const enter = interpolate(frame, [r(856.4) + (i % 37) * 0.6, r(857.0) + (i % 37) * 0.6], [0, 1], clamp);
          if (k < 0) {
            const fall = interpolate(crush, [0, 0.6], [0, 1], clamp);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: x,
                  top: y + fall * (40 + random(`c-${i}`) * 60),
                  width: cell,
                  height: cell,
                  borderRadius: cell,
                  border: `2px solid ${C.teal}`,
                  opacity: enter * (1 - fall),
                }}
              />
            );
          }
          const tx = 960 - 5 * 110 + k * 110 + 20;
          const ty = 520;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x + (tx - x) * crush,
                top: y + (ty - y) * crush,
                width: cell + crush * 44,
                height: cell + crush * 44,
                borderRadius: 80,
                border: `${2 + crush * 2}px solid ${C.neon}`,
                background: `${C.neon}22`,
                opacity: enter,
                boxShadow: crush > 0.9 ? glow(C.neon, 0.5) : "none",
              }}
            />
          );
        })}
        <div style={{ position: "absolute", left: 0, right: 0, top: 720, display: "flex", justifyContent: "center", gap: 40, alignItems: "center" }}>
          <Reveal delay={r(864.47)}>
            <div style={{ fontFamily: F.bold, fontSize: 90, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>48× less room</div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 860, display: "flex", justifyContent: "center" }}>
          <Reveal delay={r(866.4)}>
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 16, fontFamily: F.mono, fontSize: 30, color: C.gray }}>
              <svg width={200} height={50}>
                <path d="M10 40 Q100 -10 190 40" fill="none" stroke={C.gray} strokeWidth={3} strokeDasharray="8 8" />
              </svg>
              route around the layer
              <Strike at={r(867.4)} thickness={4} angle={-3} />
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(869.4)} to={r(878.73) + 10}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <Kicker delay={r(869.8)} accent={K.wrong}>
              predicted
            </Kicker>
            <Neuron size={360} level={0.8} accent={K.wrong} delay={r(870.0)}>
              <svg width={220} height={220} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
                <g fill="none" strokeWidth={4} strokeLinecap="round">
                  <path d="M15 85 Q18 18 85 15" stroke={C.neon} opacity={interpolate(frame, [r(871.4), r(871.9)], [0, 1], clamp)} />
                  <path d={SPIRAL} stroke={K.animal} opacity={interpolate(frame, [r(872.4), r(872.9)], [0, 0.9], clamp)} />
                  <g stroke={C.gray} opacity={interpolate(frame, [r(873.6), r(874.1)], [0, 0.8], clamp)}>{WEB}</g>
                </g>
              </svg>
            </Neuron>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {[
              { label: "curve", at: r(871.4), node: <path d="M15 85 Q18 18 85 15" />, c: C.neon },
              { label: "orange spiral", at: r(872.4), node: <path d={SPIRAL} />, c: K.animal },
              { label: "spider web", at: r(873.6), node: WEB, c: C.gray },
            ].map((x) => (
              <Reveal key={x.label} delay={x.at} x={30} y={0}>
                <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                  <Plate size={110} color={x.c}>
                    {x.node}
                  </Plate>
                  <div style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>{x.label}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * What actually happened: the prediction struck; ten curve detectors merge
 * into one "curves and loops" unit, several circles into two; then an SAE
 * scans the crushed layer for hidden curve detectors and finds none.
 */
export const Coarser: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const merge = interpolate(frame, [r(883.4), r(885.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const merge2 = interpolate(frame, [r(887.0), r(888.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const scan = interpolate(frame, [r(891.0), r(896.2)], [0, 1], clamp);
  const plate = 92;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(889.8)}>
        <div style={{ position: "absolute", left: 140, top: 140, display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ position: "relative", fontFamily: F.mono, fontSize: 30, color: K.wrong }}>
            curve + spiral + web
            <Strike at={r(878.9)} thickness={4} angle={-3} />
          </div>
          <Reveal delay={r(880.0)}>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>clean · coarser</div>
          </Reveal>
        </div>

        <div style={{ position: "absolute", left: 140, top: 300, width: 1640, height: 260 }}>
          {Array.from({ length: 10 }, (_, i) => {
            const x0 = i * (plate + 14);
            const x1 = 1300;
            return (
              <div key={i} style={{ position: "absolute", left: x0 + (x1 - x0) * merge, top: 60, opacity: 1 - merge * (i === 0 ? 0 : 1) }}>
                <Reveal delay={r(881.4) + i * 2}>
                  <Plate size={plate} style={{ rotate: `${i * 36}deg` }}>
                    <path d="M15 85 Q18 18 85 15" />
                  </Plate>
                </Reveal>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: 1300 - 30, top: 0, opacity: merge }}>
            <Neuron size={190} level={0.85} label="curves & loops">
              <svg width={110} height={110} viewBox="0 0 100 100">
                <g fill="none" stroke={C.neon} strokeWidth={5} strokeLinecap="round">
                  <path d="M10 80 Q14 20 70 16" />
                  <path d="M30 90 Q60 40 92 46" />
                  <circle cx={66} cy={66} r={16} />
                </g>
              </svg>
            </Neuron>
          </div>
        </div>

        <div style={{ position: "absolute", left: 140, top: 640, width: 1640, height: 260 }}>
          {Array.from({ length: 5 }, (_, i) => {
            const x0 = i * (plate + 14);
            const target = i % 2 === 0 ? 1220 : 1420;
            return (
              <div key={i} style={{ position: "absolute", left: x0 + (target - x0) * merge2, top: 50, opacity: 1 - merge2 * (i < 2 ? 0 : 1) }}>
                <Reveal delay={r(886.9) + i * 2}>
                  <Plate size={plate}>
                    <circle cx={50} cy={50} r={14 + i * 7} strokeDasharray={i % 2 ? "8 6" : undefined} />
                  </Plate>
                </Reveal>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: 1220, top: 210, width: 300, display: "flex", justifyContent: "center", opacity: merge2, fontFamily: F.mono, fontSize: 26, color: C.white }}>
            2 circle neurons
          </div>
        </div>
      </Phase>

      <Phase from={r(889.8)} to={r(898.27) + 10}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 200, display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(890.2)}>sparse autoencoder · hunting</Kicker>
        </div>
        <div style={{ position: "absolute", left: 960 - 560, top: 380, width: 1120, display: "flex", justifyContent: "space-between" }}>
          {Array.from({ length: 10 }, (_, i) => (
            <Neuron key={i} size={96} level={0.5} delay={r(890.4) + i * 2} />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            left: 960 - 600 + scan * 1200 - 4,
            top: 340,
            width: 8,
            height: 190,
            borderRadius: 4,
            background: C.neon,
            boxShadow: glow(C.neon, 1.2),
            opacity: scan > 0 && scan < 1 ? 1 : 0,
          }}
        />
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", alignItems: "center", gap: 30 }}>
          <Plate size={130} color={C.gray}>
            <path d="M15 85 Q18 18 85 15" />
          </Plate>
          <Reveal delay={r(896.51)}>
            <div style={{ fontFamily: F.bold, fontSize: 72, color: C.white }}>
              hidden curve detectors: <span style={{ color: C.neon }}>0</span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Three ConvNeXt sizes drawn to scale by parameter count, a ~300× range.
 * The smallest ends with one broad vehicle neuron — car, train, cart on the
 * plus side; boat, plane, a water ox-cart on the minus side. More room splits
 * it into specific cars. Less room means broader, not folded.
 */
export const ThreeSizes: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sizes = [
    { label: "92K", p: 0.092 },
    { label: "7.06M", p: 7.06 },
    { label: "28.6M", p: 28.6 },
  ];
  const maxSide = 420;
  const split = interpolate(frame, [r(914.6), r(916.0)], [0, 1], { ...clamp, easing: EASE_IO });

  const chip = (t: string, c: string) => (
    <div key={t} style={{ padding: "6px 14px", borderRadius: 999, border: `1px solid ${c}`, fontFamily: F.mono, fontSize: 22, color: C.white }}>
      {t}
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(906.4)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 160, display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(898.6)}>three ConvNeXt models</Kicker>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 260, height: 520, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 120 }}>
          {sizes.map((s, i) => {
            const side = Math.max(14, maxSide * Math.sqrt(s.p / 28.6));
            return (
              <Reveal key={s.label} delay={r(899.0) + i * 12}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
                  <div style={{ width: side, height: side, borderRadius: 8, border: `3px solid ${C.neon}`, background: `${C.neon}18`, boxShadow: glow(C.neon, 0.4) }} />
                  <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{s.label}</div>
                </div>
              </Reveal>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", justifyContent: "center" }}>
          <Reveal delay={r(903.6)}>
            <div style={{ fontFamily: F.mono, fontSize: 36, color: C.neon }}>~300× range</div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(906.4)} to={r(918.3)}>
        <div style={{ position: "absolute", left: 140, top: 200, opacity: 1 - split * 0.4 }}>
          <Kicker delay={r(906.8)}>smallest · last layer</Kicker>
        </div>
        <div style={{ position: "absolute", left: 140, top: 300, display: "flex", alignItems: "center", gap: 40, opacity: 1 - split * 0.4 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <div style={{ fontFamily: F.bold, fontSize: 48, color: C.neon }}>+</div>
            <div style={{ display: "flex", gap: 10 }}>
              <Glyph kind="carSide" size={90} color={K.vehicle} sw={4} />
              <Glyph kind="train" size={90} color={K.vehicle} sw={4} />
            </div>
            <div style={{ display: "flex", gap: 8 }}>{["car", "train", "cart"].map((t) => chip(t, K.vehicle))}</div>
          </div>
          <Neuron size={200} level={0.8} accent={K.vehicle} delay={r(907.0)} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, opacity: interpolate(frame, [r(909.6), r(910.2)], [0, 1], clamp) }}>
            <div style={{ fontFamily: F.bold, fontSize: 48, color: K.wrong }}>−</div>
            <div style={{ display: "flex", gap: 10 }}>
              <Glyph kind="boat" size={90} color={C.gray} sw={4} />
              <Glyph kind="plane" size={90} color={C.gray} sw={4} />
            </div>
            <div style={{ display: "flex", gap: 8 }}>{["boat", "plane", "water ox-cart"].map((t) => chip(t, K.wrong))}</div>
          </div>
        </div>

        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: split }}>
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M580 520 C 640 700, 980 ${689 + i * 90}, 1180 ${689 + i * 90}`} fill="none" stroke={K.vehicle} strokeWidth={3} />
          ))}
        </svg>
        <div style={{ position: "absolute", left: 1180, top: 650, display: "flex", flexDirection: "column", gap: 12, opacity: split }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, height: 78 }}>
              <Neuron size={74} level={0.7} accent={K.vehicle}>
                <Glyph kind={i % 2 ? "car" : "carSide"} size={46} color={K.vehicle} sw={5} />
              </Neuron>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 1300, top: 580, opacity: split, fontFamily: F.mono, fontSize: 26, color: C.gray }}>larger model · specific cars</div>
      </Phase>

      <Phase from={r(918.3)} to={r(922.03) + 10}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 20, opacity: 0.8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Glyph kind="dog" size={110} color={K.animal} sw={4} />
              <Glyph kind="plane" size={110} color={K.vehicle} sw={4} />
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>folded</div>
            <Strike at={r(918.9)} />
          </div>
          <Reveal delay={r(920.03)}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
              <Neuron size={240} level={0.85} accent={C.neon}>
                <div style={{ display: "flex", gap: 4 }}>
                  <Glyph kind="carSide" size={60} color={C.neon} sw={5} />
                  <Glyph kind="train" size={60} color={C.neon} sw={5} />
                </div>
              </Neuron>
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>broader</div>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
