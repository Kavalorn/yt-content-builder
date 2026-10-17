import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Tangle } from "../../shared/Tangle";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Microscope } from "../components/Microscope";
import { Strike, VMark } from "../components/Marks";
import { Neuron, spikes } from "../components/Neuron";
import { K } from "../components/palette";
import { PhotoGrid } from "../components/PhotoGrid";
import { Tile } from "../components/Tile";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Label: React.FC<{ children: React.ReactNode; color: string; size?: number }> = ({
  children,
  color,
  size = 40,
}) => (
  <div
    style={{
      fontFamily: F.bold,
      fontSize: size,
      color,
      textShadow: textGlow(color, 0.6),
      letterSpacing: 1,
    }}
  >
    {children}
  </div>
);

/**
 * The hook. The grid arrives tile by tile, a decade ticks past in the corner,
 * and the "mess" it was proof of is drawn as a faint knot behind it. Then the
 * one neuron the grid belongs to fires — once on cats, once on cars.
 */
export const TheGrid: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const catAt = r(10.72);
  const carAt = r(13.22);
  const level = spikes(frame, [catAt + 4, catAt + 22, carAt + 4, carAt + 22], 1, 0.08);
  const pulse = (at: number) =>
    interpolate(frame, [at - 8, at + 4], [0, 1], { ...clamp, easing: EASE_IO });
  const pulses = [catAt, carAt].map(pulse);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", opacity: 0.22 }}>
        <Tangle width={1500} height={760} threads={9} drawAt={r(4.2)} drawOver={50} seed={3} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Kicker delay={r(7.58)}>InceptionV1 · neuron 4e:55</Kicker>
            <Reveal delay={r(1.2)}>
              <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 2 }}>
                <CountUp from={2017} to={2026} delay={r(1.4)} duration={r(5.6) - r(1.4)} group={false} />
              </div>
            </Reveal>
          </div>
          <PhotoGrid
            size={146}
            gap={18}
            delay={r(0.3)}
            stagger={2}
            lit={{ cat: catAt, car: carAt }}
            litStagger={1}
          />
        </div>

        <svg width={200} height={40} style={{ overflow: "visible", opacity: interpolate(frame, [r(7.6), r(8.4)], [0, 1], clamp) }}>
          <line x1={10} y1={20} x2={190} y2={20} stroke={`${C.teal}`} strokeWidth={3} strokeDasharray="6 8" />
          {pulses.map((p, i) =>
            p > 0 && p < 1 ? (
              <circle
                key={i}
                cx={10 + p * 180}
                cy={20}
                r={9}
                fill={i === 0 ? K.animal : K.vehicle}
                style={{ filter: `drop-shadow(0 0 10px ${i === 0 ? K.animal : K.vehicle})` }}
              />
            ) : null,
          )}
        </svg>

        <Neuron
          delay={r(7.58)}
          size={230}
          level={level}
          value={(level * 9.8).toFixed(1)}
          label="4e:55"
          accent={frame >= carAt ? K.vehicle : K.animal}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Two piles with nothing in common, then both wired into one small unit.
 */
export const Unrelated: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const wire = interpolate(frame, [r(18.6), r(20.2)], [0, 1], { ...clamp, easing: EASE });
  const level = interpolate(frame, [r(20.0), r(20.6)], [0, 1], clamp);

  const pile = (kind: "cat" | "car", x: number) => (
    <div style={{ position: "absolute", left: x, top: 150, width: 420 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 190px)", gap: 24 }}>
        {[0, 1, 2, 3].map((i) => (
          <Tile key={i} kind={kind} size={190} delay={i * 3 + (kind === "car" ? 8 : 0)} />
        ))}
      </div>
    </div>
  );

  return (
    <AbsoluteFill>
      {pile("cat", 330)}
      {pile("car", 1170)}
      <div
        style={{
          position: "absolute",
          left: 920,
          top: 300,
          width: 80,
          textAlign: "center",
          fontFamily: F.bold,
          fontSize: 120,
          color: C.gray,
          opacity: interpolate(frame, [r(17.6), r(18.2)], [0, 0.8], clamp),
        }}
      >
        ≠
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {[
          { x: 530, c: K.animal },
          { x: 1390, c: K.vehicle },
        ].map(({ x, c }) => (
          <path
            key={x}
            d={`M${x} 590 C ${x} 760, 960 700, 960 850`}
            pathLength={1}
            fill="none"
            stroke={c}
            strokeWidth={5}
            strokeDasharray="1 1"
            strokeDashoffset={1 - wire}
            style={{ filter: `drop-shadow(0 0 8px ${c})` }}
          />
        ))}
      </svg>

      <div style={{ position: "absolute", left: 960 - 55, top: 850 - 55 }}>
        <Neuron size={110} level={level} delay={r(18.4)} accent={C.neon} />
      </div>
    </AbsoluteFill>
  );
};

