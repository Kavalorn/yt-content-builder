import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Tangle } from "../../shared/Tangle";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, mixHex } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { type GlyphKind } from "../components/Glyphs";
import { VMark } from "../components/Marks";
import { Neuron, spikes } from "../components/Neuron";
import { K } from "../components/palette";
import { PhotoGrid } from "../components/PhotoGrid";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The expectation and what happened instead: a dashed knot labelled
 * "expected" that never materialises, and beside it neuron after neuron
 * coming back with an explanation and a prediction that held.
 */
export const LanguageModels: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const gone = interpolate(frame, [r(462.21), r(463.0)], [0, 1], clamp);
  const rows = 6;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 160, top: 220, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <Kicker delay={r(456.4)}>language models</Kicker>
        <Reveal delay={r(457.6)}>
          <div style={{ position: "relative", padding: 30, borderRadius: 20, border: `2px dashed ${K.wrong}88`, opacity: 1 - gone * 0.6 }}>
            <Tangle width={560} height={360} threads={8} seed={19} drawAt={r(457.8)} drawOver={40} strokeWidth={3} />
            <div style={{ position: "absolute", left: 30, top: -20, padding: "4px 14px", background: "#1A1E23", fontFamily: F.mono, fontSize: 24, color: K.wrong }}>
              expected
            </div>
          </div>
        </Reveal>
        <div style={{ position: "relative", fontFamily: F.bold, fontSize: 40, color: C.gray, opacity: gone }}>
          never showed up
        </div>
      </div>

      <div style={{ position: "absolute", left: 1000, top: 220, width: 760 }}>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 50, paddingRight: 10, marginBottom: 18, fontFamily: F.mono, fontSize: 22, color: C.gray, opacity: interpolate(frame, [r(463.2), r(463.8)], [0, 1], clamp) }}>
          <span>explained</span>
          <span>predicted</span>
        </div>
        {Array.from({ length: rows }, (_, i) => (
          <Reveal key={i} delay={r(463.4) + i * 14} x={30} y={0}>
            <div style={{ display: "flex", alignItems: "center", gap: 22, height: 84, borderBottom: `1px solid ${C.panel}` }}>
              <div style={{ width: 34, height: 34, borderRadius: 34, border: `3px solid ${C.neon}`, background: `${C.neon}22` }} />
              <div style={{ flex: 1, height: 10, borderRadius: 6, background: "#3A444E", maxWidth: 300 + ((i * 53) % 120) }} />
              <div style={{ flex: 1 }} />
              <div style={{ width: 120, display: "flex", justifyContent: "center" }}>
                <Icon name="check" size={40} color={C.neon} strokeWidth={2.4} />
              </div>
              <div style={{ width: 120, display: "flex", justifyContent: "center", opacity: interpolate(frame, [r(466.0) + i * 14, r(466.4) + i * 14], [0, 1], clamp) }}>
                <Icon name="check" size={40} color={C.neon} strokeWidth={2.4} />
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Months of clean results, then the famous "messy" exhibits pulled out for a
 * second look — 4e:55 first. Its grid opens, and the V arrives at once.
 */
export const Reopen: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const months = 8;
  const pick = interpolate(frame, [r(476.17), r(476.8)], [0, 1], clamp);

  const caseCard = (title: string, sub: string, i: number, picked: boolean) => (
    <Reveal key={title} delay={r(472.6) + i * 10}>
      <div
        style={{
          width: 420,
          padding: "26px 30px",
          borderRadius: 16,
          background: "rgba(42,50,58,0.92)",
          border: `2px solid ${picked ? mixHex(C.teal, C.neon, pick) : C.teal}`,
          boxShadow: picked && pick > 0 ? glow(C.neon, pick) : "none",
          opacity: picked ? 1 : 1 - pick * 0.5,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 3 }}>{sub}</div>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: K.wrong }}>?</div>
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white, marginTop: 8 }}>{title}</div>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(479.3)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", justifyContent: "center", gap: 14 }}>
          {Array.from({ length: months }, (_, i) => (
            <div
              key={i}
              style={{
                width: 90,
                height: 54,
                borderRadius: 8,
                border: `1px solid ${C.teal}`,
                background: frame > r(469.6) + i * 4 ? `${C.neon}33` : "transparent",
              }}
            />
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 310, display: "flex", justifyContent: "center", fontFamily: F.mono, fontSize: 24, color: C.gray }}>
          months of clean neurons
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 480, display: "flex", justifyContent: "center", gap: 40 }}>
          {caseCard("cats + cars", "4E:55", 0, true)}
          {caseCard("car → dogs", "CIRCUIT", 1, false)}
          {caseCard("last layer", "INCEPTIONV1", 2, false)}
        </div>
      </Phase>

      <Phase from={r(479.3)} to={r(491.23) + 10}>
        <div style={{ position: "relative" }}>
          <PhotoGrid size={150} gap={18} delay={r(479.6)} stagger={1} vAt={r(489.47) + 6} vStagger={1} />
          <div style={{ position: "absolute", left: "50%", top: "50%", translate: "-50% -50%" }}>
            <VMark at={r(489.47)} over={10} size={560} sw={6} glow={2} />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The test: the V neuron's strongest connections, one by one — V-shaped
 * flames, a fireboat's V of spray, a fox's V face — and the author's
 * question about the flame.
 */
