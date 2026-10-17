import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AgentTui } from "../../shared/AgentTui";
import { Chip } from "../../shared/Chip";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { UnitGrid } from "../../shared/UnitGrid";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Arrow, NodeBox, Strike } from "../components/Bits";
import { off, rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const RES = "yt-video-55";

/**
 * How OpenCode grows: the 1.x plugin system as a box with empty slots, then
 * 2.0 as a grid that fills one internal plugin at a time until the count
 * lands — with the team's own sentence as the evidence.
 */
export const Plugins: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const count = interpolate(frame, [r(303.4), r(308.9)], [0, 80], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(303.04)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <Kicker delay={r(296.2)}>how OpenCode grows</Kicker>
          <Reveal delay={r(299.2)} y={24}>
            <div
              style={{
                width: 900,
                padding: "40px 46px",
                boxSizing: "border-box",
                borderRadius: 22,
                border: `1.5px solid ${C.panel}`,
                background: `${C.bgDeep}d8`,
                display: "flex",
                flexDirection: "column",
                gap: 30,
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
                <span style={{ fontFamily: F.bold, fontSize: 52, color: C.gray }}>OpenCode 1.x</span>
                <span style={{ fontFamily: F.mono, fontSize: 26, color: `${C.gray}aa` }}>plugin system</span>
              </div>
              <div style={{ display: "flex", gap: 18 }}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: 118,
                      height: 90,
                      borderRadius: 12,
                      border: `2px dashed ${C.gray}55`,
                      background: i === 0 ? `${C.gray}22` : "transparent",
                    }}
                  />
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(303.04)} to={off(19)}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <UnitGrid cols={10} rows={8} cell={56} gap={10} litOver={r(308.9) - r(303.4)} delay={r(303.4)} unit="1 internal plugin" />
          <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 640 }}>
            <Kicker delay={r(303.2)}>OpenCode 2.0</Kicker>
            <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
              <span
                style={{
                  fontFamily: F.display,
                  fontSize: 220,
                  lineHeight: 1,
                  color: C.neon,
                  textShadow: textGlow(C.neon, 1.1),
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {Math.round(count)}
                {count >= 80 ? "+" : ""}
              </span>
            </div>
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>internal plugins</span>
            <Reveal delay={r(309.6)} y={14}>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 18 }}>
                <span style={{ fontFamily: F.regular, fontSize: 30, color: C.white, lineHeight: 1.35 }}>
                  “we forced ourselves to implement nearly every OpenCode 2.0 feature as an internal plugin”
                </span>
                <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>— OpenCode team</span>
              </div>
            </Reveal>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** One labelled tile in the TUI-plugin line. */
