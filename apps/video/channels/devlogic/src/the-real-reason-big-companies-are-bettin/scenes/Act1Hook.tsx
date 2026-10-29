import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CodeFlood } from "../../shared/CodeFlood";
import { Dial } from "../../shared/Dial";
import { Icon } from "../../shared/Icons";
import { LaptopFrame } from "../../shared/LaptopFrame";
import { Panel } from "../../shared/Panel";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { Phase } from "../../shared/Scene";
import { ShareStrip } from "../../shared/ShareStrip";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { ramp, Strike, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const center: React.CSSProperties = { alignItems: "center", justifyContent: "center" };

/**
 * The thesis, refused before it is stated: Rust lands first, the gauge everyone
 * expects next to it sweeps to the top — and gets crossed out on "isn't speed".
 */
export const NotSpeed: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const on = ramp(frame, at(0), 10);
  const ring = ramp(frame, at(0.44), 22);
  const no = ramp(frame, at(3.7), 10);
  const hit = frame >= at(3.7) ? ramp(frame, at(3.7), 18) : 1;
  const breathe = 0.7 + 0.3 * Math.sin(frame / 12);

  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
        <div
          style={{
            position: "relative",
            width: 380,
            height: 380,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: -70,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${C.neon}30 0%, transparent 62%)`,
              opacity: ring * breathe,
            }}
          />
          <svg
            width={560}
            height={560}
            style={{
              position: "absolute",
              left: -90,
              top: -90,
              opacity: on,
              rotate: `${frame * 0.45}deg`,
              filter: `drop-shadow(0 0 6px ${C.neon})`,
            }}
          >
            <circle cx={280} cy={280} r={272} fill="none" stroke={C.teal} strokeWidth={1.5} strokeDasharray="3 13" />
            {[0, 120, 240].map((deg) => (
              <circle
                key={deg}
                cx={280 + 272 * Math.cos((deg * Math.PI) / 180)}
                cy={280 + 272 * Math.sin((deg * Math.PI) / 180)}
                r={5}
                fill={C.neon}
              />
            ))}
          </svg>
          {[0, 46].map((inset, i) => (
            <div
              key={inset}
              style={{
                position: "absolute",
                inset: -inset,
                borderRadius: "50%",
                border: `${i === 0 ? 2 : 1}px solid ${i === 0 ? C.neon : C.teal}`,
                boxShadow: i === 0 ? glow(C.neon, 1.2) : undefined,
                opacity: ring * (i === 0 ? 1 : 0.5),
              }}
            />
          ))}
          <Mark name="rust" size={210} delay={at(0.44)} />
        </div>

        <div
          style={{
            fontFamily: F.display,
            fontSize: 150,
            color: C.neon,
            textShadow: textGlow(C.neon, 1),
            opacity: no,
            translate: `0px ${(1 - no) * 16}px`,
          }}
        >
          ≠
        </div>

        <div style={{ position: "relative" }}>
          <div
            style={{
              position: "absolute",
              inset: -20 - hit * 130,
              borderRadius: "50%",
              border: `3px solid ${C.danger}`,
              boxShadow: glow(C.danger, 0.8),
              opacity: 1 - hit,
            }}
          />
          <div style={{ opacity: 1 - no * 0.55 }}>
            <Dial
              mode="gauge"
              value={0.08}
              steps={[{ at: at(1.5), value: 0.96 }]}
              turnOver={34}
              label="speed"
              minLabel="slow"
              maxLabel="fast"
              size={360}
              accent={C.white}
              delay={at(1.0)}
            />
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: no,
              scale: `${0.8 + no * 0.2}`,
            }}
          >
            <Icon name="cross" size={260} color={C.danger} strokeWidth={2.4} />
          </div>
        </div>
      </div>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at center, transparent 45%, ${C.danger}55 100%)`,
          opacity: (1 - hit) * 0.9,
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Agents write faster than anyone reads: the river of code, the reviewer's two
 * meters pulling apart, and — on "Rust is the language that refuses" — the
 * compiler rising in the stream and stopping every red line.
 */
export const Flood: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ ...center, paddingTop: 90 }}>
      <CodeFlood
        flowAt={0}
        rate={0.95}
        speed={17}
        bugShare={0.13}
        source={{ label: "AI agents", sub: "writing code", icon: "sparkle" }}
        reader={{ label: "you", sub: "reviewing", icon: "eye", at: at(6.6) }}
        writtenLabel="written"
        readLabel="read"
        readShare={0.035}
        gateAt={at(10.1)}
        gateLabel="rustc"
        gateSub="won't compile it"
        gateMark={<Mark name="rust" size={60} delay={at(10.1)} />}
        caughtLabel="rejected"
        width={1680}
        height={660}
      />
    </AbsoluteFill>
  );
};

