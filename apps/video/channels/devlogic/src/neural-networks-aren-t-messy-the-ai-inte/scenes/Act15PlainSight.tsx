import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AgentSwarm } from "../../shared/AgentSwarm";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Tangle } from "../../shared/Tangle";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { VMark } from "../components/Marks";
import { Microscope } from "../components/Microscope";
import { K } from "../components/palette";
import { PhotoGrid } from "../components/PhotoGrid";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** A sourced quotation; `logo` puts the maker's mark above the attribution. */
const Quote: React.FC<{
  children: React.ReactNode;
  source: string;
  delay: number;
  accent?: string;
  logo?: React.ReactNode;
  size?: number;
}> = ({ children, source, delay, accent = C.neon, logo, size = 52 }) => (
  <Reveal delay={delay}>
    <div style={{ width: 1500, padding: "40px 52px", borderLeft: `6px solid ${accent}`, background: "rgba(26,30,35,0.94)", borderRadius: "0 18px 18px 0" }}>
      <div style={{ fontFamily: F.regular, fontStyle: "italic", fontSize: size, lineHeight: 1.3, color: C.white }}>“{children}”</div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 24 }}>
        {logo}
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>— {source}</div>
      </div>
    </div>
  </Reveal>
);

/**
 * Why the knot story held: it felt right. The knot sits on screen with a
 * question over it, then Anthropic's own 2022 admission is quoted in full.
 */
export const FeltRight: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(1119.3)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Tangle width={900} height={380} threads={8} seed={11} drawAt={4} drawOver={30} />
          <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: interpolate(frame, [r(1117.12), r(1117.7)], [0, 1], clamp) }}>
            <Icon name="sparkle" size={44} color={K.animal} />
            <span style={{ fontFamily: F.bold, fontSize: 48, color: K.animal }}>intuitive</span>
          </div>
        </div>
      </Phase>
      <Phase from={r(1119.3)} to={r(1129.82) + 10}>
        <Quote
          delay={r(1119.54)}
          accent={K.wrong}
          source="Softmax Linear Units, Anthropic, 2022"
          logo={<Logo dir="yt-video-58" name="anthropic" size={60} plate delay={r(1119.54)} />}
          size={48}
        >
          superposition is often treated as the default hypothesis simply because it seems intuitively more compelling than other
          explanations, but there is little evidence.
        </Quote>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * A theory that protects itself: the mess hops from zone to zone ahead of
 * every clean result. Then the list of explanations re-ordered — a bad tool
 * and an unspotted idea first, superposition dropped to last — and the
 * unspotted idea lit as a V.
 */
