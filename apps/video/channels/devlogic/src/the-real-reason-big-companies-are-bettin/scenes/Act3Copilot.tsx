import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ControlLoop } from "../../shared/ControlLoop";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { ShareStrip } from "../../shared/ShareStrip";
import { CountUp, StatCard } from "../../shared/Stat";
import { TileField } from "../../shared/TileField";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, F, glow, textGlow } from "../../shared/theme";
import { LangTile, Mark } from "../components/Mark";
import { UnsafeMap } from "../components/UnsafeMap";
import { ramp, Strike, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const center: React.CSSProperties = { alignItems: "center", justifyContent: "center" };

/**
 * The second rewrite, introduced properly: who drove it, how big it is, and
 * how long it took — fourteen and a half weeks drawn as week cells.
 */
export const Payoff: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const weeks = interpolate(frame, [at(160.4), at(161.6)], [0, 14.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ ...center, gap: 60 }}>
      <Kicker delay={at(151.7)}>The payoff</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Mark name="github" size={96} delay={at(154.3)} label="GitHub" />
        <Panel delay={at(155.2)} padding={30} width={560}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Stephen Toub</div>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 6 }}>
            Distinguished Engineer · Microsoft
          </div>
        </Panel>
        <Mark name="githubcopilot" size={96} delay={at(156.8)} label="Copilot runtime" />
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 110 }}>
        <StatCard
          value={<CountUp to={832378} delay={at(158.4)} duration={40} group />}
          label="lines of production Rust"
          delay={at(158.4)}
          size={96}
        />
        <div style={{ opacity: ramp(frame, at(160.2), 12) }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
            {Array.from({ length: 15 }, (_, w) => {
              const f = Math.max(0, Math.min(1, weeks - w));
              return (
                <div
                  key={w}
                  style={{
                    width: 34,
                    height: 70,
                    borderRadius: 5,
                    border: `1px solid ${C.teal}`,
                    background: `linear-gradient(90deg, ${C.neon}cc ${f * 100}%, transparent ${f * 100}%)`,
                    boxShadow: f > 0 ? glow(C.neon, 0.3) : undefined,
                  }}
                />
              );
            })}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>14.5 weeks · May 12 → Aug 21</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const LOG = [
  "error[E0425]: cannot find value `sesion_id` in this scope",
  "error[E0599]: no method named `send_turn` found for struct `Client`",
  "error[E0308]: mismatched types",
  "error[E0425]: cannot find value `cfg` in this scope",
  "error[E0609]: no field `model_id` on type `Request`",
  "error[E0277]: the trait bound `ToolCall: Serialize` is not satisfied",
  "error[E0425]: cannot find function `parse_args` in this scope",
  "error[E0308]: mismatched types",
  "error[E0599]: no method named `as_str` found for enum `Role`",
  "error[E0425]: cannot find value `mcp_cfg` in this scope",
];

/**
 * Toub's count. The session logs scroll by, then collapse into one strip of
 * 8,678 errors — and the slice Rust is famous for is the hairline at the end.
 */
export const ErrorCount: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const scroll = interpolate(frame, [at(162.4), at(165.6)], [0, 260], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(165.4)} fade={8}>
        <AbsoluteFill style={center}>
          <Panel delay={at(162.3)} width={1300} height={520} padding={36}>
            <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, marginBottom: 20 }}>
              AGENT SESSION LOGS
            </div>
            <div style={{ height: 400, overflow: "hidden" }}>
              <div style={{ translate: `0px ${-scroll}px` }}>
                {[...LOG, ...LOG].map((l, i) => (
                  <div key={i} style={{ fontFamily: F.mono, fontSize: 24, lineHeight: "44px", color: i % 3 === 0 ? C.danger : `${C.danger}bb` }}>
                    {l}
                  </div>
                ))}
              </div>
            </div>
          </Panel>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(165.4)} to={at(180.5)} fade={8}>
        <AbsoluteFill style={{ ...center, paddingTop: 20 }}>
          <div style={{ width: 1640, display: "flex", alignItems: "baseline", gap: 24, marginBottom: 40 }}>
            <span style={{ fontFamily: F.display, fontSize: 110, color: C.white, textShadow: textGlow(C.neon, 0.4) }}>
              <CountUp to={8678} delay={at(165.5)} duration={36} group />
            </span>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>rustc errors</span>
          </div>
          <ShareStrip
            width={1640}
            height={120}
            minLabel={140}
            slices={[
              { label: "names & imports", sub: "E0425", value: 37, display: "37%", at: at(168.1) },
              { label: "missing methods & fields", sub: "E0599 · E0609", value: 22, display: "22%", at: at(171.3) },
              { label: "type mismatches", sub: "E0308", value: 14, display: "14%", at: at(172.6) },
              { label: "trait bounds", sub: "E0277", value: 11, display: "11%", at: at(173.3) },
              { label: "other", value: 14.3, accent: C.panel, at: at(173.8) },
              { label: "ownership · borrowing · lifetimes", value: 1.7, display: "1.7%", at: at(174.4), labelAt: at(174.6) },
            ]}
            focus={5}
            focusAt={at(176.6)}
            dimOthers={0.45}
          />
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Toub's conclusion as a row of compilers: the same 84 % of mistakes would be
 * caught by C#, Java or Go too. Rust starts lit; by "isn't unique to Rust" all
 * four sit on one line.
 */