const PaperCard: React.FC<{
  year: string;
  title: string;
  delay: number;
  x: number;
  y: number;
}> = ({ year, title, delay, x, y }) => (
  <Reveal delay={delay} style={{ position: "absolute", left: x, top: y }}>
    <div
      style={{
        width: 400,
        padding: "22px 26px",
        borderRadius: 16,
        background: "rgba(42,50,58,0.9)",
        border: `1px solid ${C.teal}88`,
        boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
      }}
    >
      <div style={{ fontFamily: F.mono, fontSize: 20, color: C.neon, letterSpacing: 2 }}>
        DISTILL · {year}
      </div>
      <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, marginTop: 8 }}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14 }}>
        {[88, 70, 80].map((w) => (
          <div key={w} style={{ height: 6, width: `${w}%`, borderRadius: 4, background: "#3A444E" }} />
        ))}
      </div>
    </div>
  </Reveal>
);

/**
 * Fame, then consequence: the neuron pinned into three papers, then the
 * direct route into a network struck out and a long detour drawn instead.
 */
export const Famous: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const detour = interpolate(frame, [r(32.4), r(35.6)], [0, 1], { ...clamp, easing: EASE_IO });
  const direct = interpolate(frame, [r(29.4), r(30.2)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(29.0)}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {[
            [460, 300],
            [1460, 300],
            [960, 860],
          ].map(([x, y], i) => (
            <line
              key={i}
              x1={960}
              y1={520}
              x2={x}
              y2={y}
              stroke={C.teal}
              strokeWidth={2}
              strokeDasharray="6 8"
              opacity={interpolate(frame, [r(24.6) + i * 18, r(25.2) + i * 18], [0, 0.8], clamp)}
            />
          ))}
        </svg>
        <div style={{ position: "absolute", left: 960 - 130, top: 520 - 150 }}>
          <Neuron size={260} level={0.85} label="4e:55" accent={C.neon} />
        </div>
        <PaperCard year="2017" title="Feature Visualization" delay={r(24.6)} x={150} y={200} />
        <PaperCard year="2020" title="Zoom In" delay={r(24.6) + 18} x={1370} y={200} />
        <PaperCard year="2021" title="Multimodal Neurons" delay={r(24.6) + 36} x={760} y={800} />
      </Phase>

      <Phase from={r(29.0)} to={r(37.74) + 10}>
        <div style={{ position: "absolute", left: 260, top: 470, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <Icon name="user" size={120} color={C.white} strokeWidth={1.4} />
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>researcher</div>
        </div>
        <div style={{ position: "absolute", left: 1480, top: 470, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <Icon name="layers" size={120} color={C.neon} strokeWidth={1.4} />
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>network</div>
        </div>

        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <line
            x1={430}
            y1={530}
            x2={1450}
            y2={530}
            stroke={C.gray}
            strokeWidth={4}
            strokeDasharray="10 10"
            opacity={0.7 - direct * 0.4}
          />
          <path
            d="M430 560 C 520 900, 700 960, 760 820 S 620 520, 820 470 S 1000 980, 1120 860 S 980 300, 1200 250 S 1500 340, 1450 560"
            pathLength={1}
            fill="none"
            stroke={C.neon}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray="1 1"
            strokeDashoffset={1 - detour}
            style={{ filter: `drop-shadow(0 0 10px ${C.neon})` }}
          />
        </svg>
        <div style={{ position: "absolute", left: 860, top: 500, width: 200, height: 60 }}>
          <Strike at={r(30.4)} thickness={7} angle={-14} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 760,
            top: 440,
            width: 400,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 24,
            color: C.gray,
            opacity: interpolate(frame, [r(29.3), r(29.9)], [0, 1], clamp) * (1 - direct * 0.5),
          }}
        >
          read the parts
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The same grid, opened again. Ghost copies stacked behind the window are the
 * hundreds of earlier viewings; they fall away when "this time" arrives, and
 * the window is left alone with one question.
 */
export const OpenedAgain: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ghosts = interpolate(frame, [r(42.42), r(43.4), r(44.42), r(45.2)], [0, 1, 1, 0], clamp);
  const fresh = interpolate(frame, [r(44.6), r(45.4)], [0, 1], clamp);
  const typed = "one thing?";
  const chars = Math.floor(
    interpolate(frame, [r(47.2), r(48.6)], [0, typed.length], clamp),
  );
  const q = interpolate(frame, [r(49.4), r(50.2)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative" }}>
        {[5, 4, 3, 2, 1].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              translate: `${i * 26}px ${-i * 22}px`,
              borderRadius: 16,
              border: `1px solid ${C.gray}55`,
              background: "rgba(20,24,29,0.6)",
              opacity: ghosts * (1 - i * 0.12),
            }}
          />
        ))}
        <AppWindow
          title="4e:55 · top activations"
          delay={r(38.4)}
          width={1060}
          height={600}
          accent={fresh > 0 ? C.neon : C.teal}
          style={{ boxShadow: fresh > 0 ? glow(C.neon, fresh) : undefined }}
        >
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
            <PhotoGrid size={118} gap={16} delay={r(38.8)} stagger={1} />
            <div
              style={{
                position: "absolute",
                fontFamily: F.bold,
                fontSize: 300,
                color: C.white,
                opacity: q * 0.9,
                textShadow: textGlow(C.neon, 1.2),
                translate: `0px ${(1 - q) * 30}px`,
              }}
            >
              ?
            </div>
          </AbsoluteFill>
        </AppWindow>
        <div
          style={{
            position: "absolute",
            right: -40,
            top: -70,
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontFamily: F.mono,
            fontSize: 30,
            color: C.gray,
            opacity: ghosts,
          }}
        >
          <Icon name="eye" size={40} color={C.gray} />
          ×100s
        </div>
      </div>

      <div
        style={{
          marginTop: 40,
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "18px 30px",
          minWidth: 520,
          borderRadius: 14,
          background: "rgba(42,50,58,0.9)",
          border: `1px solid ${C.neon}66`,
          opacity: interpolate(frame, [r(46.76), r(47.2)], [0, 1], clamp),
        }}
      >
        <Icon name="target" size={34} color={C.neon} />
        <span style={{ fontFamily: F.mono, fontSize: 34, color: C.white }}>
          {typed.slice(0, chars)}
          <span style={{ opacity: frame % 30 < 15 ? 1 : 0, color: C.neon }}>▍</span>
        </span>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Five seconds, two strikes, one shape. The timer runs in real time against
 * the voice; the V lands on the whole grid, then on every tile, and both
 * colours drain into the neon.
 */
export const AV: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const timer = interpolate(frame, [r(51.88), r(56.64)], [0, 1], clamp);
  const secs = Math.min(5, Math.floor(timer * 5 + 0.0001));
  const verdict = interpolate(frame, [r(57.64), r(58.2)], [0, 1], { ...clamp, easing: EASE });

  const chip = (text: string, color: string, at: number) => (
    <div style={{ position: "relative", padding: "10px 28px", borderRadius: 999, border: `2px solid ${color}88`, background: `${color}18` }}>
      <Label color={color} size={42}>
        {text}
      </Label>
      <Strike at={at} thickness={6} angle={-6} />
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          position: "relative",
          width: 900,
          height: 74,
          marginBottom: 34,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {verdict < 1 ? (
          <div style={{ display: "flex", gap: 40, opacity: 1 - verdict }}>
            {chip("cats", K.animal, r(54.22))}
            {chip("cars", K.vehicle, r(55.04))}
          </div>
        ) : null}
        {verdict > 0 ? (
          <div
            style={{
              position: "absolute",
              opacity: verdict,
              padding: "10px 34px",
              borderRadius: 999,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}1c`,
              boxShadow: glow(C.neon, 0.8),
            }}
          >
            <Label color={C.neon} size={42}>
              V detector
            </Label>
          </div>
        ) : null}
      </div>

      <div style={{ position: "relative" }}>
        <PhotoGrid size={140} gap={18} stagger={0} vAt={r(56.9)} vStagger={1} neonAt={r(57.64)} />
        <div style={{ position: "absolute", left: "50%", top: "50%", translate: "-50% -50%" }}>
          <VMark at={r(56.64)} over={12} size={560} sw={6} glow={2} />
        </div>
      </div>

      <div style={{ marginTop: 40, width: 700, display: "flex", alignItems: "center", gap: 22 }}>
        <Icon name="clock" size={38} color={C.gray} />
        <div style={{ flex: 1, height: 10, borderRadius: 6, background: "#2A323A", overflow: "hidden" }}>
          <div style={{ width: `${timer * 100}%`, height: "100%", background: C.neon, boxShadow: glow(C.neon, 0.6) }} />
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 34, color: C.white, width: 70 }}>{secs} s</div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The essay, then the three things the V hid behind: whiskers, chrome and a
 * badly tuned microscope — cards laid over the V that part to show it.
 */
export const AlreadyClean: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const part = interpolate(frame, [r(73.6), r(74.8)], [0, 1], { ...clamp, easing: EASE_IO });

  const cover = (i: number, at: number, node: React.ReactNode, label: string) => {
    const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
    const dx = (i - 1) * 300 + (i - 1) * part * 220;
    return (
      <div
        style={{
          position: "absolute",
          left: 960 - 140 + dx,
          top: 330 + part * 330,
          width: 280,
          height: 330,
          borderRadius: 20,
          background: "rgba(30,36,42,0.96)",
          border: `1px solid ${C.gray}55`,
          boxShadow: "0 30px 70px rgba(0,0,0,0.6)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 22,
          opacity: e * (1 - part * 0.35),
          translate: `0px ${(1 - e) * 30}px`,
          scale: `${1 - part * 0.3}`,
        }}
      >
        {node}
        <div style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>{label}</div>
      </div>
    );
  };

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(66.68)}>
        <Reveal delay={8} y={30}>
          <div
            style={{
              width: 1100,
              padding: "56px 70px",
              borderRadius: 24,
              background: "linear-gradient(160deg, rgba(42,50,58,0.95), rgba(22,26,31,0.95))",
              border: `1px solid ${C.neon}55`,
              boxShadow: `${glow(C.neon, 0.5)}, 0 40px 100px rgba(0,0,0,0.6)`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Kicker delay={12}>Essay</Kicker>
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>goodfire.ai</div>
            </div>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 86,
                lineHeight: 1.05,
                color: C.white,
                marginTop: 28,
              }}
            >
              Neural Networks Are{" "}
              <span style={{ color: C.neon, textShadow: textGlow(C.neon) }}>Already Clean</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 40 }}>
              {[96, 88, 92, 60].map((w, i) => (
                <Reveal key={w} delay={30 + i * 6}>
                  <div style={{ height: 10, width: `${w}%`, borderRadius: 6, background: "#3A444E" }} />
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(66.68)} to={r(77.31) + 10}>
        <div style={{ position: "absolute", left: 960 - 230, top: 260 }}>
          <VMark at={r(67.6)} over={18} size={460} sw={7} glow={2.2} />
        </div>
        {cover(0, r(70.3), <Tile kind="cat" size={190} detail={C.white} />, "whiskers")}
        {cover(1, r(71.1), <Tile kind="car" size={190} detail={C.white} />, "chrome")}
        {cover(2, r(72.2), <Microscope size={180} color={C.gray} focus={0} />, "microscope")}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 150,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <Kicker delay={r(75.0)}>in plain sight</Kicker>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