export const SelfProtecting: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const zones = [
    { label: "strong signals", cleanAt: r(1133.6) },
    { label: "weak signals", cleanAt: r(1136.0) },
    { label: "unchecked neurons", cleanAt: 99999 },
  ];
  const hop = interpolate(frame, [r(1133.8), r(1134.6), r(1136.2), r(1137.0)], [0, 1, 1, 2], { ...clamp, easing: EASE_IO });
  const reorder = interpolate(frame, [r(1140.6), r(1142.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const vLit = interpolate(frame, [r(1150.32), r(1150.9)], [0, 1], clamp);
  const zoneW = 440;
  const zoneGap = 60;
  const zx = (i: number) => 960 - (3 * zoneW + 2 * zoneGap) / 2 + i * (zoneW + zoneGap);

  const rows = [
    { key: "tool", label: "a bad tool", icon: <Microscope size={60} color={C.gray} focus={0.1} />, from: 1, to: 0 },
    { key: "idea", label: "an idea not spotted yet", icon: <VMark at={-100} size={56} sw={10} glow={vLit} color={mixHex(C.gray, C.neon, vLit)} />, from: 2, to: 1 },
    { key: "sp", label: "superposition", icon: <Tangle width={80} height={44} threads={4} seed={3} strokeWidth={2.5} />, from: 0, to: 2 },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(1139.4)}>
        {zones.map((z, i) => {
          const clean = frame >= z.cleanAt;
          return (
            <div key={z.label} style={{ position: "absolute", left: zx(i), top: 380 }}>
              <Reveal delay={r(1132.4) + i * 6}>
                <div style={{ width: zoneW, height: 320, borderRadius: 20, border: `2px solid ${clean ? C.neon : "#2E3740"}`, background: clean ? `${C.neon}0e` : "rgba(26,30,35,0.8)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", padding: 26 }}>
                  {clean ? <Icon name="check" size={70} color={C.neon} strokeWidth={2.4} /> : null}
                  <div style={{ marginTop: 16, fontFamily: F.mono, fontSize: 28, color: clean ? C.white : C.gray }}>{z.label}</div>
                </div>
              </Reveal>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: zx(0) + zoneW / 2 - 110 + hop * (zoneW + zoneGap), top: 410 - Math.sin((hop % 1) * Math.PI) * 120, opacity: interpolate(frame, [r(1132.6), r(1133.0)], [0, 1], clamp) }}>
          <Tangle width={220} height={130} threads={6} seed={8} strokeWidth={3} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 200, display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(1130.2)} accent={K.wrong}>
            the mess moves
          </Kicker>
        </div>
      </Phase>

      <Phase from={r(1139.4)} to={r(1151.28) + 10}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 190, display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(1139.8)}>a messy neuron could be</Kicker>
        </div>
        {rows.map((row) => {
          const slot = row.from + (row.to - row.from) * reorder;
          const isSp = row.key === "sp";
          return (
            <div key={row.key} style={{ position: "absolute", left: 960 - 450, top: 330 + slot * 150 }}>
              <div
                style={{
                  width: 900,
                  height: 120,
                  display: "flex",
                  alignItems: "center",
                  gap: 30,
                  padding: "0 34px",
                  borderRadius: 18,
                  background: "rgba(26,30,35,0.92)",
                  border: `2px solid ${isSp ? `${K.wrong}88` : row.key === "idea" ? mixHex("#2E3740", C.neon, vLit) : "#2E3740"}`,
                  boxShadow: row.key === "idea" && vLit > 0 ? glow(C.neon, vLit) : "none",
                  opacity: interpolate(frame, [r(1139.6), r(1140.2)], [0, 1], clamp),
                }}
              >
                <div style={{ fontFamily: F.mono, fontSize: 34, color: C.gray, width: 40 }}>{Math.round(slot) + 1}</div>
                <div style={{ width: 90, display: "flex", justifyContent: "center" }}>{row.icon}</div>
                <div style={{ fontFamily: F.bold, fontSize: 42, color: isSp ? K.wrong : C.white }}>{row.label}</div>
              </div>
            </div>
          );
        })}
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The asymmetry, as two roads out of one messy neuron: "assume clean" keeps
 * going off the edge of the frame, "assume knot" runs into a wall. Then the
 * author's line about a decade spent learning how to look.
 */
export const TwoMistakes: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const up = interpolate(frame, [r(1153.4), r(1155.6)], [0, 1], { ...clamp, easing: EASE });
  const down = interpolate(frame, [r(1156.4), r(1157.4)], [0, 1], { ...clamp, easing: EASE });
  const wall = interpolate(frame, [r(1157.4), r(1157.84)], [0, 1], clamp);
  const steps = Math.max(0, (frame - r(1154.0)) / 9);

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path d="M260 420 L620 420" stroke={C.gray} strokeWidth={5} opacity={interpolate(frame, [r(1151.6), r(1152.2)], [0, 1], clamp)} />
        <path d="M620 420 C 760 420, 820 250, 1000 250 L 1920 250" pathLength={1} fill="none" stroke={C.neon} strokeWidth={5} strokeDasharray="1 1" strokeDashoffset={1 - up} style={{ filter: `drop-shadow(0 0 8px ${C.neon})` }} />
        <path d="M620 420 C 760 420, 820 590, 1000 590 L 1300 590" pathLength={1} fill="none" stroke={K.wrong} strokeWidth={5} strokeDasharray="1 1" strokeDashoffset={1 - down} />
        <rect x={1300} y={520} width={26} height={140} rx={4} fill={K.wrong} opacity={wall} style={{ filter: `drop-shadow(0 0 10px ${K.wrong})` }} />
        {up >= 1
          ? Array.from({ length: 8 }, (_, i) => {
              const x = 1060 + ((steps * 60 + i * 110) % 880);
              return <circle key={i} cx={x} cy={250} r={8} fill={C.neon} opacity={0.8} />;
            })
          : null}
      </svg>
      <div style={{ position: "absolute", left: 120, top: 370 }}>
        <Reveal delay={r(1151.6)}>
          <div style={{ padding: "16px 26px", borderRadius: 14, border: `2px solid ${C.gray}`, background: "#161A1F", fontFamily: F.bold, fontSize: 34, color: C.white }}>messy neuron</div>
        </Reveal>
      </div>
      <div style={{ position: "absolute", left: 1010, top: 170, opacity: up }}>
        <div style={{ fontFamily: F.bold, fontSize: 40, color: C.neon }}>assume clean</div>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>wrong? still a lead</div>
      </div>
      <div style={{ position: "absolute", left: 1010, top: 620, opacity: down }}>
        <div style={{ fontFamily: F.bold, fontSize: 40, color: K.wrong }}>assume knot</div>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, opacity: wall }}>wrong? dead end · stop looking</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 790, display: "flex", justifyContent: "center" }}>
        <Reveal delay={r(1158.6)}>
          <div style={{ width: 1500, padding: "26px 40px", borderLeft: `5px solid ${C.neon}`, background: "rgba(26,30,35,0.94)", borderRadius: "0 16px 16px 0" }}>
            <div style={{ fontFamily: F.regular, fontStyle: "italic", fontSize: 40, lineHeight: 1.3, color: C.white }}>
              “…most of a decade figuring out how to look at a model, instead of looking at it.”
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 12 }}>— the essay&apos;s author</div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** A small network drawing, used twice side by side for "an identical copy". */
const MiniNet: React.FC<{ color: string }> = ({ color }) => (
  <svg width={340} height={240} viewBox="0 0 340 240">
    {[0, 1].map((c) =>
      [0, 1, 2, 3].map((i) =>
        [0, 1, 2, 3].map((j) => (
          <line key={`${c}-${i}-${j}`} x1={50 + c * 120} y1={40 + i * 53} x2={50 + (c + 1) * 120} y2={40 + j * 53} stroke={color} strokeWidth={1.4} opacity={0.45} />
        )),
      ),
    )}
    {[0, 1, 2].map((c) =>
      [0, 1, 2, 3].map((i) => <circle key={`n${c}-${i}`} cx={50 + c * 120} cy={40 + i * 53} r={14} fill="#161A1F" stroke={color} strokeWidth={3} />),
    )}
  </svg>
);