export const OrdinaryTyping: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const equal = ramp(frame, at(187.4), 18);

  const langs: { node: React.ReactNode; at: number }[] = [
    { node: <Mark name="rust" size={130} delay={at(180.2)} label="rustc" />, at: 180.2 },
    { node: <Mark name="csharp" size={130} delay={at(183.6)} label="C#" />, at: 183.6 },
    { node: <Mark name="openjdk" size={130} delay={at(184.2)} label="Java" />, at: 184.2 },
    { node: <LangTile text="Go" size={130} delay={at(184.8)} label="Go" />, at: 184.8 },
  ];

  return (
    <AbsoluteFill style={{ ...center, gap: 70 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 28, opacity: ramp(frame, at(180.0), 14) }}>
        <span style={{ fontFamily: F.display, fontSize: 120, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>84%</span>
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>static typing mistakes</span>
      </div>
      <div style={{ position: "relative", display: "flex", gap: 110, alignItems: "flex-start" }}>
        {langs.map((l, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
            <div
              style={{
                borderRadius: 30,
                padding: 12,
                boxShadow: i === 0 ? glow(C.neon, 1.2 * (1 - equal)) : undefined,
              }}
            >
              {l.node}
            </div>
            <div style={{ opacity: ramp(frame, at(l.at) + 12, 10) }}>
              <Icon name="check" size={52} color={C.neon} />
            </div>
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            left: -30,
            right: -30,
            bottom: -30,
            height: 4,
            borderRadius: 2,
            background: C.neon,
            boxShadow: glow(C.neon, 0.8),
            transform: `scaleX(${equal})`,
            transformOrigin: "left center",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * What the compiler is for an agent: a loop. Edit a little, check, get pointed
 * at the line, fix — round and round — and the 4,478 quick checks it ran,
 * mostly green.
 */
export const TightLoop: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ ...center, gap: 50 }}>
      <ControlLoop
        stages={[
          { label: "edit", sub: "a few lines" },
          { label: "cargo check", sub: "seconds" },
          { label: "error", sub: "file:line" },
          { label: "fix", sub: "the exact spot" },
        ]}
        returnLabel="again"
        active={2}
        runAt={at(192.2)}
        runEvery={38}
        width={1500}
        height={300}
        delay={at(191.0)}
        stagger={10}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <div style={{ width: 980 }}>
          <TileField cols={60} rows={11} ratio={0.129} from={at(197.2)} to={at(199.8)} gap={4} seed={9} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <StatCard value="87.1%" label="came back clean" delay={at(198.0)} size={80} align="flex-start" />
          <Tag delay={at(198.4)} size={22}>
            of 4,478 cargo check runs
          </Tag>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The half Rust adds: Go and C# buy memory safety at runtime with a garbage
 * collector — pauses cut into their run — while Rust pays the whole bill in
 * the compile step and runs uninterrupted.
 */
export const NoCollector: SceneComponent = ({ start }) => {
  const at = rel(start);
  const gc = at(208.6);
  return (
    <AbsoluteFill style={{ ...center, gap: 60 }}>
      <Kicker delay={at(204.8)}>What Rust adds</Kicker>
      <div style={{ display: "flex", gap: 90, alignItems: "flex-start" }}>
        <LangTile text="Go" size={96} delay={at(207.0)} label="Go" />
        <Mark name="csharp" size={96} delay={at(207.4)} label="C#" />
        <Mark name="rust" size={96} delay={at(214.0)} label="Rust" />
      </div>
      <ScheduleLanes
        span={100}
        ticks={["build", "", "", "", "runtime"]}
        width={1560}
        labelWidth={240}
        delay={at(207.2)}
        lanes={[
          {
            label: "Go · C#",
            sub: "garbage collector",
            accent: C.gray,
            spans: [
              { from: 0, to: 12, label: "compile", accent: C.gray, at: at(207.4) },
              { from: 13, to: 34, accent: C.teal, at: gc },
              { from: 34, to: 41, label: "GC", accent: C.danger, at: gc + 8 },
              { from: 41, to: 63, accent: C.teal, at: gc + 14 },
              { from: 63, to: 70, label: "GC", accent: C.danger, at: gc + 20 },
              { from: 70, to: 91, accent: C.teal, at: gc + 26 },
              { from: 91, to: 98, label: "GC", accent: C.danger, at: gc + 32 },
            ],
          },
          {
            label: "Rust",
            sub: "no collector",
            accent: C.neon,
            spans: [
              { from: 0, to: 12, label: "borrow check", accent: C.neon, at: at(214.2) },
              { from: 13, to: 98, label: "runs uninterrupted", accent: C.teal, at: at(215.4) },
            ],
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * The 1.7 % turned back into a count: about 150 times the compiler refused
 * code it couldn't prove safe — each one a cell — and those are the same bug
 * classes Bun was losing sleep over.
 */
export const QuietGuard: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const stamps = ["use after free", "double free", "leak"];

  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, opacity: ramp(frame, at(218.0), 12) }}>
          <span style={{ fontFamily: F.display, fontSize: 130, color: C.neon, textShadow: textGlow(C.neon, 0.9) }}>1.7%</span>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>ownership · borrowing · lifetimes</span>
        </div>
        <UnitGrid
          cols={15}
          rows={10}
          cell={34}
          gap={8}
          label="≈150 refusals"
          sub="code rustc couldn't prove memory-safe"
          unit="1 cell = 1 compile error"
          litOver={50}
          delay={at(219.8)}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 24, alignItems: "flex-start" }}>
          <Mark name="bun" size={72} delay={at(224.4)} />
          {stamps.map((s, i) => {
            const e = ramp(frame, at(225.0) + i * 8, 10);
            return (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 14, opacity: e, translate: `${(1 - e) * 16}px 0px` }}>
                <Icon name="shield" size={34} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white, textTransform: "uppercase", letterSpacing: 1.5 }}>{s}</span>
              </div>
            );
          })}
          <Tag delay={at(227.4)} color={C.neon} size={22}>
            caught before review
          </Tag>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The escape hatch nobody used. The `unsafe` keyword, an agent's cursor
 * drifting toward it and stopping short — then the runtime's map: every
 * unsafe block on the interop border, none in the core, zero regressions.
 */
export const NoEscape: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const reach = interpolate(frame, [at(234.2), at(236.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stop = ramp(frame, at(237.3), 10);
  const zero = ramp(frame, at(247.9), 14);
  const held = ramp(frame, at(250.8), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(238.8)} fade={10}>
        <AbsoluteFill style={center}>
          <div style={{ position: "relative" }}>
            <Panel delay={at(230.4)} width={1100} padding={50}>
              <div style={{ fontFamily: F.mono, fontSize: 40, lineHeight: 1.7, color: C.gray }}>
                <div>
                  <span
                    style={{
                      color: C.qwen,
                      fontWeight: 700,
                      textShadow: textGlow(C.qwen, ramp(frame, at(232.3), 12)),
                    }}
                  >
                    unsafe
                  </span>{" "}
                  {"{"}
                </div>
                <div style={{ paddingLeft: 60, color: C.white }}>*ptr.add(len) = byte;</div>
                <div>{"}"}</div>
              </div>
              <Tag delay={at(232.6)} color={C.qwen} size={24} style={{ marginTop: 20 }}>
                safety checks off
              </Tag>
            </Panel>
            <div
              style={{
                position: "absolute",
                left: 700 - reach * 520,
                top: 260 - reach * 170,
                display: "flex",
                alignItems: "center",
                gap: 12,
                opacity: ramp(frame, at(234.0), 10) * (1 - stop * 0.6),
              }}
            >
              <Icon name="sparkle" size={46} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon }}>agent</span>
            </div>
            <div
              style={{
                position: "absolute",
                left: 120,
                top: 30,
                opacity: stop,
              }}
            >
              <Icon name="cross" size={150} color={C.danger} strokeWidth={2.2} />
            </div>
          </div>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(238.8)} to={at(256)} fade={10}>
        <AbsoluteFill style={{ ...center, paddingTop: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
            <UnsafeMap
              core={["model clients", "MCP", "agent loop", "prompt layers"]}
              sides={["C ABI", "OS calls", "SQLite", "dynamic loading"]}
              dots={158}
              coreAt={at(239.0)}
              dotsAt={at(240.4)}
              dotsOver={70}
              width={1000}
              height={600}
            />
            <div style={{ display: "flex", flexDirection: "column", gap: 40, width: 420 }}>
              <StatCard value="158" label="unsafe blocks · 36 files" delay={at(240.2)} size={86} align="flex-start" accent={C.qwen} />
              <StatCard value="832,378" label="lines in total" delay={at(241.4)} size={56} align="flex-start" accent={C.gray} />
              <div style={{ opacity: zero, translate: `0px ${(1 - zero) * 14}px` }}>
                <div style={{ fontFamily: F.display, fontSize: 96, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>0</div>
                <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>known regressions from unsafe</div>
              </div>
              <div style={{ opacity: held }}>
                <Strike at={at(251.6)}>
                  <span style={{ fontFamily: F.mono, fontSize: 30, color: C.qwen }}>escape into unsafe</span>
                </Strike>
              </div>
            </div>
          </div>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};
