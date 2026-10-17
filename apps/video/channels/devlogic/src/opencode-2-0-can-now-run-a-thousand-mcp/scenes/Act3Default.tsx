import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AgentTui } from "../../shared/AgentTui";
import { Chip } from "../../shared/Chip";
import { ContextPile } from "../../shared/ContextPile";
import { Icon } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { PoolPick } from "../../shared/PoolPick";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StackRebuild } from "../../shared/StackRebuild";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { TimedCode } from "../../shared/TimedCode";
import { Highlight, Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Arrow, NodeBox, Strike } from "../components/Bits";
import { off, rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** A crossed-out thing nobody has to do any more. */
const NotNeeded: React.FC<{ icon: "sliders" | "file"; label: string; at: number; strikeAt: number }> = ({
  icon,
  label,
  at,
  strikeAt,
}) => (
  <Reveal delay={at} y={16}>
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "18px 30px",
        borderRadius: 14,
        border: `1.5px dashed ${C.gray}88`,
        background: `${C.bgDeep}cc`,
      }}
    >
      <Icon name={icon} size={38} color={C.gray} />
      <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>{label}</span>
      <Strike at={strikeAt} thickness={6} angle={-3} />
    </div>
  </Reveal>
);

/**
 * "Default", as a word and then as a behaviour: a server is added and arrives
 * already in Code Mode, the switch and the config edit that would have been
 * needed are crossed out, and the server turns into callable functions.
 */
