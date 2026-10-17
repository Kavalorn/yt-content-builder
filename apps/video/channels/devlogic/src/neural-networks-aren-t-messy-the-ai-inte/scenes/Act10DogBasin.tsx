import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Reveal } from "../../shared/Reveal";
import { LossLandscape } from "../../shared/LossLandscape";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Glyph } from "../components/Glyphs";
import { Strike } from "../components/Marks";
import { Microscope } from "../components/Microscope";
import { Neuron } from "../components/Neuron";
import { K } from "../components/palette";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Start high on the left, a wide dog basin close by, a ridge, the car valley. */
const PROFILE = [0.92, 0.72, 0.38, 0.14, 0.1, 0.22, 0.55, 0.74, 0.5, 0.22, 0.06, 0.3, 0.62];
const DOG = { from: 0.14, to: 0.44, label: "dog basin", color: K.animal };
const CAR = { from: 0.72, to: 0.9, label: "car", color: K.vehicle };

/**
 * The same weak microscope, now as a landscape. The optimiser starts from
 * static, rolls into the wide dog basin right next to it, makes one try at
 * leaving, and stays.
 */
export const DogBasin: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const deeper = interpolate(frame, [r(712.78), r(713.6)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 160, top: 150, display: "flex", alignItems: "center", gap: 26 }}>
        <Microscope size={110} color={C.gray} focus={0.15} />
        <Kicker delay={r(692.98)} accent={C.gray}>
          same microscope
        </Kicker>
      </div>
      <div style={{ position: "absolute", left: 210, top: 330 }}>
        <LossLandscape
          profile={PROFILE}
          width={1500}
          height={540}
          delay={r(695.28)}
          regions={[
            { ...DOG, at: r(699.22) },
            { ...CAR, at: r(696.4) },
          ]}
          ball={[
            { at: r(707.66), x: 0.02 },
            { at: r(709.4), x: 0.3 },
            { at: r(710.2), x: 0.4 },
            { at: r(711.0), x: 0.27 },
            { at: r(711.8), x: 0.32 },
          ]}
        />
      </div>
      <div style={{ position: "absolute", left: 1360, top: 200, display: "flex", gap: 14, alignItems: "center" }}>
        <Reveal delay={r(703.38)}>
          <div style={{ display: "flex", gap: 10 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Glyph key={i} kind="dog" size={60} color={K.animal} sw={4} />
            ))}
          </div>
        </Reveal>
        <Reveal delay={r(704.4)}>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>training data</div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center", opacity: deeper }}>
        <div style={{ fontFamily: F.mono, fontSize: 28, color: K.animal }}>deeper layers → deeper basin</div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Reward hacking named, and the fix: the ball's reward collected in the wrong
 * place, then a reset, a short guided push along the routes real photos take
 * for the first 64 steps, and a ball that ends up in the car valley.
 */
export const RewardHacking: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const reward = interpolate(frame, [r(720.16), r(720.8)], [0, 1], { ...clamp, easing: EASE });
  const second = frame >= r(731.0);
  const quote = interpolate(frame, [r(737.38), r(738.0)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 160, top: 150 }}>
        <Kicker delay={r(718.2)} accent={K.wrong}>
          reward hacking
        </Kicker>
      </div>
      <div style={{ position: "absolute", left: 210, top: 330 }}>
        <LossLandscape
          profile={PROFILE}
          width={1500}
          height={540}
          delay={-30}
          regions={[
            { ...DOG, at: -30 },
            { ...CAR, at: -30 },
          ]}
          ball={
            second
              ? [
                  { at: r(731.0), x: 0.02 },
                  { at: r(734.6), x: 0.6 },
                  { at: r(736.4), x: 0.83 },
                ]
              : [{ at: -30, x: 0.31 }]
          }
          guide={{ from: 0.02, to: 0.62, at: r(729.6), over: 40, label: "first 64 steps", color: C.neon }}
        />
      </div>

      <div style={{ position: "absolute", left: 210 + 0.31 * 1500 - 120, top: 300, opacity: second ? 0 : reward }}>
        <div style={{ padding: "10px 22px", borderRadius: 12, background: `${C.neon}22`, border: `2px solid ${C.neon}`, fontFamily: F.mono, fontSize: 26, color: C.white, boxShadow: glow(C.neon, 0.6) }}>
          reward: high activation
        </div>
      </div>
      <div style={{ position: "absolute", left: 210 + 0.83 * 1500 - 150, top: 340, opacity: interpolate(frame, [r(722.6), r(723.2)], [0, 1], clamp) }}>
        <div style={{ position: "relative", padding: "10px 22px", borderRadius: 12, border: `2px dashed ${K.vehicle}`, fontFamily: F.mono, fontSize: 26, color: C.white }}>
          what it&apos;s for
        </div>
      </div>

      <div style={{ position: "absolute", left: 1220, top: 140, display: "flex", alignItems: "center", gap: 16 }}>
        <Reveal delay={r(727.6)}>
          <div style={{ display: "flex", gap: 8 }}>
            {(["car", "car", "dog", "car"] as const).map((k, i) => (
              <Tile key={i} kind={k} size={84} delay={r(727.8) + i * 3} />
            ))}
          </div>
        </Reveal>
        <Reveal delay={r(728.4)}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, width: 150 }}>real photos → routes</div>
        </Reveal>
      </div>
      {second ? (
        <div style={{ position: "absolute", left: 210 + 0.3 * 1500 - 120, top: 930, fontFamily: F.mono, fontSize: 30, color: C.white }}>
          step <CountUp from={0} to={64} delay={r(731.0)} duration={r(734.6) - r(731.0)} group={false} />
        </div>
      ) : null}
      <div style={{ position: "absolute", right: 140, top: 940, opacity: quote, fontFamily: F.regular, fontStyle: "italic", fontSize: 32, color: C.white }}>
        “you just need to get out of the dog basin”
        <span style={{ fontFamily: F.mono, fontStyle: "normal", fontSize: 20, color: C.gray, marginLeft: 14 }}>— the essay&apos;s author</span>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Four neurons that read from car neuron 4c:447. Under the old tool every one
 * of them showed dogs; re-rendered, two are plain car neurons and two are pose
 * neurons shared by cars and dogs. The secret-storage story is struck out.
 */