type Pt = readonly [number, number];
type Curve = readonly [Pt, Pt, Pt, Pt];

const WIRE_L: Curve = [[900, 190], [760, 230], [620, 230], [560, 300]];
const WIRE_R: Curve = [[1020, 190], [1200, 230], [1400, 230], [1460, 300]];

const curvePath = ([a, b, c, d]: Curve) => `M ${a[0]} ${a[1]} C ${b[0]} ${b[1]}, ${c[0]} ${c[1]}, ${d[0]} ${d[1]}`;

const pointOn = ([a, b, c, d]: Curve, t: number): Pt => {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [
    k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0],
    k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1],
  ];
};

/**
 * The same bug, caught in one of two places: on a laptop as a compile error
 * at your desk, or on a phone as a production crash at three in the morning.
 * Once a wire is drawn, the code keeps travelling down it.
 */
export const DeskOr3am: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const src = ramp(frame, at(14.3), 14);
  const wireL = ramp(frame, at(17.0), 18);
  const wireR = ramp(frame, at(19.5), 18);
  const notif = ramp(frame, at(20.6), 10);
  const alarm = notif * (0.5 + 0.5 * Math.sin(frame / 5));
  const typed = (s: number, dur: number) =>
    `inset(0 ${(1 - interpolate(frame, [at(s), at(s) + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) * 100}% 0 0)`;
  const pulses = [
    { wire: WIRE_L, from: at(17.0) + 18, color: C.neon },
    { wire: WIRE_R, from: at(19.5) + 18, color: C.danger },
  ].flatMap(({ wire, from, color }, w) =>
    frame < from
      ? []
      : [0, 0.5].map((phase) => {
          const t = ((frame - from) / 34 + phase) % 1;
          const [x, y] = pointOn(wire, t);
          return { key: `${w}-${phase}`, x, y, color, opacity: Math.sin(t * Math.PI) };
        }),
  );

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 960,
          top: 120,
          translate: "-50% 0px",
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "16px 30px",
          borderRadius: 40,
          border: `1.5px solid ${C.neon}88`,
          background: "rgba(26,30,35,0.85)",
          boxShadow: glow(C.neon, 0.5),
          opacity: src,
        }}
      >
        <Icon name="sparkle" size={36} color={C.neon} />
        <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>agent-written code</span>
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <path
          d={curvePath(WIRE_L)}
          stroke={C.neon}
          strokeWidth={3}
          fill="none"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - wireL}
        />
        <path
          d={curvePath(WIRE_R)}
          stroke={C.danger}
          strokeWidth={3}
          fill="none"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - wireR}
        />
        {pulses.map((p) => (
          <circle
            key={p.key}
            cx={p.x}
            cy={p.y}
            r={7}
            fill={p.color}
            opacity={p.opacity}
            style={{ filter: `drop-shadow(0 0 8px ${p.color})` }}
          />
        ))}
      </svg>

      <div style={{ position: "absolute", left: 150, top: 320, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <LaptopFrame width={820} lit={0.7} delay={at(17.4)}>
          <div
            style={{
              width: "100%",
              height: "100%",
              background: "#0E1115",
              padding: "34px 38px",
              fontFamily: F.mono,
              fontSize: 23,
              lineHeight: 1.7,
              color: C.gray,
              boxSizing: "border-box",
            }}
          >
            <div style={{ width: "fit-content", color: C.white, clipPath: typed(17.75, 8) }}>$ cargo build</div>
            <div style={{ width: "fit-content", color: C.danger, fontWeight: 700, clipPath: typed(18.15, 12) }}>
              error[E0382]: borrow of moved value: `buf`
            </div>
            <div style={{ width: "fit-content", clipPath: typed(18.6, 6) }}>{"  --> src/session.rs:42:5"}</div>
            <div style={{ display: "flex", alignItems: "center", marginTop: 10 }}>
              <span style={{ color: C.neon, clipPath: typed(18.95, 10) }}>✕ build failed · nothing shipped</span>
              <span
                style={{
                  width: 12,
                  height: 26,
                  marginLeft: 10,
                  background: C.neon,
                  opacity: frame >= at(19.3) && frame % 30 < 15 ? 1 : 0,
                }}
              />
            </div>
          </div>
        </LaptopFrame>
        <Tag delay={at(17.9)} color={C.neon} size={28}>
          at your desk · compile time
        </Tag>
      </div>

      <div style={{ position: "absolute", left: 1320, top: 300, display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <PhoneFrame width={290} accent={C.danger} lit={0.9 + alarm * 0.9} delay={at(19.9)}>
          <div
            style={{
              width: "100%",
              height: "100%",
              background: "linear-gradient(180deg, #2a1517, #0E1115)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              paddingTop: 70,
              gap: 30,
              boxSizing: "border-box",
            }}
          >
            <div style={{ fontFamily: F.display, fontSize: 84, color: C.white }}>
              3<span style={{ opacity: frame % 30 < 15 ? 1 : 0.25 }}>:</span>00
            </div>
            <div
              style={{
                width: "86%",
                borderRadius: 16,
                background: `rgba(255,107,107,${0.16 + alarm * 0.14})`,
                border: `1px solid ${C.danger}88`,
                padding: "14px 16px",
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
                opacity: notif,
                translate: `0px ${Math.round((1 - notif) * -26)}px`,
              }}
            >
              <Icon name="bell" size={28} color={C.danger} />
              <div>
                <div style={{ fontFamily: F.bold, fontSize: 20, color: C.white }}>prod crashed</div>
                <div style={{ fontFamily: F.mono, fontSize: 15, color: C.gray }}>SIGSEGV · session</div>
              </div>
            </div>
          </div>
        </PhoneFrame>
        <Tag delay={at(20.4)} color={C.danger} size={28}>
          3 AM · production
        </Tag>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The two rewrites the film is built on, as two receipts: Bun moved from Zig
 * to Rust by Claude agents, and the Copilot runtime moved to Rust by agents.
 * Every mark lands on the word that names it.
 */
export const TwoRewrites: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const arrow = ramp(frame, at(28.4), 16);
  const glint = ((frame - at(28.4) - 16) / 40) % 1;

  return (
    <AbsoluteFill style={{ ...center, paddingTop: 40 }}>
      <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Kicker delay={at(22.2)}>Two rewrites</Kicker>
      </div>
      <div style={{ display: "flex", gap: 50 }}>
        <Panel delay={at(23.4)} width={820} height={700} padding={50}>
          <div style={{ display: "flex", flexDirection: "column", gap: 44, height: "100%" }}>
            <div style={{ display: "flex", gap: 56, alignItems: "flex-start" }}>
              <Mark name="bun" size={96} delay={at(23.5)} label="Bun" />
              <Mark name="javascript" size={96} delay={at(24.6)} label="JS runtime" />
              <Mark name="claude" size={96} delay={at(25.9)} label="Claude Code" />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
              <Mark name="zig" size={78} delay={at(27.8)} label="Zig" />
              <div style={{ position: "relative", width: 190, height: 4, marginBottom: 34 }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: C.neon,
                    boxShadow: glow(C.neon, 0.6),
                    transform: `scaleX(${arrow})`,
                    transformOrigin: "left center",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    right: -6,
                    top: -9,
                    width: 0,
                    height: 0,
                    borderTop: "11px solid transparent",
                    borderBottom: "11px solid transparent",
                    borderLeft: `16px solid ${C.neon}`,
                    opacity: arrow,
                  }}
                />
                {arrow >= 1 ? (
                  <div
                    style={{
                      position: "absolute",
                      top: -4,
                      left: Math.round(glint * 170),
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      background: C.white,
                      boxShadow: glow(C.neon, 1),
                      opacity: Math.sin(glint * Math.PI),
                    }}
                  />
                ) : null}
              </div>
              <Mark name="rust" size={78} delay={at(28.6)} label="Rust" />
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginLeft: 16, marginBottom: 34, opacity: ramp(frame, at(29.3), 12) }}>
                <Icon name="sparkle" size={30} color={C.neon} />
                <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>by Claude agents</span>
              </div>
            </div>
            <div style={{ display: "flex", gap: 70, marginTop: "auto" }}>
              <StatCard value="11 days" label="the rewrite" delay={at(30.4)} size={76} align="flex-start" />
              <StatCard
                value={
                  <span>
                    +<CountUp to={1009272} delay={at(31.8)} duration={40} group />
                  </span>
                }
                label="lines in the change"
                delay={at(31.8)}
                size={76}
                align="flex-start"
              />
            </div>
          </div>
        </Panel>

        <Panel delay={at(34.8)} width={820} height={700} padding={50}>
          <div style={{ display: "flex", flexDirection: "column", gap: 44, height: "100%" }}>
            <div style={{ display: "flex", gap: 56, alignItems: "flex-start" }}>
              <Mark name="github" size={96} delay={at(34.9)} label="GitHub" />
              <Mark name="githubcopilot" size={96} delay={at(36.2)} label="Copilot" />
              <Mark name="rust" size={96} delay={at(38.4)} label="Rust" />
            </div>
            <Tag delay={at(36.6)} size={26} color={C.gray}>
              the engine behind Copilot
            </Tag>
            <div style={{ display: "flex", flexDirection: "column", gap: 26, marginTop: "auto" }}>
              <StatCard
                value={<CountUp to={832378} delay={at(37.4)} duration={42} group />}
                label="lines of Rust"
                delay={at(37.4)}
                size={76}
                align="flex-start"
              />
              <div style={{ display: "flex", alignItems: "center", gap: 12, opacity: ramp(frame, at(39.6), 12) }}>
                <Icon name="sparkle" size={34} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 30, color: C.neon }}>mostly agent-written</span>
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Who read it? A wall of code with a reading band that barely covers the top,
 * the reviewer crossed out — then the obvious suspect: the compiler and its
 * famous borrow checker.
 */
