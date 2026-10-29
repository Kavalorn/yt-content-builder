import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Dial } from "../../shared/Dial";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { LangTile, Mark } from "../components/Mark";
import { ramp, Strike, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const center: React.CSSProperties = { alignItems: "center", justifyContent: "center" };

const Stamp: React.FC<{ icon: IconName; text: string; delay: number; color?: string }> = ({
  icon,
  text,
  delay,
  color = C.qwen,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, delay, 10);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "14px 26px",
        borderRadius: 12,
        border: `2px solid ${color}`,
        boxShadow: glow(color, 0.4),
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
      }}
    >
      <Icon name={icon} size={34} color={color} />
      <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
};

/**
 * Callback to the crossed-out speed gauge from the opening, then the headline
 * number it was about — 5.25 s to 292 ms — and the three conditions it was
 * measured under, stamped onto it.
 */
export const HeadlineNumber: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const no = ramp(frame, at(337.4), 10);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(341.6)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 40 }}>
          <div style={{ position: "relative" }}>
            <div style={{ opacity: 1 - no * 0.55 }}>
              <Dial mode="gauge" value={0.96} label="speed" minLabel="slow" maxLabel="fast" size={380} accent={C.white} delay={at(336.1)} />
            </div>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: no }}>
              <Icon name="cross" size={270} color={C.danger} strokeWidth={2.4} />
            </div>
          </div>
          <Kicker delay={at(338.8)}>What the hype skips</Kicker>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(341.6)} to={at(353.5)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 60 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24, width: 1500 }}>
            <Mark name="githubcopilot" size={72} delay={at(341.8)} />
            <div style={{ opacity: ramp(frame, at(342.0), 12) }}>
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>the headline number</div>
              <div style={{ fontFamily: F.mono, fontSize: 21, color: C.gray }}>client + session + one turn + teardown</div>
            </div>
          </div>
          <SpeedupBars
            width={1500}
            legend={false}
            beforeName="Node"
            afterName="Rust"
            beforeColor={C.gray}
            afterColor={C.neon}
            rows={[
              {
                label: "one reply",
                before: 5.25,
                after: 0.292,
                beforeLabel: "5.25 s",
                afterLabel: "292 ms",
                factor: "18×",
                at: at(342.6),
                collapseAt: at(344.6),
                focus: true,
              },
            ]}
          />
          <div style={{ display: "flex", gap: 30 }}>
            <Stamp icon="cpu" text="one machine" delay={at(347.6)} />
            <Stamp icon="server" text="stand-in chat server" delay={at(348.9)} />
            <Stamp icon="cross" text="no model" delay={at(350.6)} color={C.danger} />
          </div>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

const STEPS = [
  { label: "TypeScript on Node", sub: "out of process", value: 5.25, display: "5.25 s", color: C.gray, at: 353.2 },
  { label: "Rust", sub: "out of process", value: 1.33, display: "1.33 s", color: C.teal, at: 355.4 },
  { label: "Rust", sub: "in process", value: 0.292, display: "292 ms", color: C.neon, at: 357.8 },
];

/**
 * Where the drop really came from: the same benchmark at three stops. Most of
 * it is leaving Node; the rest is going in-process. Toub's own line follows.
 */
export const NotRustNode: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const W = 1050;

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(360.7)} fade={10}>
        <AbsoluteFill style={center}>
          <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
            {STEPS.map((s, i) => {
              const e = ramp(frame, at(s.at), 18);
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 30 }}>
                  <div style={{ width: 300, opacity: ramp(frame, at(s.at), 10) }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      {i === 0 ? <Mark name="nodedotjs" size={40} delay={at(355.1)} /> : <Mark name="rust" size={40} delay={at(s.at)} />}
                      <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>{s.label}</span>
                    </div>
                    <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, marginTop: 4 }}>{s.sub}</div>
                  </div>
                  <div
                    style={{
                      width: (s.value / 5.25) * W,
                      height: 64,
                      borderRadius: 8,
                      background: s.color,
                      boxShadow: i === 2 ? glow(C.neon, 0.9) : undefined,
                      transform: `scaleX(${e})`,
                      transformOrigin: "left center",
                    }}
                  />
                  <span style={{ fontFamily: F.mono, fontSize: 30, color: C.white, opacity: e }}>{s.display}</span>
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 40, marginTop: 60 }}>
            <Stamp icon="bolt" text="no Node boot per client" delay={at(355.6)} color={C.neon} />
            <Stamp icon="layers" text="one process, not two" delay={at(358.2)} color={C.neon} />
          </div>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(360.7)} to={at(367)} fade={10}>
        <AbsoluteFill style={center}>
          <QuoteBlock source="Stephen Toub · GitHub Copilot runtime port" delay={at(360.9)} size={62} maxWidth={1500}>
            I didn't set out to move to Rust, I set out to move away from Node.js and V8.
          </QuoteBlock>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