export const Default: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const underline = interpolate(frame, [r(147.6), r(148.4)], [0, 1], { ...clamp, easing: EASE });
  const badge = interpolate(frame, [r(151.4), r(151.8)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(149.71)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Reveal delay={r(146.7)} y={30}>
            <span
              style={{
                fontFamily: F.display,
                fontSize: 260,
                lineHeight: 1,
                color: C.white,
                textShadow: textGlow(C.neon, 1.2),
              }}
            >
              default
            </span>
          </Reveal>
          <div
            style={{
              marginTop: 18,
              width: 900,
              height: 10,
              borderRadius: 5,
              background: C.neon,
              boxShadow: glow(C.neon, 1),
              transform: `scaleX(${underline})`,
            }}
          />
        </div>
      </Phase>

      <Phase from={r(149.71)} to={off(17)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <Reveal delay={r(150.0)} y={24}>
              <div
                style={{
                  width: 560,
                  padding: "30px 34px",
                  boxSizing: "border-box",
                  borderRadius: 18,
                  background: `${C.bgDeep}ee`,
                  border: `2px solid ${badge > 0.5 ? C.neon : C.panel}`,
                  boxShadow: badge > 0.5 ? glow(C.neon, 0.6) : "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: 18,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <Icon name="server" size={46} color={C.neon} />
                  <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>tracker</span>
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginLeft: "auto" }}>MCP server</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: badge }}>
                  <span
                    style={{
                      fontFamily: F.mono,
                      fontSize: 24,
                      color: C.bgDeep,
                      background: C.neon,
                      padding: "6px 16px",
                      borderRadius: 999,
                    }}
                  >
                    Code Mode
                  </span>
                  <Icon name="check" size={30} color={C.neon} />
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>automatic</span>
                </div>
              </div>
            </Reveal>

            <Arrow length={110} at={r(157.9)} color={C.neon} />

            <TimedCode
              title="what the agent can call"
              width={620}
              size={28}
              delay={r(157.8)}
              settleAt={r(160.5)}
              lines={[
                { text: "tracker.search(query)", at: r(158.2) },
                { text: "tracker.create(issue)", at: r(158.7) },
                { text: "tracker.close(id)", at: r(159.2) },
              ]}
            />
          </div>

          <div style={{ display: "flex", gap: 50 }}>
            <NotNeeded icon="sliders" label="switch to flip" at={r(154.7)} strikeAt={r(155.6)} />
            <NotNeeded icon="file" label="config to rewrite" at={r(155.9)} strikeAt={r(156.8)} />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const PICKS = [
  { index: 207, label: "tickets", icon: "check" as const },
  { index: 548, label: "database", icon: "server" as const },
  { index: 833, label: "docs", icon: "file" as const },
];

/**
 * The thousand, made possible: the full pool is wired up, the context window
 * stays empty, and only the three servers this task needs light up and wire
 * into one script. Then the same three, named, stitched into that script.
 */
export const Compose: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cols = 40;
  const rows = 25;
  const cell = 20;
  const gap = 6;
  const W = cols * (cell + gap) - gap;
  const H = rows * (cell + gap) - gap;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(173.63)}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 90, marginTop: 40 }}>
          <div style={{ position: "relative", width: W, height: H + 190 }}>
            <PoolPick
              cols={cols}
              rows={rows}
              cell={cell}
              gap={gap}
              fillAt={r(162.0)}
              fillOver={36}
              counterLabel="MCP servers"
              picks={PICKS}
              pickAt={r(168.0)}
              pickEvery={8}
              dimTo={0.16}
              sink={{ x: W / 2, y: H + 100 }}
              wireAt={r(170.2)}
              delay={r(161.95)}
            />
            <div
              style={{
                position: "absolute",
                left: W / 2,
                top: H + 100,
                transform: "translateX(-50%)",
              }}
            >
              <Reveal delay={r(170.6)} y={14}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: "16px 30px",
                    borderRadius: 14,
                    border: `2px solid ${C.neon}`,
                    background: `${C.bgDeep}f0`,
                    boxShadow: glow(C.neon, 0.7),
                    whiteSpace: "nowrap",
                  }}
                >
                  <Icon name="sparkle" size={34} color={C.neon} />
                  <span style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>one script</span>
                </div>
              </Reveal>
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <ContextPile items={["-"]} count={0} task="your task" delay={r(164.3)} width={420} height={680} />
          </div>
        </div>
      </Phase>

      <Phase from={r(173.63)} to={off(20)}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
            <NodeBox label="ticket tracker" sub="MCP server" icon="check" delay={r(174.0)} width={430} />
            <NodeBox label="database" sub="MCP server" icon="server" delay={r(174.9)} width={430} />
            <NodeBox label="docs search" sub="MCP server" icon="file" delay={r(175.7)} width={430} />
          </div>
          <Arrow length={90} at={r(176.4)} color={C.neon} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 28 }}>
            <TimedCode
              title="one program"
              width={1060}
              size={29}
              delay={r(176.3)}
              settleAt={r(179.4)}
              lines={[
                { text: "const open = await tickets.list({ open: true })", at: r(176.6) },
                { text: "const rows = await db.query(open.ids)", at: r(177.3) },
                { text: "const refs = await docs.search(rows[0].topic)", at: r(178.0) },
                { text: "return { open, rows, refs }", at: r(178.7) },
              ]}
            />
            <Chip delay={r(179.7)} accent={C.neon} solid>
              1 round trip
            </Chip>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The same idea turned inward: the old API comes down and a new one goes up,
 * then the team's own verdict on the old one, kept on screen with its
 * attribution, and the users who shaped the new one.
 */
