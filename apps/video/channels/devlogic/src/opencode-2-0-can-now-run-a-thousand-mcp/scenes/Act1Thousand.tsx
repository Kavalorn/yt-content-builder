import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { ContextPile } from "../../shared/ContextPile";
import { FlowChain } from "../../shared/FlowChain";
import { Icon, type IconName } from "../../shared/Icons";
import { Cursor } from "../../shared/PointerPath";
import { PoolPick } from "../../shared/PoolPick";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { TimedCode } from "../../shared/TimedCode";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Arrow, Strike } from "../components/Bits";
import { off, rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Tool names the classic setup loads up front. Illustrative, generic. */
export const TOOL_NAMES = [
  "create_issue",
  "list_issues",
  "update_issue",
  "add_comment",
  "query",
  "list_tables",
  "describe_table",
  "search_docs",
  "get_page",
  "navigate",
  "click",
  "screenshot",
  "list_events",
  "create_event",
  "send_message",
  "list_channels",
];

/** The handful of servers the act keeps coming back to. */
export const SERVERS: { name: string; icon: IconName; tools: string[] }[] = [
  { name: "issues", icon: "file", tools: ["create_issue", "list_issues", "update_issue", "add_comment"] },
  { name: "database", icon: "server", tools: ["query", "list_tables", "describe_table"] },
  { name: "docs", icon: "layers", tools: ["search_docs", "get_page"] },
  { name: "browser", icon: "globe", tools: ["navigate", "click", "screenshot"] },
  { name: "calendar", icon: "clock", tools: ["list_events", "create_event"] },
];

/** One server tile drawn large, for the legend under the pool. */
const TileGlyph: React.FC<{ size?: number }> = ({ size = 46 }) => (
  <svg width={size} height={size}>
    <rect x={1} y={1} width={size - 2} height={size - 2} rx={5} fill={`${C.neon}26`} stroke={`${C.neon}aa`} />
    {[0, 1, 2].map((j) => (
      <rect key={j} x={7} y={12 + j * 9} width={size * 0.46} height={3} fill={`${C.neon}cc`} />
    ))}
    <circle cx={size - 9} cy={9} r={3} fill={C.neon} />
  </svg>
);

/**
 * Cold open. The number lands first, alone, because it is the whole hook;
 * then it turns into a field the viewer can see — a thousand server faces,
 * each carrying its own tools — wired up in random order, next to a context
 * window that stays empty.
 */
export const OneThousand: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const n = interpolate(frame, [r(0.5), r(1.8)], [0, 1000], { ...clamp, easing: EASE });
  const flash = interpolate(frame, [r(12.52), r(12.9), r(14)], [0, 1, 0.25], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(9.08)} fade={10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <Kicker delay={r(1.4)}>OpenCode 2.0</Kicker>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 340,
              lineHeight: 1,
              color: C.neon,
              textShadow: textGlow(C.neon, 1.3),
              fontVariantNumeric: "tabular-nums",
              opacity: interpolate(frame, [r(0.5), r(0.8)], [0, 1], clamp),
            }}
          >
            {Math.round(n).toLocaleString("en-US")}
          </div>
          <Reveal delay={r(2.4)} y={24}>
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              <span style={{ fontFamily: F.bold, fontSize: 84, color: C.white }}>MCP servers</span>
              <Arrow length={110} at={r(4.4)} color={C.gray} />
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "14px 28px",
                  borderRadius: 999,
                  border: `2px solid ${C.neon}`,
                  boxShadow: glow(C.neon, 0.5),
                  opacity: interpolate(frame, [r(4.8), r(5.2)], [0, 1], clamp),
                }}
              >
                <Icon name="cpu" size={44} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 52, color: C.neon }}>1 agent</span>
              </div>
            </div>
          </Reveal>
          <div style={{ height: 34 }} />
          <Reveal delay={r(7.6)} y={16}>
            <div style={{ position: "relative", padding: "6px 18px" }}>
              <span style={{ fontFamily: F.mono, fontSize: 48, color: C.gray }}>1,000 tools</span>
              <Strike at={r(8.0)} />
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(9.08)} to={off(17)} fade={10}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            <div style={{ height: 40 }} />
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                boxShadow: `0 0 ${60 * flash}px ${C.neon}${flash > 0.5 ? "66" : "33"}`,
                border: `1px solid ${C.neon}${flash > 0.1 ? "66" : "00"}`,
              }}
            >
              <PoolPick
                cols={40}
                rows={25}
                cell={22}
                gap={7}
                fillAt={r(9.4)}
                fillOver={r(12.4) - r(9.4)}
                counterLabel="MCP servers"
                delay={r(9.08)}
              />
            </div>
            <Reveal delay={r(10.2)} y={12}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <TileGlyph />
                <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>1 server</span>
                <div style={{ width: 30 }} />
                <div style={{ width: 26, height: 4, background: C.neon }} />
                <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>its own tools</span>
              </div>
            </Reveal>
          </div>
          <ContextPile items={["-"]} count={0} task="your task" taskAt={r(14.6)} delay={r(14.12)} width={470} height={780} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * What a tool costs before it is ever called. A handful of servers with their
 * tools listed, then one tool's definition written out — name, description,
 * input schema — and the classic setup pouring all of them into the window
 * ahead of the user's first message.
 */
