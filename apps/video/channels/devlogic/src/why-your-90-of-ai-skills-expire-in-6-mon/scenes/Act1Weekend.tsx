import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Cursor } from "../../shared/PointerPath";
import { Reveal } from "../../shared/Reveal";
import { RunInPlace } from "../../shared/RunInPlace";
import { Phase } from "../../shared/Scene";
import { TileField } from "../../shared/TileField";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { BuildGraph } from "../components/BuildGraph";
import { WeekRibbon } from "../components/WeekRibbon";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DAYS = ["Sat", "Sun", "Mon", "Tue"];
const HOURS = 31;

/** Fractional day index → "Sun 21:00". Daytime only: 08:00 … 23:00. */
const stampOf = (pos: number) => {
  const d = Math.min(DAYS.length - 1, Math.floor(pos));
  const h = 8 + Math.floor((pos - Math.floor(pos)) * 16);
  return `${DAYS[d]} ${String(h).padStart(2, "0")}:00`;
};

// Shared placement so the cut from the weekend to Tuesday lands on the same
// graph in the same spot.
const RIBBON = { left: 150, top: 160 };
const GRAPH = { left: 210, top: 460 };

/**
 * The weekend build. Everything the narration lists — docs, workflow, bugs,
 * "runs like clockwork" — happens to one graph on screen, with the week strip
 * and the hours counter running above it, so Tuesday has something to destroy.
 */
export const WeekendBuild: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pos = interpolate(frame, [r(2.18), r(15.0)], [0.02, 1.97], { ...clamp, easing: EASE_IO });
  const hours = Math.round(interpolate(frame, [r(2.18), r(15.0)], [0, HOURS], clamp));
  const crest = interpolate(frame, [r(15.66), r(17.2)], [0, 1], { ...clamp, easing: EASE });

  const wave = Array.from({ length: 61 }, (_, i) => {
    const x = (i / 60) * 1920;
    const y = 960 - crest * (70 * Math.sin(i / 60 * Math.PI) + 12 * Math.sin(i / 4 + frame / 7));
    return `${i === 0 ? "M" : "L"} ${x} ${y}`;
  }).join(" ");

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", ...RIBBON }}>
        <WeekRibbon days={DAYS} pos={pos} stamp={stampOf(pos)} delay={r(0.36)} bracket={{ from: 0, to: 1, label: "The weekend" }} />
      </div>

      <Reveal delay={r(0.6)} style={{ position: "absolute", right: 150, top: 92, textAlign: "right" }}>
        <div style={{ fontFamily: F.bold, fontSize: 96, lineHeight: 1, color: C.white, textShadow: textGlow(C.white, 0.3) }}>
          {hours}
          <span style={{ fontSize: 46, color: C.gray }}> h</span>
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>invested</div>
      </Reveal>

      <Reveal delay={r(2.4)} style={{ position: "absolute", left: 0, right: 0, top: 345, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "14px 30px",
            borderRadius: 40,
            border: `2px solid ${C.neon}`,
            background: `${C.neon}12`,
            boxShadow: glow(C.neon, 0.7),
          }}
        >
          <Icon name="sparkle" size={36} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>New AI tool</span>
          <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon }}>v1.0</span>
        </div>
      </Reveal>

      <div style={{ position: "absolute", ...GRAPH, translate: `0px ${-crest * 26}px` }}>
        <BuildGraph
          revealAt={r(7.9)}
          revealEvery={13}
          bugs={[
            { node: 2, at: r(10.6), fixAt: r(12.6) },
            { node: 3, at: r(11.1), fixAt: r(13.1) },
            { node: 4, at: r(11.6), fixAt: r(13.6) },
          ]}
          runAt={r(14.2)}
        />
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: crest }}>
        <path d={wave} fill="none" stroke={C.neon} strokeWidth={4} style={{ filter: `drop-shadow(0 0 12px ${C.neon})` }} />
        <path d={`${wave} L 1920 1080 L 0 1080 Z`} fill={`${C.neon}10`} />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Tuesday: one update does the whole weekend in a click. The graph stays on
 * screen, greyed, while the toast does its job — then the arithmetic.
 */