/** OpenAI's Codex CLI made the same move for the same reasons: Node was in the way. */
export const CodexToo: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Mark name="openai" size={150} delay={at(366.5)} />
          <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white, opacity: ramp(frame, at(367.0), 12) }}>Codex CLI</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: ramp(frame, at(368.6), 12) }}>
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>→</span>
            <Mark name="rust" size={60} delay={at(368.6)} />
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>native, 2025</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22, opacity: ramp(frame, at(369.8), 12) }}>
            <Mark name="nodedotjs" size={64} delay={at(369.8)} />
            <Strike at={at(371.0)}>
              <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>requires Node 22+</span>
            </Strike>
            <Tag delay={at(371.2)} color={C.danger} size={24}>
              blocker
            </Tag>
          </div>
          <Stamp icon="cross" text="no garbage collector" delay={at(372.6)} color={C.neon} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Bun's speed claim and its rebuttal side by side: +2–5 % on one card, Zig's
 * creator pointing at LTO on the next, and his counter-question — compile
 * time — left as a question mark next to Zig's own numbers.
 */
export const DisputedGain: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const slow = ramp(frame, at(388.6), 14);

  return (
    <AbsoluteFill style={{ ...center, gap: 50 }}>
      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        <Panel delay={at(375.4)} width={500} padding={36}>
          <Mark name="bun" size={72} delay={at(375.5)} />
          <div style={{ fontFamily: F.display, fontSize: 84, color: C.neon, marginTop: 20, textShadow: textGlow(C.neon, 0.6) }}>+2–5%</div>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 6 }}>Bun.serve 169.6k → 177.7k req/s</div>
        </Panel>
        <Panel delay={at(378.8)} width={540} padding={36} accent={C.qwen}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark name="zig" size={72} delay={at(378.9)} />
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>Andrew Kelley</div>
              <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>creator of Zig</div>
            </div>
          </div>
          <div style={{ fontFamily: F.display, fontSize: 84, color: C.qwen, marginTop: 20, opacity: ramp(frame, at(381.6), 12) }}>LTO</div>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 6, opacity: ramp(frame, at(382.2), 12) }}>
            link-time optimization · Zig had it
          </div>
        </Panel>
        <Panel delay={at(385.2)} width={560} padding={36}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>COMPILE TIME</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 22 }}>
            <Mark name="zig" size={48} delay={at(385.4)} />
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>16 s clean · 90 ms edit</span>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, marginTop: 6, marginLeft: 64 }}>~600k lines</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 26 }}>
            <Mark name="bun" size={48} delay={at(386.2)} />
            <span style={{ fontFamily: F.display, fontSize: 64, color: C.qwen }}>?</span>
          </div>
        </Panel>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: slow, translate: `0px ${(1 - slow) * 14}px` }}>
        <Mark name="rust" size={60} delay={at(388.6)} />
        <Icon name="clock" size={44} color={C.qwen} />
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>rustc is not quick</span>
      </div>
    </AbsoluteFill>
  );
};

const GRID = 10;

/** A crate tile: teal at rest, amber while a whole-monolith rebuild runs. */
const mixTile = (heat: number) => (heat > 0 ? `rgba(255,178,63,${0.25 + heat * 0.5})` : "rgba(15,138,131,0.55)");