const Tile: React.FC<{ icon: IconName; title: string; sub: string; at: number; accent?: string }> = ({
  icon,
  title,
  sub,
  at,
  accent = C.neon,
}) => (
  <Reveal delay={at} y={22}>
    <div
      style={{
        width: 440,
        padding: "34px 34px",
        boxSizing: "border-box",
        borderRadius: 20,
        background: `${C.bgDeep}e8`,
        border: `1.5px solid ${accent}aa`,
        boxShadow: glow(accent, 0.35),
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <Icon name={icon} size={56} color={accent} />
      <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{title}</span>
      <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>{sub}</span>
    </div>
  </Reveal>
);

/**
 * TUI plugins and hot reload, then the payoff: inside a live session the agent
 * writes a plugin for itself and the grid of plugins gains a cell with no
 * restart — and a second one, on request.
 */
export const HotReload: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(320.54)}>
        <div style={{ display: "flex", gap: 44 }}>
          <Tile icon="layers" title="TUI plugins" sub="terminal interface" at={r(313.4)} />
          <Tile icon="check" title="stable" sub="built on OpenTUI" at={r(315.0)} />
          <Tile icon="bolt" title="hot reload" sub="everything" at={r(318.7)} accent={C.qwen} />
        </div>
      </Phase>

      <Phase from={r(320.54)} to={off(16)}>
        <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
          <AgentTui
            title="opencode"
            model="2.0"
            width={1020}
            height={720}
            size={25}
            delay={r(320.6)}
            status="session · live"
            lines={[
              { kind: "user", text: "make a plugin that times every build", at: r(320.9) },
              { kind: "tool", text: "write  plugins/build-timer.ts", at: r(321.9) },
              { kind: "dim", text: "plugin loaded · no restart", at: r(323.0) },
              { kind: "agent", text: "Using build-timer now.", at: r(324.0) },
              { kind: "user", text: "now one that tails the deploy logs", at: r(326.3) },
              { kind: "tool", text: "write  plugins/deploy-tail.ts", at: r(327.2) },
            ]}
          />
          <UnitGrid
            cols={9}
            rows={10}
            cell={50}
            gap={10}
            lit={80}
            litOver={1}
            delay={r(320.6)}
            unit="plugins in this session"
            marks={[
              { index: 80, color: C.qwen, at: r(323.0) },
              { index: 81, color: C.qwen, at: r(327.6) },
            ]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const MODULES = ["agent loop", "tools", "sessions", "UI"];

/**
 * The same code, two packagings: the CLI and the SDK side by side, the SDK
 * stripped down, then run where a CLI could not go — a server, Cloudflare
 * Durable Objects — and still reached from any OpenCode client.
 */
export const Library: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const wires = interpolate(frame, [r(342.4), r(343.2)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, top: 100 }}>
        <Kicker delay={r(328.3)}>OpenCode, as a library</Kicker>
      </div>

      <div style={{ position: "absolute", left: 110, top: 200, display: "flex", flexDirection: "column", gap: 26, width: 620 }}>
        <NodeBox label="CLI" sub="what you run today" icon="chat" accent={C.teal} delay={r(332.0)} width={620} />
        <Reveal delay={r(332.8)} y={8}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, paddingLeft: 30 }}>
            <span style={{ fontFamily: F.display, fontSize: 60, color: C.neon }}>=</span>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>exact same code</span>
          </div>
        </Reveal>
        <Reveal delay={r(328.8)} y={20}>
          <div
            style={{
              padding: "28px 30px",
              borderRadius: 18,
              border: `2px solid ${C.neon}`,
              background: `${C.bgDeep}ee`,
              boxShadow: glow(C.neon, 0.6),
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="download" size={42} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 36, color: C.white }}>@opencode/sdk</span>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {MODULES.map((m, i) => (
                <div key={m} style={{ position: "relative" }}>
                  <span
                    style={{
                      display: "block",
                      fontFamily: F.mono,
                      fontSize: 23,
                      color: i === 3 ? C.gray : C.neon,
                      padding: "8px 16px",
                      borderRadius: 10,
                      border: `1.5px solid ${i === 3 ? C.gray : C.neon}66`,
                    }}
                  >
                    {m}
                  </span>
                  {i === 3 ? <Strike at={r(335.8)} thickness={4} angle={-8} /> : null}
                </div>
              ))}
            </div>
            <Reveal delay={r(345.0)} y={10}>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.qwen,
                  padding: "6px 14px",
                  borderRadius: 8,
                  border: `1.5px dashed ${C.qwen}`,
                }}
              >
                in development · usable today
              </span>
            </Reveal>
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 770, top: 500 }}>
        <Arrow length={110} at={r(338.0)} color={C.neon} />
      </div>

      <div style={{ position: "absolute", left: 920, top: 330, display: "flex", flexDirection: "column", gap: 50, width: 470 }}>
        <NodeBox label="your server" icon="server" delay={r(338.4)} width={470} />
        <Reveal delay={r(340.4)} y={20}>
          <div
            style={{
              padding: "26px 28px",
              borderRadius: 16,
              border: `1.5px solid #F38020aa`,
              background: `${C.bgDeep}e8`,
              display: "flex",
              alignItems: "center",
              gap: 22,
            }}
          >
            <Logo name="cloudflare" dir={RES} size={80} delay={r(340.4)} />
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Cloudflare</span>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>Durable Objects</span>
            </div>
          </div>
        </Reveal>
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {[376, 538].map((y, i) =>
          [370, 484, 598].map((cy, k) => (
            <line
              key={`${i}-${k}`}
              x1={1390}
              y1={y}
              x2={1390 + (1500 - 1390) * wires}
              y2={y + (cy - y) * wires}
              stroke={`${C.teal}`}
              strokeWidth={2.5}
              strokeDasharray="8 7"
              opacity={wires * 0.9}
            />
          )),
        )}
      </svg>

      <div style={{ position: "absolute", left: 1500, top: 330, display: "flex", flexDirection: "column", gap: 34, width: 320 }}>
        <NodeBox label="TUI" icon="chat" accent={C.teal} delay={r(342.6)} width={320} size={30} />
        <NodeBox label="Web" icon="globe" accent={C.teal} delay={r(342.8)} width={320} size={30} />
        <NodeBox label="Desktop" icon="layers" accent={C.teal} delay={r(343.0)} width={320} size={30} />
      </div>
      <div style={{ position: "absolute", left: 1500, top: 680 }}>
        <Reveal delay={r(343.2)} y={10}>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>any OpenCode client</span>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** A crossed-out compatibility row. */