export const OwnApi: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(188.83)}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 520 }}>
            <Kicker delay={r(181.6)}>on itself</Kicker>
            <NodeBox label="OpenCode" sub="calls its own API" icon="cpu" delay={r(182.0)} width={520} size={40} />
            <Reveal delay={r(184.5)} y={14}>
              <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>API · rebuilt from scratch</span>
            </Reveal>
          </div>
          <StackRebuild
            layers={[
              { label: "sessions" },
              { label: "messages" },
              { label: "tools" },
              { label: "events" },
              { label: "config" },
            ]}
            collapseAt={r(185.2)}
            rebuildAt={r(186.4)}
            rebuildEvery={7}
            oldTag="old API"
            newTag="new API"
            width={720}
            delay={r(182.4)}
          />
        </div>
      </Phase>

      <Phase from={r(188.83)} to={off(16)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <QuoteBlock source="OpenCode team · 2.0 release notes" delay={r(188.9)} size={60} maxWidth={1560}>
            The old API grew haphazardly as we and the world collectively learned what agents are and should be.{" "}
            <Highlight delay={r(190.4)} accent={C.danger}>
              It was bad.
            </Highlight>
          </QuoteBlock>
          <Reveal delay={r(192.4)} y={18}>
            <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
              <div style={{ display: "flex", gap: 8 }}>
                {Array.from({ length: 14 }, (_, i) => (
                  <PersonGlyph key={i} size={40} color={i % 3 === 0 ? C.neon : C.teal} />
                ))}
              </div>
              <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>millions of daily users</span>
              <Arrow length={80} at={r(193.4)} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>new API</span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Housekeeping, shown where it happens: the agent's own transcript calls the
 * OpenCode API, and beside it the session card slides from the main checkout
 * into a fresh git worktree.
 */
export const Housekeeping: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const move = interpolate(frame, [r(203.2), r(204.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const wt = interpolate(frame, [r(202.4), r(202.9)], [0, 1], { ...clamp, easing: EASE });
  const top0 = 120;
  const top1 = 480;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 100, top: 150 }}>
        <AgentTui
          title="opencode"
          model="2.0"
          width={1040}
          height={760}
          size={25}
          delay={r(196.7)}
          status="session · main"
          lines={[
            { kind: "user", text: "start on the billing bug", at: r(197.4) },
            { kind: "agent", text: "New work. Moving this session to its own worktree.", at: r(199.2) },
            { kind: "tool", text: "OpenCode API  ·  move session → worktree", at: r(201.2) },
            { kind: "dim", text: "worktree ready  ../billing-bug", at: r(202.9) },
            { kind: "agent", text: "Done. Reading the billing module.", at: r(204.6) },
          ]}
        />
      </div>

      <div style={{ position: "absolute", left: 1220, top: 150, width: 600, height: 760 }}>
        <Reveal delay={r(197.6)} y={16}>
          <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>git</span>
        </Reveal>
        <svg width={600} height={760} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <path
            d={`M 70 ${top0 + 110} L 70 ${top1 + 50}`}
            stroke={C.teal}
            strokeWidth={4}
            strokeDasharray="10 8"
            opacity={wt}
          />
        </svg>
        <div style={{ position: "absolute", left: 0, top: top0, width: 560 }}>
          <NodeBox label="main" sub="your checkout" icon="layers" accent={C.teal} delay={r(197.8)} width={560} />
        </div>
        <div style={{ position: "absolute", left: 0, top: top1, width: 560, opacity: wt }}>
          <NodeBox label="billing-bug" sub="git worktree" icon="layers" accent={C.neon} width={560} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 330,
            top: interpolate(move, [0, 1], [top0 + 130, top1 + 130]),
            opacity: interpolate(frame, [r(198.4), r(198.8)], [0, 1], clamp),
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 22px",
            borderRadius: 999,
            background: `${C.neon}22`,
            border: `2px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.6),
          }}
        >
          <Icon name="chat" size={28} color={C.neon} />
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>session</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The channel's subscribe beat, pressed on the word. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(208.2)} pressAt={r(213.3)} />
    </AbsoluteFill>
  );
};

/**
 * One agent, two things it scripts — your tools on one side, itself on the
 * other — and then the open question of the machine underneath it all.
 */
export const ScriptsItself: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const q = interpolate(frame, [r(220.0), r(220.6)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <NodeBox label="your tools" sub="MCP · OpenAPI" icon="server" accent={C.teal} delay={r(216.8)} width={400} />
          <Arrow length={150} at={r(217.0)} color={C.neon} label="scripts" reverse />
          <NodeBox label="agent" icon="cpu" delay={r(216.2)} width={260} size={40} />
          <Arrow length={150} at={r(218.2)} color={C.neon} label="scripts" />
          <NodeBox label="itself" sub="OpenCode API" icon="sparkle" accent={C.teal} delay={r(218.4)} width={400} />
        </div>
        <div
          style={{
            opacity: q,
            translate: `0px ${(1 - q) * 20}px`,
            display: "flex",
            alignItems: "center",
            gap: 30,
            padding: "34px 60px",
            borderRadius: 22,
            border: `2px dashed ${C.gray}aa`,
          }}
        >
          <Icon name="server" size={80} color={C.gray} />
          <span style={{ fontFamily: F.display, fontSize: 110, color: C.neon, textShadow: textGlow(C.neon, 1) }}>?</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