export const FourReaders: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const flipAt = r(743.4);
  const ys = [250, 430, 610, 790];
  const kinds = ["car", "car", "pose", "pose"] as const;

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {ys.map((y) => (
          <path key={y} d={`M440 540 C 600 540, 640 ${y + 60}, 800 ${y + 60}`} fill="none" stroke={K.vehicle} strokeWidth={4} opacity={interpolate(frame, [r(740.4), r(741.2)], [0, 0.7], clamp)} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 200, top: 410 }}>
        <Neuron size={240} level={0.85} accent={K.vehicle} label="4c:447" delay={r(740.2)}>
          <Glyph kind="carSide" size={140} color={K.vehicle} sw={3.5} />
        </Neuron>
      </div>
      {ys.map((y, i) => {
        const flip = interpolate(frame, [flipAt + i * 5, flipAt + i * 5 + 10], [0, 1], { ...clamp, easing: EASE_IO });
        const k = kinds[i];
        return (
          <div key={y} style={{ position: "absolute", left: 800, top: y, display: "flex", alignItems: "center", gap: 26 }}>
            <Reveal delay={r(740.6) + i * 4}>
              <div style={{ position: "relative", width: 120, height: 120 }}>
                <div style={{ position: "absolute", inset: 0, opacity: 1 - flip }}>
                  <Tile kind="dog" size={120} />
                </div>
                <div style={{ position: "absolute", inset: 0, opacity: flip, display: "flex", gap: 6 }}>
                  {k === "car" ? (
                    <Tile kind="car" size={120} />
                  ) : (
                    <div style={{ width: 120, height: 120, borderRadius: 10, background: "#171B20", border: `2px solid ${C.neon}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                      <Glyph kind="dogSide" size={56} color={K.animal} sw={5} />
                      <Glyph kind="carSide" size={56} color={K.vehicle} sw={5} />
                    </div>
                  )}
                </div>
              </div>
            </Reveal>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: k === "car" ? K.vehicle : C.neon, opacity: flip }}>
              {k === "car" ? "car" : "pose · car + dog"}
            </div>
          </div>
        );
      })}

      <div style={{ position: "absolute", left: 1380, top: 300, display: "flex", flexDirection: "column", gap: 30 }}>
        {[
          { t: "secret storage", at: r(748.2) },
          { t: "hidden code", at: r(749.32) },
        ].map((x) => (
          <Reveal key={x.t} delay={x.at - 8}>
            <div style={{ position: "relative", padding: "12px 26px", borderRadius: 12, border: `2px solid ${K.wrong}`, fontFamily: F.bold, fontSize: 36, color: K.wrong }}>
              {x.t}
              <Strike at={x.at} thickness={5} />
            </div>
          </Reveal>
        ))}
        <Reveal delay={r(753.4)}>
          <div style={{ padding: "12px 26px", borderRadius: 12, border: `2px solid ${C.neon}`, background: `${C.neon}14`, fontFamily: F.bold, fontSize: 36, color: C.neon }}>
            ordinary learning
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Was it just tight space? Two models drawn to scale by size: InceptionV1 and
 * DINOv2, more than ten times bigger and a decade newer — and the pose
 * neurons are still there in the big one.
 */
export const Dinov2: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const big = interpolate(frame, [r(763.4), r(764.6)], [0, 1], { ...clamp, easing: EASE });
  const small = 130;
  const large = Math.round(small * Math.sqrt(11));

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center" }}>
        <Reveal delay={r(759.4)}>
          <div style={{ padding: "10px 26px", borderRadius: 999, border: `2px dashed ${C.gray}`, fontFamily: F.mono, fontSize: 30, color: C.gray }}>
            only because space was tight?
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 320, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 140 }}>
        <Reveal delay={r(760.4)}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <div style={{ width: small, height: small, borderRadius: 12, border: `3px solid ${C.teal}`, background: `${C.teal}22` }} />
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>InceptionV1</div>
            <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>2014</div>
          </div>
        </Reveal>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: big }}>
          <div
            style={{
              position: "relative",
              width: large,
              height: large,
              borderRadius: 16,
              border: `3px solid ${C.neon}`,
              background: `${C.neon}12`,
              boxShadow: glow(C.neon, 0.6),
              display: "grid",
              gridTemplateColumns: "repeat(6, 1fr)",
              padding: 24,
              gap: 14,
            }}
          >
            {Array.from({ length: 36 }, (_, i) => (
              <div key={i} style={{ borderRadius: 40, border: `2px solid ${C.neon}88`, display: "flex", alignItems: "center", justifyContent: "center", opacity: interpolate(frame, [r(766.4) + (i % 9) * 2, r(766.8) + (i % 9) * 2], [0.15, 1], clamp) }}>
                <div style={{ width: "50%", height: 3, background: C.neon, rotate: `${(i * 41) % 180}deg` }} />
              </div>
            ))}
            <div style={{ position: "absolute", right: -20, top: -24, padding: "6px 16px", borderRadius: 8, background: C.neon, color: "#0E1115", fontFamily: F.mono, fontSize: 24 }}>
              &gt;10×
            </div>
          </div>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white, textShadow: textGlow(C.neon, 0.4) }}>DINOv2</div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>2023 · pose neurons still shared</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