/**
 * The hopeful part: a network can be read neuron by neuron and its
 * experiments rerun on an exact copy; automated scientists can do the reading;
 * and a decade of human work on vision might become months on language models.
 */
export const Laboratory: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const decade = interpolate(frame, [r(1176.6), r(1178.0)], [0, 1], { ...clamp, easing: EASE });
  const months = interpolate(frame, [r(1178.6), r(1179.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(1173.0)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(1165.6)}>the best lab science has had</Kicker>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", justifyContent: "center", alignItems: "center", gap: 60 }}>
          <Reveal delay={r(1166.2)}>
            <MiniNet color={C.neon} />
          </Reveal>
          <Reveal delay={r(1170.4)}>
            <div style={{ fontFamily: F.bold, fontSize: 90, color: C.white }}>=</div>
          </Reveal>
          <Reveal delay={r(1170.8)}>
            <MiniNet color={C.neon} />
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 700, display: "flex", justifyContent: "center", gap: 60 }}>
          {[
            { icon: "eye" as const, t: "every neuron readable", at: r(1169.0) },
            { icon: "layers" as const, t: "rerun on an exact copy", at: r(1170.8) },
          ].map((x) => (
            <Reveal key={x.t} delay={x.at}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.mono, fontSize: 30, color: C.white }}>
                <Icon name={x.icon} size={40} color={C.neon} />
                {x.t}
              </div>
            </Reveal>
          ))}
        </div>
      </Phase>

      <Phase from={r(1173.0)} to={r(1181.42) + 10}>
        <div style={{ position: "absolute", left: 80, top: 200 }}>
          <AgentSwarm
            width={900}
            height={680}
            nodes={46}
            seed={58}
            revealAt={r(1173.2)}
            revealOver={40}
            pulseAt={r(1174.4)}
            coreRadius={120}
            core={
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <Icon name="layers" size={80} color={C.neon} />
                <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>one network</div>
              </div>
            }
            label="automated scientists"
          />
        </div>
        <div style={{ position: "absolute", left: 1060, top: 360, width: 760, display: "flex", flexDirection: "column", gap: 44 }}>
          <div style={{ opacity: decade }}>
            <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginBottom: 12 }}>humans · vision models</div>
            <div style={{ height: 52, width: 720 * decade, borderRadius: 10, background: C.teal, display: "flex", alignItems: "center", paddingLeft: 20, fontFamily: F.bold, fontSize: 30, color: C.white, overflow: "hidden", whiteSpace: "nowrap" }}>
              most of a decade
            </div>
          </div>
          <div style={{ opacity: months }}>
            <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginBottom: 12 }}>automated · language models</div>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ height: 52, width: 90, borderRadius: 10, border: `2px dashed ${C.neon}`, background: `${C.neon}22` }} />
              <div style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>months?</div>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Safety: a deceptive signal still has to travel the network's own wires to
 * do anything, so downstream units read it. The author's fear is quoted, and
 * the film ends where it started — a V in a grid of cats and cars.
 */
