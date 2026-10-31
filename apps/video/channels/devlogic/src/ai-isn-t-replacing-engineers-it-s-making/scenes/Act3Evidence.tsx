import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Dial } from "../../shared/Dial";
import { Icon } from "../../shared/Icons";
import { MeterBar } from "../../shared/MeterBar";
import { Reveal } from "../../shared/Reveal";
import { StatusBoard } from "../../shared/StatusBoard";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { Plane } from "../components/Plane";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Chip: React.FC<{ children: React.ReactNode; color: string; dashed?: boolean; size?: number }> = ({
  children,
  color,
  dashed = false,
  size = 26,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 12,
      padding: "10px 22px",
      borderRadius: 999,
      border: `2px ${dashed ? "dashed" : "solid"} ${color}`,
      background: `${C.bg}dd`,
      fontFamily: F.mono,
      fontSize: size,
      letterSpacing: 2,
      color,
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </div>
);

/** A falling line drawn inside a case file — expertise decaying, without a number yet. */
const DecayLine: React.FC<{ at: number; color: string }> = ({ at, color }) => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [at, at + 40], [0, 1], { ...clamp, easing: EASE });
  const d = "M0 30 C120 34 200 40 280 80 S420 150 560 170";
  return (
    <svg width={560} height={190} style={{ overflow: "visible" }}>
      <line x1={0} x2={560} y1={30} y2={30} stroke={C.gray} strokeOpacity={0.3} strokeDasharray="6 8" strokeWidth={2} />
      <path d={d} fill="none" stroke={color} strokeWidth={5} strokeDasharray={700} strokeDashoffset={700 * (1 - k)} strokeLinecap="round" />
    </svg>
  );
};