export const ToolManuals: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(21.86)} style={{ right: 700, paddingLeft: 110, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Kicker delay={r(16.8)}>a handful of MCP servers</Kicker>
          <div style={{ height: 10 }} />
          {SERVERS.map((s, i) => (
            <Reveal key={s.name} delay={r(17.0 + i * 0.45)} x={-24} y={0}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  padding: "18px 24px",
                  width: 1000,
                  boxSizing: "border-box",
                  borderRadius: 14,
                  background: `${C.bgDeep}e0`,
                  border: `1px solid ${C.panel}`,
                }}
              >
                <Icon name={s.icon} size={40} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, width: 190 }}>{s.name}</span>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {s.tools.map((t) => (
                    <span
                      key={t}
                      style={{
                        fontFamily: F.mono,
                        fontSize: 21,
                        color: C.qwen,
                        padding: "6px 12px",
                        borderRadius: 8,
                        border: `1px solid ${C.qwen}66`,
                        background: `${C.qwen}12`,
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Phase>

      <Phase from={r(21.86)} to={off(16)} style={{ right: 700, paddingLeft: 110, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <Kicker delay={r(22.0)} accent={C.qwen}>
            one tool, as the model sees it
          </Kicker>
          <TimedCode
            title="tool definition"
            width={1020}
            size={29}
            accent={C.qwen}
            delay={r(22.0)}
            settleAt={r(26.2)}
            lines={[
              { text: "{", at: r(22.1) },
              { text: '"name": "create_issue",', indent: 1, at: r(22.3), note: "name" },
              { text: '"description": "Create a new issue…",', indent: 1, at: r(23.2), note: "description" },
              { text: '"inputSchema": {', indent: 1, at: r(24.3), note: "schema" },
              { text: '"title": "string",', indent: 2, at: r(24.7) },
              { text: '"body": "string",', indent: 2, at: r(25.0) },
              { text: '"labels": "string[]"', indent: 2, at: r(25.3) },
              { text: "}", indent: 1, at: r(25.6) },
              { text: "}", at: r(25.7) },
            ]}
          />
        </div>
      </Phase>

      <div style={{ position: "absolute", right: 620, top: 500 }}>
        <Arrow length={90} at={r(26.4)} color={C.qwen} />
      </div>

      <div style={{ position: "absolute", right: 110, top: 130 }}>
        <ContextPile
          items={TOOL_NAMES}
          count={14}
          dropAt={r(26.6)}
          dropEvery={6}
          task="your first message"
          taskAt={r(30.4)}
          counterLabel="definitions"
          delay={r(17.2)}
          width={500}
          height={820}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The tax, twice. First as repetition — the same definitions riding along on
 * every request — then as crowding: a few dozen servers' worth of cards
 * squeezing the user's task down to a line.
 */
export const Drowning: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const call = interpolate(frame, [r(37.4), r(37.9)], [0, 1], { ...clamp, easing: EASE });
  const pulse = 0.6 + 0.4 * Math.sin(frame / 5);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(34.46)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
          <Kicker delay={r(31.7)} accent={C.qwen}>
            every request
          </Kicker>
          <div style={{ display: "flex", gap: 40, alignItems: "flex-end" }}>
            {[0, 1, 2, 3].map((i) => (
              <Reveal key={i} delay={r(31.9 + i * 0.45)} y={30}>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 300 }}>
                  <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>request {i + 1}</span>
                  <div
                    style={{
                      height: 420,
                      borderRadius: 12,
                      border: `1.5px solid ${C.qwen}99`,
                      background: `repeating-linear-gradient(0deg, ${C.qwen}2a 0 26px, ${C.qwen}12 26px 30px)`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <span style={{ fontFamily: F.mono, fontSize: 26, color: C.qwen }}>tool definitions</span>
                  </div>
                  <div
                    style={{
                      height: 56,
                      borderRadius: 10,
                      border: `2px solid ${C.neon}`,
                      background: `${C.neon}22`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.bold,
                      fontSize: 24,
                      color: C.white,
                    }}
                  >
                    message
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={r(34.46)} to={off(12)}>
        <div style={{ position: "absolute", left: 280, top: 100 }}>
          <ContextPile
            items={TOOL_NAMES}
            from={14}
            count={56}
            dropAt={r(34.7)}
            dropEvery={4}
            task="your task"
            counterLabel="definitions"
            delay={r(34.46)}
            width={820}
            height={880}
          />
        </div>
        <div
          style={{
            position: "absolute",
            left: 1110,
            top: 948 - 36,
            display: "flex",
            alignItems: "center",
            gap: 20,
            opacity: call,
            translate: `${(1 - call) * 30}px 0px`,
          }}
        >
          <div style={{ width: 120, height: 3, background: C.neon, boxShadow: glow(C.neon, 0.6 * pulse) }} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "14px 24px",
              borderRadius: 12,
              border: `2px solid ${C.neon}`,
              background: `${C.bgDeep}ee`,
              boxShadow: glow(C.neon, 0.5 * pulse),
            }}
          >
            <Icon name="target" size={36} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>your task</span>
          </div>
        </div>
        <Reveal delay={r(35.6)} y={14} style={{ position: "absolute", left: 1170, top: 200 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <span style={{ fontFamily: F.display, fontSize: 120, lineHeight: 1, color: C.qwen, textShadow: textGlow(C.qwen, 0.8) }}>
              dozens
            </span>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>of servers, all loaded</span>
          </div>
        </Reveal>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The workaround everybody uses: a short list and a hand on the switches.
 * The cursor makes the "by hand" part literal.
 */
export const UsualAdvice: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const top = 260;
  const rowStep = 132;
  const switchX = 1478;
  const flips = [
    { row: 1, at: r(44.6) },
    { row: 3, at: r(45.3) },
    { row: 4, at: r(46.0) },
  ];
  const ys = flips.map((f) => top + f.row * rowStep + 52);
  const times = flips.map((f) => f.at - 4);
  const cy = interpolate(frame, [r(43.9), ...times], [ys[0] + 200, ...ys], { ...clamp, easing: EASE_IO });
  const cx = interpolate(frame, [r(43.9), times[0]], [switchX + 160, switchX], { ...clamp, easing: EASE_IO });
  const cursorIn = interpolate(frame, [r(43.8), r(44.1)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 360, top: 120, display: "flex", alignItems: "center", gap: 24 }}>
        <Kicker delay={r(42.0)}>the usual advice</Kicker>
        <Chip delay={r(46.3)} accent={C.qwen}>
          per job
        </Chip>
      </div>
      {SERVERS.map((s, i) => {
        const f = flips.find((x) => x.row === i);
        return (
          <div key={s.name} style={{ position: "absolute", left: 360, top: top + i * rowStep }}>
            <ToggleRow
              label={s.name}
              icon={s.icon}
              on
              flipAt={f?.at}
              onColor={C.neon}
              width={1200}
              delay={r(42.3 + i * 0.25)}
            />
          </div>
        );
      })}
      <div style={{ position: "absolute", left: cx, top: cy, opacity: cursorIn }}>
        <Cursor size={54} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The turn. The advice gets crossed out, every server arrives already in
 * Code Mode, and the pile of manuals in the context window falls away —
 * replaced by the few lines of code the agent writes for the job.
 */
export const ByDefault: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const list = [...SERVERS, { name: "tickets", icon: "check" as IconName, tools: [] }, { name: "search", icon: "eye" as IconName, tools: [] }];
  const used: Record<string, number> = { issues: r(60.0), database: r(60.8) };

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(52.38)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Kicker delay={r(48.4)}>OpenCode 2.0</Kicker>
          <Reveal delay={r(48.5)} y={20}>
            <div
              style={{
                position: "relative",
                padding: "34px 60px",
                borderRadius: 20,
                border: `1.5px solid ${C.panel}`,
                background: `${C.bgDeep}e0`,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 76, color: C.gray }}>keep the list short</span>
              <Strike at={r(49.4)} thickness={8} />
            </div>
          </Reveal>
          <Reveal delay={r(50.8)} y={20}>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 120,
                color: C.neon,
                textShadow: textGlow(C.neon, 1),
                letterSpacing: 2,
              }}
            >
              by default
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(52.38)} to={off(16)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, width: 760 }}>
            <Kicker delay={r(52.5)}>MCP servers</Kicker>
            <div style={{ height: 6 }} />
            {list.map((s, i) => {
              const at = r(52.7 + i * 0.32);
              const badge = interpolate(frame, [at + 8, at + 18], [0, 1], { ...clamp, easing: EASE });
              const u = used[s.name];
              const lit = u === undefined ? 0 : interpolate(frame, [u, u + 10], [0, 1], clamp);
              return (
                <Reveal key={s.name} delay={at} x={-26} y={0}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 18,
                      padding: "14px 22px",
                      borderRadius: 12,
                      background: lit > 0 ? `${C.neon}18` : `${C.bgDeep}e0`,
                      border: `1.5px solid ${lit > 0 ? C.neon : C.panel}`,
                      boxShadow: lit > 0 ? glow(C.neon, 0.5 * lit) : "none",
                    }}
                  >
                    <Icon name={s.icon} size={34} color={lit > 0 ? C.neon : C.gray} />
                    <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white, flex: 1 }}>{s.name}</span>
                    <span
                      style={{
                        opacity: badge,
                        fontFamily: F.mono,
                        fontSize: 21,
                        color: C.bgDeep,
                        background: C.neon,
                        padding: "6px 14px",
                        borderRadius: 999,
                      }}
                    >
                      Code Mode
                    </span>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <ContextPile
            items={TOOL_NAMES}
            from={44}
            count={44}
            task="your task"
            clearAt={r(56.6)}
            keepAt={r(59.6)}
            counterLabel="definitions"
            delay={r(52.6)}
            width={600}
            height={840}
            keep={
              <TimedCode
                width="100%"
                size={19}
                title="agent script"
                delay={r(59.6)}
                settleAt={r(63)}
                lines={[
                  { text: 'const bugs = await issues.search("crash")', at: r(59.9) },
                  { text: "const rows = await db.query(bugs)", at: r(60.7) },
                  { text: "return rows.length", at: r(61.5) },
                ]}
              />
            }
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The idea in two rows. The top row is the habit — model straight to tools —
 * and it gets crossed out; the bottom row puts code in the middle.
 */
export const WriteCode: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <Kicker delay={r(63.8)}>the idea</Kicker>

        <div style={{ position: "relative" }}>
          <FlowChain
            accent={C.qwen}
            nodeWidth={330}
            delays={[r(66.5), r(66.9)]}
            nodes={[
              { label: "Model", sub: "asks for a tool" },
              { label: "Tools", sub: "one call at a time" },
            ]}
          />
          <Strike at={r(67.9)} thickness={7} />
        </div>

        <FlowChain
          accent={C.neon}
          nodeWidth={330}
          delays={[r(68.7), r(69.2), r(70.0)]}
          nodes={[
            { label: "Model", sub: "writes it" },
            { label: "Code", sub: "runs it" },
            { label: "Tools", sub: "called by code" },
          ]}
        />

        <Title delay={r(70.4)} size={96} accent={C.neon}>
          Code Mode
        </Title>
      </div>
    </AbsoluteFill>
  );
};