export const PlainSight: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sig = interpolate(frame, [r(1184.4), r(1187.6)], [0, 1], clamp);
  const cols = [380, 760, 1140, 1520];
  const ys = [330, 500, 670];
  const route = [1, 0, 2, 1];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(1190.6)}>
        <div style={{ position: "absolute", left: 160, top: 150, display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name="shield" size={56} color={C.neon} />
          <Kicker delay={r(1181.6)}>safety</Kicker>
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {cols.slice(0, -1).map((x, c) =>
            ys.map((y1) =>
              ys.map((y2) => <line key={`${c}-${y1}-${y2}`} x1={x} y1={y1} x2={cols[c + 1]} y2={y2} stroke={C.teal} strokeWidth={2} opacity={0.4} />),
            ),
          )}
          {route.slice(0, -1).map((yi, c) => {
            const t = interpolate(sig, [c / 3, (c + 1) / 3], [0, 1], clamp);
            return (
              <line
                key={`s${c}`}
                x1={cols[c]}
                y1={ys[yi]}
                x2={cols[c] + (cols[c + 1] - cols[c]) * t}
                y2={ys[yi] + (ys[route[c + 1]] - ys[yi]) * t}
                stroke={K.wrong}
                strokeWidth={7}
                style={{ filter: `drop-shadow(0 0 10px ${K.wrong})` }}
              />
            );
          })}
        </svg>
        {cols.map((x, c) =>
          ys.map((y, i) => {
            const onRoute = route[c] === i;
            const lit = onRoute ? interpolate(sig, [c / 3 - 0.02, c / 3 + 0.05], [0, 1], clamp) : 0;
            return (
              <div
                key={`${c}-${i}`}
                style={{
                  position: "absolute",
                  left: x - 34,
                  top: y - 34,
                  width: 68,
                  height: 68,
                  borderRadius: 68,
                  background: "#161A1F",
                  border: `3px solid ${mixHex(C.teal, K.wrong, lit)}`,
                  boxShadow: lit > 0.5 ? glow(K.wrong, 0.8) : "none",
                }}
              />
            );
          }),
        )}
        <div style={{ position: "absolute", left: 1520 - 60, top: 780, display: "flex", alignItems: "center", gap: 12, opacity: interpolate(frame, [r(1187.4), r(1188.0)], [0, 1], clamp) }}>
          <Icon name="eye" size={40} color={C.white} />
          <span style={{ fontFamily: F.mono, fontSize: 26, color: C.white }}>read downstream</span>
        </div>
      </Phase>

      <Phase from={r(1190.6)} to={r(1195.2)}>
        <Quote delay={r(1190.8)} source="the essay's author" size={50}>
          My fear is that deception will be right there, in plain sight, and we won&apos;t know how to read it.
        </Quote>
      </Phase>

      <Phase from={r(1195.2)} to={r(1198.36) + 10}>
        <div style={{ position: "relative" }}>
          <PhotoGrid size={150} gap={18} delay={r(1195.3)} stagger={1} vAt={r(1196.4)} vStagger={1} />
          <div style={{ position: "absolute", left: "50%", top: "50%", translate: "-50% -50%" }}>
            <VMark at={r(1196.0)} over={14} size={560} sw={6} glow={2} />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The last image of the film: the knot from the start relaxes into parallel
 * threads — it was never tied, only pulled at.
 */
export const NotAKnot: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Tangle width={1400} height={520} threads={9} seed={11} from={1} to={0} at={r(1198.8)} over={60} strokeWidth={5} />
      <div style={{ position: "absolute", bottom: 120 }}>
        <VMark at={r(1201.0)} size={140} sw={8} glow={1.6} />
      </div>
    </AbsoluteFill>
  );
};