/** Two case files from other high-stakes fields: medicine and aviation. */
export const CaseFiles: SceneComponent = ({ start }) => {
  const r = rel(start);
  const files = [
    { n: "01", field: "Medicine", icon: <Icon name="eye" size={64} color={C.neon} />, at: r(146.6) },
    { n: "02", field: "Aviation", icon: <Plane size={64} color={C.neon} />, at: r(147.6) },
  ];

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 140, left: 160 }}>
        <Kicker delay={r(143.5)}>Hard data</Kicker>
      </div>
      <div style={{ display: "flex", gap: 70, marginTop: 60 }}>
        {files.map((f) => (
          <Reveal key={f.n} delay={f.at} y={40}>
            <div style={{ position: "relative" }}>
              {/* folder tab */}
              <div
                style={{
                  width: 260,
                  height: 50,
                  borderRadius: "16px 16px 0 0",
                  background: `${C.teal}55`,
                  display: "flex",
                  alignItems: "center",
                  paddingLeft: 24,
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 3,
                  color: C.white,
                }}
              >
                CASE {f.n}
              </div>
              <div
                style={{
                  width: 680,
                  height: 520,
                  padding: 50,
                  borderRadius: "0 24px 24px 24px",
                  background: `linear-gradient(165deg, ${C.panel}, ${C.bg})`,
                  border: `1.5px solid ${C.teal}88`,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
                  {f.icon}
                  <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>{f.field}</span>
                </div>
                <div>
                  <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray, marginBottom: 14 }}>
                    EXPERTISE WITH AUTOMATION
                  </div>
                  <DecayLine at={f.at + 24} color={C.danger} />
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const POLYPS = [
  { x: 0.32, y: 0.38, r: 26 },
  { x: 0.66, y: 0.56, r: 20 },
  { x: 0.44, y: 0.72, r: 16 },
];

/** Colonoscopy with an AI overlay, the overlay switched off, and the unassisted rate falling from 28 % to 22 %. */
export const Endoscopy: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const off = interpolate(frame, [r(156.7), r(157.2)], [0, 1], clamp);
  const missed = useEnter(r(158.6), 14);
  const view = 600;
  const barMax = 440;
  const bar = (value: number, at: number) =>
    interpolate(frame, [at, at + 24], [0, (value / 30) * barMax], { ...clamp, easing: EASE });
  const before = bar(28, r(157.4));
  const after = bar(22, r(159.0));
  const delta = useEnter(r(160.6), 14);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 130 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <Reveal delay={r(151.8)}>
          <div
            style={{
              position: "relative",
              width: view,
              height: view,
              borderRadius: view / 2,
              overflow: "hidden",
              border: `3px solid ${C.panel}`,
              background: `radial-gradient(circle at 50% 46%, ${C.bgDeep} 0%, #3a3236 26%, #5a4a4c 58%, #2a2224 100%)`,
            }}
          >
            {[0.18, 0.3, 0.42].map((k, i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: `${50 - k * 100}%`,
                  top: `${46 - k * 90}%`,
                  width: `${k * 200}%`,
                  height: `${k * 180}%`,
                  borderRadius: "50%",
                  border: `2px solid #8a7072`,
                  opacity: 0.35,
                }}
              />
            ))}
            {POLYPS.map((p, i) => {
              const boxIn = interpolate(frame, [r(152.4) + i * 8, r(152.4) + i * 8 + 10], [0, 1], clamp) * (1 - off);
              const size = p.r * 2 + 34;
              return (
                <React.Fragment key={i}>
                  <div
                    style={{
                      position: "absolute",
                      left: p.x * view - p.r,
                      top: p.y * view - p.r,
                      width: p.r * 2,
                      height: p.r * 2,
                      borderRadius: p.r,
                      background: "radial-gradient(circle at 40% 35%, #b49a9a, #7a6062)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      left: p.x * view - size / 2,
                      top: p.y * view - size / 2,
                      width: size,
                      height: size,
                      border: `3px solid ${C.neon}`,
                      boxShadow: glow(C.neon, 0.8),
                      opacity: boxIn,
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        top: -30,
                        left: -3,
                        padding: "2px 8px",
                        background: C.neon,
                        fontFamily: F.mono,
                        fontSize: 16,
                        color: C.bgDeep,
                      }}
                    >
                      AI
                    </span>
                  </div>
                </React.Fragment>
              );
            })}
            {/* The smallest one is the one the unassisted eye now misses. */}
            <div
              style={{
                position: "absolute",
                left: POLYPS[2].x * view - 40,
                top: POLYPS[2].y * view - 40,
                width: 80,
                height: 80,
                borderRadius: 40,
                border: `3px dashed ${C.danger}`,
                opacity: missed,
              }}
            />
          </div>
        </Reveal>
        <Chip color={off > 0.5 ? C.danger : C.neon}>
          <Icon name="cpu" size={26} color={off > 0.5 ? C.danger : C.neon} />
          AI ASSIST · {off > 0.5 ? "OFF" : "ON"}
        </Chip>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        <Reveal delay={r(156.8)}>
          <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray }}>UNASSISTED DETECTION RATE</div>
        </Reveal>
        <div style={{ position: "relative", height: barMax + 90, display: "flex", alignItems: "flex-end", gap: 70, paddingLeft: 10 }}>
          {/* where the doctors used to be */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: -60,
              bottom: 60 + (28 / 30) * barMax,
              height: 0,
              borderTop: `2px dashed ${C.gray}88`,
              opacity: delta,
            }}
          />
          {[
            { h: before, label: "before", value: "28%", color: C.neon, at: r(157.4) },
            { h: after, label: "after AI", value: "22%", color: C.danger, at: r(159.0) },
          ].map((b) => (
            <div key={b.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 200 }}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 72,
                  color: b.color,
                  textShadow: textGlow(b.color, 0.6),
                  opacity: interpolate(b.h, [10, 60], [0, 1], clamp),
                  marginBottom: 12,
                }}
              >
                {b.value}
              </div>
              <div
                style={{
                  width: 170,
                  height: b.h,
                  borderRadius: "14px 14px 0 0",
                  background: `linear-gradient(180deg, ${b.color}, ${b.color}55)`,
                  boxShadow: b.h > 0 ? glow(b.color, 0.6) : undefined,
                }}
              />
              <div style={{ height: 60, display: "flex", alignItems: "center", fontFamily: F.mono, fontSize: 24, letterSpacing: 2, color: C.gray }}>
                {b.label.toUpperCase()}
              </div>
            </div>
          ))}
          <div
            style={{
              alignSelf: "center",
              opacity: delta,
              transform: `translateY(${(1 - delta) * 12}px)`,
              fontFamily: F.bold,
              fontSize: 56,
              color: C.danger,
            }}
          >
            −6 pts
          </div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          <Reveal delay={r(163.3)}>
            <Chip color={C.neon}>
              <Icon name="check" size={24} color={C.neon} />
              THEORY
            </Chip>
          </Reveal>
          <Reveal delay={r(165.4)}>
            <Chip color={C.danger}>
              <Icon name="eye" size={24} color={C.danger} />
              VISUAL MUSCLE ↓
            </Chip>
          </Reveal>
        </div>
        <Reveal delay={r(157.0)}>
          <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 1, color: C.gray, opacity: 0.8 }}>
            Source: The Lancet Gastroenterology &amp; Hepatology, 2025
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Autopilot on, the pilot's two gauges sink, and the FAA stamps manual flying hours on top. */
export const Autopilot: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stamp = useEnter(r(179.0), 12);
  const hdg = Math.sin(frame / 60) * 2;
  const modes = ["AP1", "A/THR", "LOC", "G/S"];

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 120 }}>
      <Reveal delay={r(168.7)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <div style={{ display: "flex", gap: 12 }}>
            {modes.map((m, i) => (
              <Reveal key={m} delay={r(169.0) + i * 4} y={0}>
                <div
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: `2px solid ${C.neon}`,
                    color: C.neon,
                    boxShadow: glow(C.neon, 0.5),
                    fontFamily: F.mono,
                    fontSize: 24,
                  }}
                >
                  {m}
                </div>
              </Reveal>
            ))}
          </div>
          {/* attitude indicator: steady, because nobody is flying it by hand */}
          <div
            style={{
              position: "relative",
              width: 440,
              height: 440,
              borderRadius: 220,
              overflow: "hidden",
              border: `6px solid ${C.panel}`,
            }}
          >
            <div style={{ position: "absolute", inset: -60, transform: `rotate(${hdg}deg)` }}>
              <div style={{ height: "50%", background: `linear-gradient(180deg, ${C.teal}, ${C.teal}88)` }} />
              <div style={{ height: "50%", background: `linear-gradient(180deg, #3b3a36, ${C.bgDeep})`, borderTop: `3px solid ${C.white}` }} />
            </div>
            <svg width={440} height={440} style={{ position: "absolute", inset: 0 }}>
              {[-60, -30, 30, 60].map((y) => (
                <line key={y} x1={190} x2={250} y1={220 + y} y2={220 + y} stroke={C.white} strokeOpacity={0.6} strokeWidth={2} />
              ))}
              <path d="M110 220 H190 L205 236 M330 220 H250 L235 236" fill="none" stroke={C.qwen} strokeWidth={8} strokeLinecap="round" />
              <circle cx={220} cy={220} r={6} fill={C.qwen} />
            </svg>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>LONG-HAUL · HOUR 9</div>
        </div>
      </Reveal>

      <div style={{ position: "relative", display: "flex", gap: 50 }}>
        <div style={{ display: "flex", gap: 50, opacity: 1 - stamp * 0.6 }}>
          <Dial
            mode="gauge"
            value={0.85}
            steps={[{ at: r(173.4), value: 0.36 }]}
            turnOver={40}
            label="Situational awareness"
            marks={[{ value: 0.3, label: "low", color: C.danger }]}
            size={340}
            delay={r(171.1)}
          />
          <Dial
            mode="gauge"
            value={0.88}
            steps={[{ at: r(175.6), value: 0.28 }]}
            turnOver={40}
            label="Manual flying"
            marks={[{ value: 0.3, label: "low", color: C.danger }]}
            size={340}
            delay={r(171.4)}
          />
        </div>
        {stamp > 0 ? (
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              opacity: stamp,
              transform: `translate(-50%, calc(-50% + ${(1 - stamp) * -40}px)) rotate(-7deg)`,
              padding: "28px 56px",
              borderRadius: 18,
              border: `6px double ${C.neon}`,
              background: `${C.bgDeep}ee`,
              boxShadow: glow(C.neon, 1),
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: F.display, fontSize: 150, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon) }}>FAA</div>
            <div style={{ fontFamily: F.mono, fontSize: 30, letterSpacing: 4, color: C.white, marginTop: 12 }}>MANUAL FLYING HOURS</div>
            <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 6, color: C.gray, marginTop: 6 }}>MANDATED</div>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const SERVICES = ["checkout", "payments", "auth", "search", "inventory", "api-gateway", "queue", "notifications"];