export const Tuesday: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pos = interpolate(frame, [r(19.2), r(20.3)], [1.97, 3.12], { ...clamp, easing: EASE_IO });
  const toast = interpolate(frame, [r(20.74), r(21.3)], [0, 1], { ...clamp, easing: EASE });
  const press = r(23.4);
  const done = frame >= press + 4;
  const cx = interpolate(frame, [r(22.3), press - 2], [1640, 1560], { ...clamp, easing: EASE_IO });
  const cy = interpolate(frame, [r(22.3), press - 2], [1000, 510], { ...clamp, easing: EASE_IO });
  const cursorIn = interpolate(frame, [r(22.1), r(22.4)], [0, 1], clamp);
  const pressed = frame >= press && frame < press + 5;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(26.54)} style={{ display: "block" }}>
        <div style={{ position: "absolute", ...RIBBON }}>
          <WeekRibbon days={DAYS} pos={pos} stamp={stampOf(pos)} />
        </div>
        <div style={{ position: "absolute", ...GRAPH, translate: "0px -26px" }}>
          <BuildGraph revealAt={-200} revealEvery={1} runAt={-60} deadAt={press + 8} />
        </div>
        <div
          style={{
            position: "absolute",
            right: 120,
            top: 320,
            width: 560,
            opacity: toast,
            translate: `${(1 - toast) * 120}px 0px`,
            padding: 34,
            borderRadius: 24,
            background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
            border: `2px solid ${C.neon}`,
            boxShadow: `${glow(C.neon, 1)}, 0 30px 60px rgba(0,0,0,0.6)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.mono, fontSize: 22, color: C.neon, letterSpacing: 3, textTransform: "uppercase" }}>
            <Icon name="bell" size={28} color={C.neon} /> Model update
          </div>
          <div style={{ marginTop: 16, fontFamily: F.bold, fontSize: 42, color: C.white, lineHeight: 1.1 }}>Workflows, built in</div>
          <div
            style={{
              marginTop: 26,
              height: 76,
              borderRadius: 16,
              background: done ? `${C.neon}22` : pressed ? mixHex(C.neon, C.white, 0.4) : C.neon,
              border: `2px solid ${C.neon}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
              fontFamily: F.bold,
              fontSize: 32,
              color: done ? C.neon : C.bgDeep,
            }}
          >
            <Icon name={done ? "check" : "sparkle"} size={32} color={done ? C.neon : C.bgDeep} strokeWidth={2.2} />
            {done ? "Done · 1 click" : "Run"}
          </div>
        </div>
        <div style={{ position: "absolute", left: cx, top: cy, opacity: cursorIn }}>
          <Cursor size={50} />
        </div>
        <Reveal delay={press + 14} style={{ position: "absolute", left: 210, top: 360 }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 4,
              color: C.danger,
              border: `2px solid ${C.danger}`,
              borderRadius: 10,
              padding: "8px 18px",
              textTransform: "uppercase",
              background: `${C.danger}14`,
            }}
          >
            Obsolete
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(26.54)} to={r(30.84) + 10}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 60 }}>
          <Reveal delay={r(26.6)} style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 230, lineHeight: 1, color: C.white }}>
              {HOURS}
              <span style={{ fontSize: 110, color: C.gray }}>h</span>
            </div>
            <Mono size={26} style={{ marginTop: 14, letterSpacing: 4 }}>
              YOUR WEEKEND
            </Mono>
          </Reveal>
          <Reveal delay={r(27.3)}>
            <div style={{ fontFamily: F.bold, fontSize: 200, lineHeight: 1.1, color: C.gray }}>×</div>
          </Reveal>
          <Reveal delay={r(27.7)}>
            <div style={{ fontFamily: F.bold, fontSize: 230, lineHeight: 1, color: C.danger, textShadow: textGlow(C.danger, 1) }}>0</div>
          </Reveal>
          <Reveal delay={r(28.4)}>
            <div style={{ fontFamily: F.bold, fontSize: 200, lineHeight: 1.1, color: C.gray }}>=</div>
          </Reveal>
          <Reveal delay={r(28.8)}>
            <div style={{ fontFamily: F.bold, fontSize: 230, lineHeight: 1, color: C.danger, textShadow: textGlow(C.danger, 1) }}>0</div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const CW = 1500;
const CH = 640;
const X = (x: number) => 90 + (x / 10) * (CW - 180);
const Y = (l: number) => CH - 70 - (l / 12) * (CH - 130);