export const WhoChecked: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const wall = ramp(frame, at(41.8), 16);
  const read = ramp(frame, at(42.4), 60);
  const could = ramp(frame, at(44.2), 10);
  const q = ramp(frame, at(45.3), 10);
  const guess = ramp(frame, at(46.3), 14);
  const borrow = ramp(frame, at(47.7), 12);

  const rows = 30;
  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 40, opacity: wall }}>
          <div style={{ position: "relative" }}>
            <PersonGlyph size={150} color={could > 0 ? C.gray : C.white} />
            <div style={{ position: "absolute", inset: -10, display: "flex", alignItems: "center", justifyContent: "center", opacity: could }}>
              <Icon name="cross" size={170} color={C.danger} strokeWidth={2.4} />
            </div>
          </div>
          <div
            style={{
              position: "relative",
              width: 560,
              height: 740,
              borderRadius: 18,
              border: `1px solid ${C.panel}`,
              background: "rgba(14,17,21,0.8)",
              padding: "24px 26px",
              overflow: "hidden",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              gap: 11,
            }}
          >
            {Array.from({ length: rows }, (_, i) => {
              const w1 = 18 + ((i * 37) % 30);
              const w2 = 20 + ((i * 53) % 40);
              return (
                <div key={i} style={{ display: "flex", gap: 10, paddingLeft: (i % 4) * 22 }}>
                  <div style={{ width: `${w1}%`, height: 10, borderRadius: 5, background: `${C.teal}88` }} />
                  <div style={{ width: `${w2}%`, height: 10, borderRadius: 5, background: `${C.gray}44` }} />
                </div>
              );
            })}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 14,
                height: 46,
                background: `${C.white}18`,
                borderTop: `1px solid ${C.white}66`,
                borderBottom: `1px solid ${C.white}66`,
                transform: `scaleX(${read})`,
                transformOrigin: "left center",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: 200,
                background: "linear-gradient(180deg, transparent, #0E1115)",
              }}
            />
          </div>
        </div>

        <div style={{ position: "relative", width: 620, height: 600 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.display,
              fontSize: 340,
              color: C.neon,
              textShadow: textGlow(C.neon, 1.2),
              opacity: q * (1 - guess),
            }}
          >
            ?
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 34,
              opacity: guess,
              translate: `0px ${(1 - guess) * 20}px`,
            }}
          >
            <Mark name="rust" size={150} delay={at(46.36)} />
            <div style={{ fontFamily: F.mono, fontSize: 54, color: C.white }}>rustc</div>
            <div
              style={{
                padding: "18px 36px",
                borderRadius: 40,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}${borrow > 0.5 ? "26" : "0d"}`,
                boxShadow: glow(C.neon, 0.4 + borrow),
                fontFamily: F.bold,
                fontSize: 40,
                color: C.neon,
                opacity: borrow,
                translate: `0px ${(1 - borrow) * 14}px`,
              }}
            >
              borrow checker
            </div>
            <Tag delay={at(48.4)} size={24}>
              the obvious guess
            </Tag>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const TEASER = [37, 22, 14, 11, 14.3];

/**
 * The turn of the hook: GitHub's count of the agents' compiler errors, as one
 * strip. The borrow checker is the hairline at the end; the rest of the strip
 * stays unnamed — that is act 3's reveal. Closes on the 3 AM clock: the team
 * that was losing sleep.
 */
export const BorrowSliver: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const sleep = ramp(frame, at(68.4), 16);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(68.3)} fade={10}>
        <AbsoluteFill style={{ ...center, paddingTop: 30 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 26, marginBottom: 70 }}>
            <Mark name="github" size={72} delay={at(49.9)} />
            <Mark name="githubcopilot" size={72} delay={at(50.4)} />
            <div style={{ opacity: ramp(frame, at(50.6), 14), marginLeft: 12 }}>
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>compiler errors</div>
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>hit by agents during the port</div>
            </div>
          </div>
          <div style={{ opacity: 1 - ramp(frame, at(62.4), 16) * 0.55 }}>
            <ShareStrip
              width={1600}
              height={120}
              slices={[
                ...TEASER.map((v, i) => ({
                  label: "",
                  display: "?",
                  value: v,
                  accent: C.panel,
                  at: at(51.0) + i * 6,
                  labelAt: at(59.4) + i * 4,
                })),
                { label: "borrow checker", value: 1.7, at: at(51.0) + 30, labelAt: at(54.4) },
              ]}
              focus={5}
              focusAt={at(56.4)}
              dimOthers={0.7}
            />
          </div>
          <div style={{ display: "flex", gap: 90, marginTop: 10, alignItems: "center" }}>
            <div style={{ opacity: ramp(frame, at(62.6), 12) }}>
              <Strike at={at(64.2)}>
                <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>the hype</span>
              </Strike>
            </div>
            <div
              style={{
                padding: "14px 34px",
                borderRadius: 36,
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.7),
                fontFamily: F.bold,
                fontSize: 44,
                color: C.neon,
                opacity: ramp(frame, at(65.6), 12),
              }}
            >
              what agents need
            </div>
          </div>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(68.3)} to={at(71.5)} fade={10}>
        <AbsoluteFill style={center}>
          <div style={{ display: "flex", alignItems: "center", gap: 40, opacity: sleep, translate: `0px ${(1 - sleep) * 18}px` }}>
            <Icon name="clock" size={150} color={C.danger} strokeWidth={1.6} />
            <div style={{ fontFamily: F.display, fontSize: 200, color: C.white, textShadow: textGlow(C.danger, 0.8) }}>
              3:00
            </div>
          </div>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};