/** Dashboards glowing green, velocity climbing — and under it, the instinct nobody charts, rusting. */
export const AllGreen: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 70 }}>
        <StatusBoard services={SERVICES} cols={4} tileWidth={370} tileHeight={150} delay={r(187.1)} />
        <div style={{ display: "flex", gap: 60 }}>
          <MeterBar
            label="Velocity"
            value={0.5}
            steps={[
              { at: r(195.4), value: 0.82 },
              { at: r(201.3), value: 0.97 },
            ]}
            status="feels great"
            statusAt={r(201.5)}
            delay={r(192.5)}
            width={740}
          />
          <MeterBar
            label="Debugging instinct"
            sub="on no dashboard"
            value={0.82}
            steps={[
              { at: r(197.6), value: 0.42 },
              { at: r(201.0), value: 0.2 },
            ]}
            over={40}
            ghost
            status="decaying"
            statusAt={r(198.4)}
            delay={r(193.4)}
            width={740}
            style={{ opacity: 0.85 }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A random Wednesday afternoon: a failure cascades across the board, the AI has no pattern for it, and the instinct is gone. */
export const Wednesday: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const red = interpolate(frame, [r(206.6), r(209.0)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 260px ${C.danger}`, opacity: red * (0.45 + 0.2 * Math.sin(frame / 5)) }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 50 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Reveal delay={r(204.4)}>
            <Chip color={C.white} size={34}>
              <Icon name="clock" size={34} color={C.white} />
              WED · 14:37
            </Chip>
          </Reveal>
          <Reveal delay={r(209.6)}>
            <Chip color={C.danger} dashed>
              <Icon name="cpu" size={26} color={C.danger} />
              AI · NO MATCHING PATTERN
            </Chip>
          </Reveal>
        </div>
        <StatusBoard
          services={SERVICES}
          cols={4}
          tileWidth={370}
          tileHeight={150}
          delay={r(204.3)}
          stagger={1}
          cascadeAt={r(206.6)}
          cascadeEvery={7}
          origin={5}
        />
        <MeterBar
          label="Debugging instinct"
          value={0.2}
          status="rusted"
          statusAt={r(211.0)}
          delay={r(210.6)}
          width={1540}
        />
      </div>
    </AbsoluteFill>
  );
};