/**
 * Moore's Law as the staircase it is — double, wait two years, double — and
 * the AI curve leaving it on the same axes. Log scale on y, so the staircase
 * is the honest "steady" shape and the AI line has to go vertical to beat it.
 */
export const MooresLaw: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stairs = interpolate(frame, [r(31.2), r(34.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const ai = interpolate(frame, [r(34.7), r(37.0)], [0, 1], { ...clamp, easing: EASE_IO });

  let step = `M ${X(0)} ${Y(0)}`;
  for (let k = 0; k < 5; k++) step += ` L ${X(2 * k + 2)} ${Y(k)} L ${X(2 * k + 2)} ${Y(k + 1)}`;
  const aiLog = (x: number) => 0.3 * x + Math.pow(1.9, x - 3) - 0.13;
  const aiPath = Array.from({ length: 80 }, (_, i) => {
    const x = (i / 79) * 7.4;
    return `${i === 0 ? "M" : "L"} ${X(x)} ${Y(aiLog(x))}`;
  }).join(" ");

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", left: 150, top: 120 }}>
        <Kicker delay={r(31.0)}>Moore&apos;s Law vs. AI</Kicker>
      </div>
      <div style={{ position: "relative", width: CW, height: CH, marginTop: 80 }}>
        <svg width={CW} height={CH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <clipPath id="ml-clip">
              <rect x={0} y={-40} width={CW} height={CH + 40} />
            </clipPath>
          </defs>
          <line x1={X(0)} y1={Y(0)} x2={X(10)} y2={Y(0)} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} />
          <line x1={X(0)} y1={Y(0)} x2={X(0)} y2={Y(12)} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} />
          {[0, 2, 4, 6, 8, 10].map((x) => (
            <text key={x} x={X(x)} y={Y(0) + 42} fill={C.gray} fontFamily={F.mono} fontSize={22} textAnchor="middle">
              {x === 10 ? "10 yrs" : x}
            </text>
          ))}
          <path d={step} fill="none" stroke={C.teal} strokeWidth={6} strokeLinejoin="round" pathLength={1} strokeDasharray={`${stairs} 1`} />
          <g clipPath="url(#ml-clip)">
            <path
              d={aiPath}
              fill="none"
              stroke={C.neon}
              strokeWidth={7}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${ai} 1`}
              style={{ filter: `drop-shadow(0 0 14px ${C.neon})` }}
            />
          </g>
        </svg>
        <Reveal delay={r(32.2)} style={{ position: "absolute", left: X(6.3), top: Y(3.4) - 20 }}>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.teal, padding: "8px 16px", border: `1px solid ${C.teal}`, borderRadius: 10, background: C.bgDeep }}>
            2× every 2 years
          </div>
        </Reveal>
        <Reveal delay={r(37.6)} style={{ position: "absolute", left: X(8.2), top: Y(5.2) - 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.regular, fontSize: 26, color: C.gray }}>
            <Icon name="cpu" size={34} color={C.teal} /> faster hardware
          </div>
        </Reveal>
        <Reveal delay={r(36.6)} style={{ position: "absolute", left: X(7.0) + 40, top: -40 }}>
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon, textShadow: textGlow(C.neon, 1) }}>AI capability</div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The Red Queen: full effort, zero ground. The Van Valen / Carroll credit is
 * the one line here the voice does not say.
 */
export const RedQueen: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 30 }}>
      <div style={{ alignSelf: "flex-start", marginLeft: 150, display: "flex", flexDirection: "column", gap: 14 }}>
        <Kicker delay={r(40.9)}>The Red Queen effect</Kicker>
        <Mono delay={r(41.6)} size={22}>
          Van Valen, 1973 · after &quot;Through the Looking-Glass&quot;
        </Mono>
      </div>
      <RunInPlace delay={r(41.2)} goal="The frontier" distanceLabel="Ground gained" width={1620} height={620} />
    </AbsoluteFill>
  );
};

const DW = 1500;
const DH = 600;

/**
 * Two curves from one point: what the models can do, and what your
 * knowledge of one specific tool is worth. The zero line is drawn and named,
 * because "to zero" is the claim.
 */
export const Diverge: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const up = interpolate(frame, [r(49.9), r(52.8)], [0, 1], { ...clamp, easing: EASE_IO });
  const down = interpolate(frame, [r(53.4), r(56.8)], [0, 1], { ...clamp, easing: EASE_IO });
  const px = (x: number) => 60 + x * (DW - 380);
  const py = (v: number) => DH - 60 - v * (DH - 120);
  const path = (f: (x: number) => number) =>
    Array.from({ length: 80 }, (_, i) => {
      const x = i / 79;
      return `${i === 0 ? "M" : "L"} ${px(x)} ${py(f(x))}`;
    }).join(" ");
  const capability = (x: number) => Math.min(1.25, 0.42 + 0.08 * x + 1.4 * Math.pow(x, 6));
  const value = (x: number) => 0.42 * (1 - Math.pow(x, 2.4));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: DW, height: DH }}>
        <svg width={DW} height={DH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <line x1={px(0)} y1={py(0)} x2={px(1) + 40} y2={py(0)} stroke={C.gray} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="8 8" />
          <text x={px(0) - 20} y={py(0) + 8} fill={C.gray} fontFamily={F.mono} fontSize={24} textAnchor="end">
            0
          </text>
          <text x={px(0)} y={py(0) + 46} fill={C.gray} fontFamily={F.mono} fontSize={22}>
            time →
          </text>
          <path d={path(capability)} fill="none" stroke={C.neon} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={`${up} 1`} style={{ filter: `drop-shadow(0 0 14px ${C.neon})` }} />
          <path d={path(value)} fill="none" stroke={C.danger} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={`${down} 1`} style={{ filter: `drop-shadow(0 0 12px ${C.danger})` }} />
          <circle cx={px(1)} cy={py(0)} r={14 * down} fill={C.danger} style={{ filter: `drop-shadow(0 0 14px ${C.danger})` }} />
        </svg>
        <Reveal delay={r(52.2)} style={{ position: "absolute", left: px(1) + 30, top: py(1.15) }}>
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon, textShadow: textGlow(C.neon, 1) }}>Model capability</div>
        </Reveal>
        <Reveal delay={r(56.2)} style={{ position: "absolute", left: px(1) + 40, top: py(0) - 80 }}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.danger, lineHeight: 1.1 }}>
            Your tool
            <br />
            know-how
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * "Hundreds of hours" as tiles, one per hour, and the ninety percent that
 * rot inside a single year. The surviving tenth stays lit — it is the title's
 * other half, and the rest of the film is about it.
 */
export const NinetyPercent: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pct = Math.round(interpolate(frame, [r(62.4), r(64.6)], [0, 90], { ...clamp, easing: EASE }));
  const year = interpolate(frame, [r(62.4), r(65.2)], [0, 12], clamp);
  const months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 90, padding: "0 140px" }}>
      <div style={{ width: 520, display: "flex", flexDirection: "column", gap: 20 }}>
        <Reveal delay={r(60.1)}>
          <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>1 tile = 1 hour</div>
          <div style={{ fontFamily: F.bold, fontSize: 64, color: C.white, lineHeight: 1.05, marginTop: 10 }}>200 hours in</div>
        </Reveal>
        <Reveal delay={r(62.3)}>
          <div style={{ fontFamily: F.bold, fontSize: 210, lineHeight: 1, color: C.danger, textShadow: textGlow(C.danger, 1) }}>{pct}%</div>
          <div style={{ fontFamily: F.regular, fontSize: 32, color: C.gray }}>obsolete within a year</div>
        </Reveal>
        <Reveal delay={r(65.3)}>
          <div style={{ display: "inline-block", fontFamily: F.bold, fontSize: 40, color: C.neon, textShadow: textGlow(C.neon, 1), padding: "6px 0" }}>
            10% lasts
          </div>
        </Reveal>
      </div>

      <div style={{ width: 1000 }}>
        <Reveal delay={r(58.2)} duration={20}>
          <TileField cols={20} rows={10} ratio={0.9} from={r(62.4)} to={r(64.8)} gap={6} failColor={mixHex(C.danger, C.bg, 0.5)} passColor={C.neon} seed={11} />
        </Reveal>
        <Reveal delay={r(62.2)} style={{ marginTop: 30, display: "flex", gap: 6 }}>
          {months.map((m, i) => (
            <div key={i} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ height: 14, borderRadius: 7, background: year > i ? C.danger : C.panel, opacity: year > i ? 0.85 : 1 }} />
              <div style={{ marginTop: 8, fontFamily: F.mono, fontSize: 18, color: C.gray }}>{m}</div>
            </div>
          ))}
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