export const Testing: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const links: { kind: GlyphKind; at: number; x: number }[] = [
    { kind: "flame", at: r(498.15), x: 760 },
    { kind: "fireboat", at: r(501.33), x: 1130 },
    { kind: "fox", at: r(504.03), x: 1500 },
  ];
  const level = spikes(frame, links.map((l) => l.at + 8), 1, 0.25);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 140, top: 120, display: "flex", alignItems: "center", gap: 18 }}>
        <Reveal delay={r(491.6)}>
          <div style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>hunch</div>
        </Reveal>
        <Reveal delay={r(493.0)}>
          <div style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>→</div>
        </Reveal>
        <Reveal delay={r(494.23)}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>test</div>
        </Reveal>
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {links.map((l) => (
          <path
            key={l.kind}
            d={`M360 440 C 520 440, ${l.x - 120} 380, ${l.x - 10} 380`}
            pathLength={1}
            fill="none"
            stroke={C.neon}
            strokeWidth={4}
            strokeDasharray="1 1"
            strokeDashoffset={1 - interpolate(frame, [l.at - 6, l.at + 10], [0, 1], { ...clamp, easing: EASE })}
            style={{ filter: `drop-shadow(0 0 8px ${C.neon})` }}
          />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 160, top: 330 }}>
        <Neuron size={220} level={level} delay={r(494.9)}>
          <VMark size={120} sw={9} at={-100} />
        </Neuron>
      </div>
      {links.map((l) => (
        <div key={l.kind} style={{ position: "absolute", left: l.x - 10, top: 230 }}>
          <Tile kind={l.kind} size={300} delay={l.at} vAt={l.at + 12} color={C.white} />
        </div>
      ))}

      <div style={{ position: "absolute", left: 0, right: 0, top: 690, display: "flex", justifyContent: "center" }}>
        <Reveal delay={r(506.31)}>
          <div style={{ width: 1400, padding: "30px 40px", borderLeft: `5px solid ${C.neon}`, background: "rgba(26,30,35,0.92)", borderRadius: "0 16px 16px 0" }}>
            <div style={{ fontFamily: F.regular, fontStyle: "italic", fontSize: 44, lineHeight: 1.3, color: C.white }}>
              “Why would an arbitrary mixture of cats and cars need to connect so strongly to a flame?”
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 14 }}>— the essay&apos;s author</div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Predictions on things that are neither cats nor cars — a bullet train, a
 * pool table — then people who spot the V unprompted, then the grid lit.
 */
export const Predictions: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const level = spikes(frame, [r(517.5), r(518.7)], 1, 0.2);
  const people = 7;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(519.0)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 160, display: "flex", justifyContent: "center", gap: 40 }}>
          <div style={{ position: "relative", padding: "8px 24px", fontFamily: F.mono, fontSize: 28, color: C.gray }}>
            <Reveal delay={r(513.0)}>neither cats nor cars</Reveal>
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", justifyContent: "center", alignItems: "center", gap: 70 }}>
          <Tile kind="train" size={380} delay={r(517.23)} vAt={r(517.6)} color={C.white} />
          <Neuron size={200} level={level} delay={r(513.4)}>
            <VMark size={110} sw={9} at={-100} />
          </Neuron>
          <Tile kind="pool" size={380} delay={r(518.43)} vAt={r(518.8)} color={C.white} />
        </div>
      </Phase>

      <Phase from={r(519.0)} to={r(524.4)}>
        <div style={{ display: "flex", gap: 46 }}>
          {Array.from({ length: people }, (_, i) => (
            <Reveal key={i} delay={r(519.4) + i * 5}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
                <div style={{ width: 96, height: 96, borderRadius: 20, background: "#1C2228", border: `2px solid ${C.neon}88`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <VMark size={70} sw={11} at={r(520.6) + i * 5} glow={0.6} />
                </div>
                <Icon name="user" size={110} color={C.white} strokeWidth={1.4} />
              </div>
            </Reveal>
          ))}
        </div>
      </Phase>

      <Phase from={r(524.4)} to={r(530.67) + 10}>
        <div style={{ position: "relative" }}>
          <PhotoGrid size={150} gap={18} stagger={0} vAt={r(524.6)} vStagger={0} neonAt={r(526.4)} />
          <div style={{ position: "absolute", left: "50%", top: "50%", translate: "-50% -50%" }}>
            <VMark at={r(524.6)} over={10} size={560} sw={6} glow={2} />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