/**
 * Why the loop needs fast builds, and what both teams did about it: one
 * monolith rebuilt whole on every edit, then the same code cut into ~100
 * crates where an edit rebuilds only the piece it touched.
 */
export const FastCompile: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const split = ramp(frame, at(397.2), 20);
  const edited = 46;
  const editOn = ramp(frame, at(398.6), 8);
  const rebuildAll = frame > at(393.6) && frame < at(397.0) ? 0.5 + 0.5 * Math.sin((frame - at(393.6)) / 3) ** 2 : 0;
  const tile = 46;
  const gap = 10 * split;

  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${GRID}, ${tile}px)`,
              gap,
              opacity: ramp(frame, at(391.6), 14),
            }}
          >
            {Array.from({ length: GRID * GRID }, (_, i) => {
              const hot = i === edited ? editOn : 0;
              return (
                <div
                  key={i}
                  style={{
                    width: tile,
                    height: tile,
                    borderRadius: 4 * split,
                    background: hot > 0 ? C.neon : mixTile(rebuildAll),
                    border: split > 0.05 ? `1px solid ${C.teal}88` : "none",
                    boxShadow: hot > 0 ? glow(C.neon, 1) : undefined,
                  }}
                />
              );
            })}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>
            {split < 0.5 ? "1 crate · every edit rebuilds it all" : "~100 crates · an edit rebuilds one"}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: ramp(frame, at(393.5), 12) }}>
            <Icon name="clock" size={50} color={C.white} />
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>the loop needs fast builds</span>
          </div>
          <div style={{ display: "flex", gap: 40 }}>
            <Mark name="github" size={84} delay={at(396.7)} label="GitHub" />
            <Mark name="bun" size={84} delay={at(397.2)} label="Bun" />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The oldest meme, refuted by GitHub's own regressions: every one compiled.
 * The worked example — 42 leaving as 42.0 — goes out with a green compiler
 * check and comes back rejected by the Go and C# clients.
 */
export const IfItCompiles: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const morph = ramp(frame, at(408.4), 10);
  const travel = interpolate(frame, [at(409.2), at(411.0)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(406.3)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 60 }}>
          <div style={{ opacity: ramp(frame, at(400.9), 14) }}>
            <Strike at={at(404.6)}>
              <span style={{ fontFamily: F.display, fontSize: 92, color: C.white }}>“if it compiles, it works”</span>
            </Strike>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <Mark name="github" size={72} delay={at(403.5)} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 64px)", gap: 12 }}>
              {Array.from({ length: 36 }, (_, i) => {
                const e = ramp(frame, at(403.6) + i * 1.2, 8);
                return (
                  <div
                    key={i}
                    style={{
                      height: 64,
                      borderRadius: 8,
                      border: `1.5px solid ${C.danger}88`,
                      background: "rgba(255,107,107,0.08)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: e,
                    }}
                  >
                    <Icon name="check" size={30} color={C.neon} />
                  </div>
                );
              })}
            </div>
          </div>
          <Tag delay={at(404.2)} size={24}>
            regressions · all compiled
          </Tag>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(406.3)} to={at(417)} fade={10}>
        <AbsoluteFill style={center}>
          <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
              <Mark name="rust" size={96} delay={at(406.5)} label="runtime" />
              <div style={{ display: "flex", alignItems: "center", gap: 10, opacity: ramp(frame, at(414.8), 10) }}>
                <Icon name="check" size={36} color={C.neon} />
                <span style={{ fontFamily: F.mono, fontSize: 24, color: C.neon }}>compiled</span>
              </div>
            </div>

            <div style={{ position: "relative", width: 640, height: 200 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 98, height: 3, background: `${C.gray}55` }} />
              <div
                style={{
                  position: "absolute",
                  left: 30 + travel * 250,
                  top: 50,
                  padding: "18px 26px",
                  borderRadius: 12,
                  border: `1.5px solid ${morph > 0.5 ? C.danger : C.teal}`,
                  background: C.bg,
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: C.white,
                  whiteSpace: "nowrap",
                  opacity: ramp(frame, at(406.6), 12),
                }}
              >
                {"{ \"repository_id\": "}
                <span style={{ color: morph > 0.5 ? C.danger : C.neon, fontWeight: 700 }}>{morph > 0.5 ? "42.0" : "42"}</span>
                {" }"}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
              {[
                { t: "Go", at: 412.0 },
                { t: "C#", at: 412.6 },
              ].map((c) => (
                <div key={c.t} style={{ display: "flex", alignItems: "center", gap: 20 }}>
                  {c.t === "C#" ? (
                    <Mark name="csharp" size={80} delay={at(410.2)} />
                  ) : (
                    <LangTile text={c.t} size={80} delay={at(410.2)} />
                  )}
                  <div style={{ display: "flex", alignItems: "center", gap: 8, opacity: ramp(frame, at(c.at), 8) }}>
                    <Icon name="cross" size={40} color={C.danger} />
                    <span style={{ fontFamily: F.mono, fontSize: 24, color: C.danger }}>rejected</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Tests as the oracle: Bun's TypeScript suite, indifferent to the language
 * beneath it, and GitHub's rule that puts the end-to-end tests behind a lock
 * the agent can't open. Closes on the division of labour.
 */
export const TestsDecide: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const reach = interpolate(frame, [at(426.0), at(427.4), at(428.2)], [0, 1, 0.75], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lock = ramp(frame, at(425.6), 12);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(430.3)} fade={10}>
        <AbsoluteFill style={center}>
          <Kicker delay={at(416.5)}>What caught them</Kicker>
          <div style={{ display: "flex", gap: 60, marginTop: 50 }}>
            <Panel delay={at(418.4)} width={760} height={460} padding={44}>
              <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
                <Mark name="bun" size={64} delay={at(418.5)} />
                <Mark name="typescript" size={64} delay={at(419.6)} />
                <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, opacity: ramp(frame, at(419.8), 12) }}>test suite</div>
              </div>
              <div style={{ marginTop: 44 }}>
                <StatCard
                  value={<CountUp to={1386826} delay={at(422.4)} duration={40} group />}
                  label="expect() calls that had to pass"
                  delay={at(422.4)}
                  size={84}
                  align="flex-start"
                />
              </div>
              <Tag delay={at(423.6)} size={22} style={{ marginTop: 26 }}>
                0 tests skipped or deleted
              </Tag>
            </Panel>
            <Panel delay={at(425.3)} width={760} height={460} padding={44}>
              <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
                <Mark name="github" size={64} delay={at(425.4)} />
                <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>end-to-end tests</div>
              </div>
              <div style={{ position: "relative", height: 260, marginTop: 30 }}>
                <div
                  style={{
                    position: "absolute",
                    right: 30,
                    top: 20,
                    width: 220,
                    height: 200,
                    borderRadius: 16,
                    border: `2px solid ${C.neon}`,
                    boxShadow: glow(C.neon, 0.7 * lock),
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    opacity: lock,
                  }}
                >
                  <Icon name="lock" size={80} color={C.neon} />
                  <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>permission only</span>
                </div>
                <div
                  style={{
                    position: "absolute",
                    left: 20 + reach * 300,
                    top: 90,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    opacity: ramp(frame, at(425.8), 10),
                  }}
                >
                  <Icon name="sparkle" size={44} color={C.qwen} />
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.qwen }}>agent</span>
                </div>
              </div>
            </Panel>
          </div>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(430.3)} to={at(435)} fade={8}>
        <AbsoluteFill style={center}>
          <div style={{ display: "flex", gap: 160, alignItems: "center" }}>
            {[
              { icon: <Mark name="rust" size={110} delay={at(430.4)} />, word: "narrows", sub: "compiler", at: 430.5 },
              { icon: <Icon name="check" size={110} color={C.neon} />, word: "decides", sub: "tests", at: 432.5 },
            ].map((c) => {
              const e = ramp(frame, at(c.at), 12);
              return (
                <div key={c.word} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, opacity: e, translate: `0px ${(1 - e) * 16}px` }}>
                  {c.icon}
                  <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>{c.sub}</div>
                  <div style={{ fontFamily: F.display, fontSize: 90, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>{c.word}</div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};
