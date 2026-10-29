import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { TallyRows } from "../../shared/TallyRows";
import { C, F, glow, textGlow } from "../../shared/theme";
import { BrandMark, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The sample of one, introduced by what the job is supposed to be: on paper a
 * VP of Technology does architecture and planning — the "shipping features"
 * line is struck out of the description, which is what makes the calendar in
 * the next scene a surprise.
 */
export const SampleOfOne: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const strike = ramp(frame, r(84.6), 16);
  const duties = [
    { label: "architecture", at: r(83.2), keep: true },
    { label: "planning", at: r(83.9), keep: true },
    { label: "shipping features", at: r(84.6), keep: false },
  ];

  return (
    <AbsoluteFill>
      <Stage>
        <div
          style={{
            position: "absolute",
            left: 150,
            top: 250,
            width: 700,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 30,
            ...rise(frame, r(74.4)),
          }}
        >
          <div
            style={{
              width: 260,
              height: 260,
              borderRadius: 130,
              border: `3px solid ${C.neon}`,
              boxShadow: glow(C.neon, 1),
              background: C.bgDeep,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PersonGlyph size={170} color={C.neon} fill={0.25} />
          </div>
          <div style={{ fontFamily: F.display, fontSize: 120, color: C.white, lineHeight: 1, textShadow: textGlow(C.neon, 0.5) }}>
            n = 1
          </div>
          <div style={{ textAlign: "center", ...rise(frame, r(79.5)) }}>
            <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>Orestis Ioannou</div>
            <Tag size={22} color={C.neon} style={{ marginTop: 12 }}>
              VP of Technology · Bold.org
            </Tag>
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            left: 1000,
            top: 240,
            width: 760,
            height: 580,
            borderRadius: 22,
            background: `linear-gradient(180deg, ${C.panel}, ${C.bgDeep})`,
            border: `1.5px solid ${C.teal}`,
            padding: "46px 54px",
            ...rise(frame, r(81.6), 24),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="file" size={40} color={C.gray} />
            <Tag size={22}>job description</Tag>
          </div>
          <div style={{ height: 2, background: `${C.gray}33`, margin: "28px 0 40px" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 44 }}>
            {duties.map((d) => (
              <div key={d.label} style={{ display: "flex", alignItems: "center", gap: 28, ...rise(frame, d.at) }}>
                <Icon
                  name={d.keep ? "check" : "cross"}
                  size={48}
                  color={d.keep ? C.neon : C.danger}
                  strokeWidth={2.4}
                />
                <div style={{ position: "relative" }}>
                  <div
                    style={{
                      fontFamily: F.bold,
                      fontSize: 52,
                      color: d.keep || strike < 0.5 ? C.white : C.gray,
                      opacity: d.keep ? 1 : 1 - strike * 0.45,
                    }}
                  >
                    {d.label}
                  </div>
                  {d.keep ? null : (
                    <div
                      style={{
                        position: "absolute",
                        left: -6,
                        right: -6,
                        top: "52%",
                        height: 5,
                        borderRadius: 3,
                        background: C.danger,
                        scale: `${strike} 1`,
                        transformOrigin: "left center",
                      }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

// ── The contribution timeline ───────────────────────────────────
const MONTHS = 94; // Jan 2019 … Oct 2026
const X0 = 190;
const PW = 1580;
const BASE = 790;
const PH = 540;
const VMAX = 450;
const mx = (m: number) => X0 + (m / MONTHS) * PW;
const vy = (v: number) => BASE - (v / VMAX) * PH;

/** Monthly averages per role, as the source reports them. */
const PLATEAUS = [
  { from: 12, to: 43, value: 173, label: "173 / mo", at: 94.45 },
  { from: 43, to: 79, value: 114, label: "114 / mo", at: 101.77 },
  { from: 79, to: 84, value: 111, label: "111", at: 104.2 },
];
const ROLES = [
  { from: 12, to: 43, label: "Full Stack Engineer" },
  { from: 43, to: 79, label: "Principal Engineer" },
  { from: 79, to: MONTHS, label: "VP of Tech" },
];

/**
 * Seven years of one person's GitHub, drawn only from what the source
 * publishes: monthly averages per role as plateaus, the 2020 total, the
 * April 2020 record and the December 2025 low. No month is invented — 2026
 * gets its own chart in the next scene.
 */
export const ContribHistory: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const axisIn = ramp(frame, r(88.0), 16);
  const peak = ramp(frame, r(94.6), 14);
  const low = ramp(frame, r(107.5), 14);

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: X0, top: 130, display: "flex", alignItems: "center", gap: 22, ...rise(frame, r(87.8)) }}>
          <BrandMark name="github" size={64} />
          <div>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>GitHub contributions</div>
            <Tag size={18}>per month · Orestis Ioannou</Tag>
          </div>
        </div>

        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: axisIn }}>
          {[100, 200, 300, 400].map((v) => (
            <g key={v}>
              <line x1={X0} x2={X0 + PW} y1={vy(v)} y2={vy(v)} stroke={C.gray} strokeOpacity={0.14} strokeWidth={1.5} />
              <text x={X0 - 18} y={vy(v) + 7} textAnchor="end" fill={C.gray} fontFamily={F.mono} fontSize={20}>
                {v}
              </text>
            </g>
          ))}
          <line x1={X0} x2={X0 + PW} y1={BASE} y2={BASE} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} />

          {PLATEAUS.map((p) => {
            const g = ramp(frame, r(p.at), 26);
            const x1 = mx(p.from);
            const x2 = x1 + (mx(p.to) - x1) * g;
            return (
              <g key={p.from} opacity={g > 0 ? 1 : 0}>
                <rect x={x1} y={vy(p.value)} width={x2 - x1} height={BASE - vy(p.value)} fill={C.teal} fillOpacity={0.22} />
                <line
                  x1={x1}
                  x2={x2}
                  y1={vy(p.value)}
                  y2={vy(p.value)}
                  stroke={C.neon}
                  strokeWidth={5}
                  style={{ filter: `drop-shadow(0 0 8px ${C.neon}99)` }}
                />
                <text
                  x={(mx(p.from) + mx(p.to)) / 2}
                  y={vy(p.value) - 18}
                  textAnchor="middle"
                  fill={C.white}
                  fontFamily={F.bold}
                  fontSize={p.to - p.from > 10 ? 30 : 22}
                  opacity={ramp(frame, r(p.at) + 14, 10)}
                >
                  {p.label}
                </text>
              </g>
            );
          })}

          {/* April 2020, the record until 2026. */}
          <g opacity={peak}>
            <line x1={mx(15)} x2={mx(15)} y1={vy(319)} y2={BASE} stroke={C.white} strokeOpacity={0.4} strokeDasharray="6 6" />
            <circle cx={mx(15)} cy={vy(319)} r={10} fill={C.white} />
            <text x={mx(15) + 20} y={vy(319) + 8} fill={C.white} fontFamily={F.mono} fontSize={22}>
              Apr 2020 · 319
            </text>
          </g>

          {/* December 2025, the quietest month. */}
          <g opacity={low}>
            <circle cx={mx(83)} cy={vy(50)} r={11} fill={C.danger} style={{ filter: `drop-shadow(0 0 8px ${C.danger})` }} />
            <line x1={mx(83)} x2={mx(83)} y1={vy(50) - 16} y2={vy(50) - 120} stroke={C.danger} strokeWidth={2} />
            <text x={mx(83)} y={vy(50) - 132} textAnchor="middle" fill={C.danger} fontFamily={F.bold} fontSize={30}>
              Dec 2025 · 50
            </text>
          </g>

          {Array.from({ length: 8 }).map((_, k) => (
            <text key={k} x={mx(k * 12) + 8} y={BASE + 118} fill={C.gray} fontFamily={F.mono} fontSize={20}>
              {2019 + k}
            </text>
          ))}
        </svg>

        {/* 2020 total — bracket over the year. */}
        <div
          style={{
            position: "absolute",
            left: mx(12),
            width: mx(24) - mx(12),
            top: 220,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            opacity: peak,
            translate: `0px ${(1 - peak) * 14}px`,
          }}
        >
          <Pill color={C.neon} size={24}>
            2020 · 2,711
          </Pill>
          <div style={{ width: "100%", height: 10, borderTop: `2px solid ${C.neon}`, borderLeft: `2px solid ${C.neon}`, borderRight: `2px solid ${C.neon}` }} />
        </div>

        {ROLES.map((role, i) => {
          const e = ramp(frame, r(90.6) + i * 8, 14);
          return (
            <div
              key={role.label}
              style={{
                position: "absolute",
                left: mx(role.from) + 3,
                width: mx(role.to) - mx(role.from) - 6,
                top: BASE + 18,
                height: 58,
                borderRadius: 10,
                background: i === 2 ? `${C.neon}22` : `${C.teal}${i === 0 ? "33" : "22"}`,
                border: `1.5px solid ${i === 2 ? C.neon : C.teal}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: i === 2 ? 20 : 24,
                color: C.white,
                whiteSpace: "nowrap",
                overflow: "hidden",
                opacity: e,
                translate: `0px ${(1 - e) * 12}px`,
              }}
            >
              {role.label}
            </div>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

const YEARS = [
  { label: "2020", value: 2711, color: C.gray },
  { label: "2021", value: 1839, color: C.teal },
  { label: "2022", value: 1498, color: C.teal },
  { label: "2023", value: 1189, color: C.teal },
];

const MONTHS_2026: { m: string; v: number | null }[] = [
  { m: "Jan", v: 277 },
  { m: "Feb", v: 233 },
  { m: "Mar", v: 203 },
  { m: "Apr", v: 187 },
  { m: "May", v: null },
  { m: "Jun", v: 77 },
  { m: "Jul", v: null },
  { m: "Aug", v: 427 },
  { m: "Sep", v: 301 },
  { m: "Oct", v: null },
];

/**
 * 2026 in two pictures. First the yearly totals, where the 2026 bar — ten
 * months only — clears the line every year since 2021 sits under. Then the
 * months themselves against the April 2020 record, with August breaking it.
 * Months the source does not give are marked as such, never drawn as zero.
 */
export const TwentyTwentySix: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(122.31);
  const yBase = 840;
  const yH = 560;
  const yv = (v: number) => (v / 3000) * yH;
  const g26 = ramp(frame, r(115.4), 30);
  const line = ramp(frame, r(117.6), 20);

  const mBase = 830;
  const mH = 540;
  const mv = (v: number) => (v / 450) * mH;
  const rec = ramp(frame, split + 70, 18);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          <Tag size={22} style={{ position: "absolute", left: 300, top: 150, ...rise(frame, r(113.3)) }}>
            contributions per year
          </Tag>
          {[...YEARS, { label: "2026", value: 2102, color: C.neon }].map((y, i) => {
            const isNow = i === 4;
            const g = isNow ? g26 : ramp(frame, r(113.4) + i * 5, 20);
            const left = 300 + i * 270 + (isNow ? 90 : 0);
            return (
              <div key={y.label} style={{ position: "absolute", left, top: yBase - yH - 60, width: 190, height: yH + 60 + 120 }}>
                <div
                  style={{
                    position: "absolute",
                    bottom: 120,
                    left: 0,
                    width: 190,
                    height: yv(y.value),
                    borderRadius: "12px 12px 0 0",
                    background: isNow ? C.neon : y.color,
                    opacity: isNow ? 1 : i === 0 ? 0.45 : 0.75,
                    boxShadow: isNow ? glow(C.neon, 1) : "none",
                    scale: `1 ${g}`,
                    transformOrigin: "bottom center",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    bottom: 120 + yv(y.value) * g + 14,
                    width: 190,
                    textAlign: "center",
                    fontFamily: F.display,
                    fontSize: isNow ? 56 : 40,
                    color: isNow ? C.neon : C.white,
                    opacity: Math.min(1, g * 1.5),
                  }}
                >
                  {isNow ? <CountUp to={2102} delay={r(115.4)} duration={30} group /> : y.value.toLocaleString("en-US")}
                </div>
                <div style={{ position: "absolute", bottom: 66, width: 190, textAlign: "center", fontFamily: F.bold, fontSize: 32, color: isNow ? C.neon : C.gray, opacity: g > 0 ? 1 : 0 }}>
                  {y.label}
                </div>
                {isNow ? (
                  <Tag size={17} style={{ position: "absolute", bottom: 34, width: 190, textAlign: "center", opacity: g }}>
                    to Oct 27
                  </Tag>
                ) : null}
              </div>
            );
          })}
          <div style={{ position: "absolute", left: 270, width: 1440, top: yBase - 120 - 6, height: 2, background: `${C.gray}66` }} />
          <div
            style={{
              position: "absolute",
              left: 270,
              width: 1440,
              top: yBase - 120 - yv(2102),
              height: 0,
              borderTop: `3px dashed ${C.neon}`,
              scale: `${line} 1`,
              transformOrigin: "right center",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 300 + 270 + 10,
              top: yBase - 120 - yv(2102) - 44,
              fontFamily: F.mono,
              fontSize: 22,
              color: C.neon,
              opacity: line,
            }}
          >
            2021 – 2025: every full year below
          </div>
        </Stage>
      </Phase>

      <Phase from={split} to={r(127.85)}>
        <Stage>
          <Tag size={22} style={{ position: "absolute", left: 300, top: 150, ...rise(frame, split + 2) }}>
            2026 · per month
          </Tag>
          {MONTHS_2026.map((d, i) => {
            const left = 330 + i * 130;
            const g = ramp(frame, split + 4 + i * 4, 18);
            const isAug = d.m === "Aug";
            return (
              <div key={d.m} style={{ position: "absolute", left, top: 0, width: 92, height: 1080 }}>
                {d.v === null ? (
                  <Tag size={18} style={{ position: "absolute", top: mBase - 40, width: 92, textAlign: "center", opacity: g * 0.7 }}>
                    n/a
                  </Tag>
                ) : (
                  <>
                    <div
                      style={{
                        position: "absolute",
                        top: mBase - mv(d.v),
                        width: 92,
                        height: mv(d.v),
                        borderRadius: "10px 10px 0 0",
                        background: isAug ? C.neon : C.teal,
                        boxShadow: isAug ? glow(C.neon, 1.2) : "none",
                        scale: `1 ${g}`,
                        transformOrigin: "bottom center",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        top: mBase - mv(d.v) - (isAug ? 70 : 44),
                        width: 92,
                        textAlign: "center",
                        fontFamily: isAug ? F.display : F.bold,
                        fontSize: isAug ? 54 : 28,
                        color: isAug ? C.neon : C.white,
                        textShadow: isAug ? textGlow(C.neon, 0.8) : "none",
                        opacity: ramp(frame, split + 14 + i * 4, 10),
                      }}
                    >
                      {d.v}
                    </div>
                  </>
                )}
                <div style={{ position: "absolute", top: mBase + 16, width: 92, textAlign: "center", fontFamily: F.bold, fontSize: 28, color: isAug ? C.neon : C.gray }}>
                  {d.m}
                </div>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: 300, width: 1340, top: mBase, height: 2, background: `${C.gray}66` }} />
          <div
            style={{
              position: "absolute",
              left: 300,
              width: 1340,
              top: mBase - mv(319),
              borderTop: `3px dashed ${C.white}`,
              opacity: 0.85,
              scale: `${rec} 1`,
              transformOrigin: "left center",
            }}
          />
          <div style={{ position: "absolute", left: 1460, top: mBase - mv(319) - 86, opacity: rec, textAlign: "right", width: 360 }}>
            <div style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>old record · 319</div>
            <Tag size={18}>Apr 2020</Tag>
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Heavy days counted, not charted: one lit cell per day with 24 or more
 * contributions. Four lonely cells, then a nearly full row — and 2020, the
 * year of full-time feature work, underneath as the yardstick.
 */
export const HeavyDays: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <TallyRows
        title="days with 24+ contributions"
        total={17}
        cell={52}
        gap={10}
        labelWidth={230}
        valueWidth={120}
        rowGap={26}
        accent={C.teal}
        rows={[
          { label: "2022", value: 1, at: r(128.2) },
          { label: "2023", value: 1, at: r(128.2) + 6 },
          { label: "2024", value: 1, at: r(128.2) + 12 },
          { label: "2025", value: 1, at: r(128.2) + 18 },
          { label: "2026", sub: "to Oct 27", value: 16, accent: C.neon, at: r(134.19) },
          { label: "2020", sub: "full-time features", value: 17, accent: C.gray, at: r(135.6) },
        ]}
      />
    </AbsoluteFill>
  );
};

const LANES = [
  { label: "implement", pings: [148.2, 151.6, 154.7] },
  { label: "investigate", pings: [149.4, 153.1] },
  { label: "review", pings: [150.5, 152.4, 155.5] },
];

/**
 * The load changed shape, not difficulty. A week used to be three wide
 * blocks. Now three agent lanes run at once and each one, at its own moment,
 * sends a ping down its wire to the same person — never constantly, always
 * eventually.
 */
export const MoreOfIt: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(146.09);
  const hx = 360;
  const hy = 560;
  const laneY = [340, 560, 780];
  const laneX = 760;

  const arrivals = LANES.flatMap((l) => l.pings.map((p) => r(p) + 14));
  const hits = arrivals.filter((a) => frame >= a).length;
  const flash = arrivals.reduce((m, a) => Math.max(m, interpolate(frame, [a, a + 4, a + 18], [0, 1, 0], clamp)), 0);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          {[
            { label: "harder", share: 0.18, color: C.gray, at: r(137.6) },
            { label: "more", share: 0.92, color: C.neon, at: r(139.3) },
          ].map((b, i) => {
            const g = ramp(frame, b.at, 24);
            return (
              <div key={b.label} style={{ position: "absolute", left: 180, top: 200 + i * 100, width: 1560, display: "flex", alignItems: "center", gap: 30, opacity: ramp(frame, b.at - 4, 8) }}>
                <div style={{ width: 200, fontFamily: F.bold, fontSize: 40, color: b.color === C.gray ? C.gray : C.white }}>{b.label}</div>
                <div style={{ flex: 1, height: 44, borderRadius: 10, background: C.panel }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${b.share * 100}%`,
                      borderRadius: 10,
                      background: b.color,
                      boxShadow: b.color === C.neon ? glow(C.neon, 0.8) : "none",
                      scale: `${g} 1`,
                      transformOrigin: "left center",
                    }}
                  />
                </div>
              </div>
            );
          })}

          <Tag size={22} style={{ position: "absolute", left: 180, top: 470, ...rise(frame, r(142.1)) }}>
            a week, before
          </Tag>
          {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d, i) => (
            <div key={d} style={{ position: "absolute", left: 180 + i * 316, top: 520, width: 300, height: 300, borderRadius: 14, border: `1.5px solid ${C.gray}33`, ...rise(frame, r(142.1) + i * 3) }}>
              <Tag size={18} style={{ position: "absolute", left: 18, top: 16 }}>
                {d}
              </Tag>
            </div>
          ))}
          {[
            { from: 0, to: 2, label: "task A" },
            { from: 2, to: 4, label: "task B" },
            { from: 4, to: 5, label: "task C" },
          ].map((t, i) => {
            const e = ramp(frame, r(143.0) + i * 9, 16);
            return (
              <div
                key={t.label}
                style={{
                  position: "absolute",
                  left: 180 + t.from * 316 + 14,
                  width: (t.to - t.from) * 316 - 16 - 12,
                  top: 600,
                  height: 190,
                  borderRadius: 14,
                  background: `${C.teal}55`,
                  border: `2px solid ${C.teal}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: 40,
                  color: C.white,
                  opacity: e,
                  scale: `${e} 1`,
                  transformOrigin: "left center",
                }}
              >
                {t.label}
              </div>
            );
          })}
        </Stage>
      </Phase>

      <Phase from={split} to={r(156.37)}>
        <Stage>
          <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
            {LANES.map((l, i) => (
              <line
                key={l.label}
                x1={hx + 130}
                y1={hy}
                x2={laneX}
                y2={laneY[i]}
                stroke={C.gray}
                strokeOpacity={0.35 * ramp(frame, split + 6 + i * 6, 12)}
                strokeWidth={2}
                strokeDasharray="6 8"
              />
            ))}
            {LANES.flatMap((l, i) =>
              l.pings.map((p) => {
                const t = interpolate(frame, [r(p), r(p) + 14], [0, 1], clamp);
                if (t <= 0 || t >= 1) return null;
                return (
                  <circle
                    key={`${i}-${p}`}
                    cx={laneX + (hx + 130 - laneX) * t}
                    cy={laneY[i] + (hy - laneY[i]) * t}
                    r={12}
                    fill={C.danger}
                    style={{ filter: `drop-shadow(0 0 10px ${C.danger})` }}
                  />
                );
              }),
            )}
          </svg>

          <div
            style={{
              position: "absolute",
              left: hx - 130,
              top: hy - 130,
              width: 260,
              height: 260,
              borderRadius: 130,
              background: C.bgDeep,
              border: `3px solid ${flash > 0.05 ? C.danger : C.white}`,
              boxShadow: glow(flash > 0.05 ? C.danger : C.neon, 0.5 + flash * 1.5),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              ...rise(frame, split + 2),
            }}
          >
            <PersonGlyph size={150} color={C.white} fill={0.2} />
          </div>
          <div style={{ position: "absolute", left: hx - 160, width: 320, top: hy + 160, textAlign: "center", opacity: ramp(frame, split + 8, 12) }}>
            <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>you</div>
            <div style={{ fontFamily: F.mono, fontSize: 24, color: hits > 0 ? C.danger : C.gray, marginTop: 8 }}>
              {hits} × needed
            </div>
          </div>

          {LANES.map((l, i) => {
            const e = ramp(frame, split + 6 + i * 6, 14);
            const pinged = l.pings.some((p) => frame >= r(p) && frame < r(p) + 30);
            return (
              <div key={l.label} style={{ position: "absolute", left: laneX, top: laneY[i] - 56, width: 1000, height: 112, opacity: e, translate: `${(1 - e) * 30}px 0px` }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: 16,
                    background: C.bgDeep,
                    border: `1.5px solid ${pinged ? C.danger : C.teal}`,
                    overflow: "hidden",
                    display: "flex",
                    alignItems: "center",
                    gap: 24,
                    padding: "0 28px",
                  }}
                >
                  <Icon name="cpu" size={46} color={C.neon} />
                  <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, width: 230 }}>{l.label}</div>
                  <div style={{ flex: 1, height: 22, borderRadius: 11, background: C.panel, overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: "100%",
                        background: `repeating-linear-gradient(110deg, ${C.teal} 0 18px, ${C.neon} 18px 36px)`,
                        backgroundPositionX: `${frame * 3 + i * 40}px`,
                        opacity: 0.8,
                      }}
                    />
                  </div>
                  <div style={{ width: 150, display: "flex", justifyContent: "flex-end" }}>
                    {pinged ? (
                      <Pill color={C.danger} size={18}>
                        needs you
                      </Pill>
                    ) : (
                      <Tag size={18}>agent</Tag>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

const CANDIDATES = [
  { label: "bug you'd leave alone", x: 300, y: 600 },
  { label: "idea you'd drop", x: 1060, y: 650 },
  { label: "small cleanup", x: 640, y: 500 },
  { label: "nice-to-have", x: 1380, y: 540 },
  { label: "side experiment", x: 860, y: 720 },
];

/**
 * Cheap code lowers the bar for starting. The line is the cost of writing the
 * thing; whatever sits above it is worth starting. When the line drops, work
 * that used to stay below — the bug, the idea — lights up and starts. Then
 * Orestis's own words.
 */
export const CheapCode: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const quoteAt = r(163.23);
  const lineY = interpolate(frame, [r(157.6), r(159.4)], [360, 810], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });

  return (
    <AbsoluteFill>
      <Phase from={0} to={quoteAt}>
        <Stage>
          <div style={{ position: "absolute", left: 160, right: 160, top: 220, height: lineY - 220, background: `linear-gradient(180deg, ${C.neon}00, ${C.neon}12)`, opacity: ramp(frame, r(156.5), 12) }} />
          <Tag color={C.neon} size={22} style={{ position: "absolute", left: 180, top: 240, opacity: ramp(frame, r(156.5), 12) }}>
            worth starting
          </Tag>
          <div style={{ position: "absolute", left: 160, right: 160, top: lineY, height: 4, background: C.white, boxShadow: glow(C.white, 0.6), opacity: ramp(frame, r(156.5), 12) }} />
          <div style={{ position: "absolute", left: 180, top: lineY + 18, display: "flex", alignItems: "center", gap: 14, opacity: ramp(frame, r(156.5), 12) }}>
            <Icon name="code" size={30} color={C.gray} />
            <Tag size={22} color={C.white}>
              cost of writing the code
            </Tag>
          </div>
          {CANDIDATES.map((c, i) => {
            const lit = lineY > c.y + 50;
            return (
              <div
                key={c.label}
                style={{
                  position: "absolute",
                  left: c.x,
                  top: c.y,
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  padding: "18px 28px",
                  borderRadius: 14,
                  background: lit ? `${C.neon}18` : C.bgDeep,
                  border: `2px ${lit ? "solid" : "dashed"} ${lit ? C.neon : `${C.gray}66`}`,
                  boxShadow: lit ? glow(C.neon, 0.7) : "none",
                  ...rise(frame, r(156.6) + i * 4),
                }}
              >
                <div style={{ fontFamily: F.bold, fontSize: 32, color: lit ? C.white : C.gray }}>{c.label}</div>
                {lit ? <Pill color={C.neon} solid size={18}>start</Pill> : null}
              </div>
            );
          })}
        </Stage>
      </Phase>
      <Phase from={quoteAt} to={r(169.34)}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <QuoteBlock source="Orestis Ioannou · VP of Technology, Bold.org" delay={quoteAt + 2} size={76}>
            Being able to do more keeps turning into doing more.
          </QuoteBlock>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};