const Breaks: React.FC<{ title: string; sub: string; at: number }> = ({ title, sub, at }) => (
  <Reveal delay={at} y={18}>
    <div
      style={{
        width: 760,
        padding: "24px 30px",
        boxSizing: "border-box",
        borderRadius: 16,
        border: `1.5px solid ${C.danger}aa`,
        background: `${C.danger}10`,
        display: "flex",
        alignItems: "center",
        gap: 22,
      }}
    >
      <Icon name="cross" size={44} color={C.danger} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{title}</span>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{sub}</span>
      </div>
    </div>
  </Reveal>
);

/** One numbered upgrade step. */
const Step: React.FC<{ n: number; children: React.ReactNode; at: number }> = ({ n, children, at }) => (
  <Reveal delay={at} y={20}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "24px 32px",
        borderRadius: 16,
        border: `1.5px solid ${C.neon}aa`,
        background: `${C.bgDeep}e8`,
        boxShadow: glow(C.neon, 0.3),
      }}
    >
      <span style={{ fontFamily: F.display, fontSize: 64, color: C.neon, lineHeight: 1 }}>{n}</span>
      {children}
    </div>
  </Reveal>
);

/**
 * The upgrade on one page: two steps, the two things that break, and the
 * team's tip — OpenCode reading its own release notes to do the migration.
 */
export const Upgrade: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Step n={1} at={r(349.5)}>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>latest 1.x</span>
          </Step>
          <Arrow length={80} at={r(351.0)} color={C.neon} />
          <Step n={2} at={r(351.3)}>
            <span style={{ fontFamily: F.mono, fontSize: 38, color: C.white }}>opencode upgrade --major</span>
          </Step>
        </div>

        <div style={{ display: "flex", gap: 40 }}>
          <Breaks title="1.x plugins" sub="will not load" at={r(355.2)} />
          <Breaks title="server API" sub="completely different" at={r(356.8)} />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <NodeBox label="release notes" icon="file" accent={C.teal} delay={r(360.0)} width={400} />
          <Arrow length={90} at={r(360.6)} color={C.neon} />
          <NodeBox label="OpenCode" sub="reads them" icon="cpu" delay={r(360.9)} width={380} />
          <Arrow length={90} at={r(361.8)} color={C.neon} />
          <NodeBox label="migrated" icon="check" delay={r(362.2)} width={330} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The whole release in three numbers-and-icons, on the closing line. */
export const SumUp: SceneComponent = ({ start }) => {
  const r = rel(start);
  const items = [
    { big: "1,000", label: "MCP servers", at: r(365.9), icon: "server" as IconName },
    { big: "1", label: "script", at: r(367.1), icon: "sparkle" as IconName },
    { big: "{ }", label: "extends itself", at: r(368.0), icon: "cpu" as IconName },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <Kicker delay={r(364.1)}>OpenCode 2.0</Kicker>
        <div style={{ display: "flex", gap: 50 }}>
          {items.map((it) => (
            <Reveal key={it.label} delay={it.at} y={26}>
              <div
                style={{
                  width: 480,
                  height: 400,
                  boxSizing: "border-box",
                  borderRadius: 24,
                  border: `2px solid ${C.neon}aa`,
                  background: `${C.bgDeep}e8`,
                  boxShadow: glow(C.neon, 0.5),
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 18,
                }}
              >
                <Icon name={it.icon} size={60} color={C.neon} />
                <span
                  style={{
                    fontFamily: F.display,
                    fontSize: 130,
                    lineHeight: 1,
                    color: C.white,
                    textShadow: textGlow(C.neon, 0.9),
                  }}
                >
                  {it.big}
                </span>
                <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>{it.label}</span>
              </div>
            </Reveal>
          ))}
        </div>
        <Chip delay={r(368.6)} accent={C.neon}>
          Code Mode · on by default
        </Chip>
      </div>
    </AbsoluteFill>
  );
};
