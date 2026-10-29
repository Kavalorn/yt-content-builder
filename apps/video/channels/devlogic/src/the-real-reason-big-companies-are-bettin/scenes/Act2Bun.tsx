import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { CodeBlock } from "../../shared/CodeBlock";
import { CodeFlood } from "../../shared/CodeFlood";
import { GateSequence } from "../../shared/GateSequence";
import { Icon } from "../../shared/Icons";
import { LineChart } from "../../shared/LineChart";
import { Panel } from "../../shared/Panel";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { ramp, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const center: React.CSSProperties = { alignItems: "center", justifyContent: "center" };

type Step = { t: string; fill: "solid" | "hollow" | "bad" | "ghost" };

/** One memory block's life in three steps — what each bug class does to it. */
const Lifetime: React.FC<{ steps: Step[]; delay: number }> = ({ steps, delay }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      {steps.map((s, i) => {
        const e = ramp(frame, delay + i * 7, 10);
        const col = s.fill === "bad" ? C.danger : s.fill === "ghost" ? C.gray : C.neon;
        return (
          <React.Fragment key={i}>
            {i > 0 ? <div style={{ width: 18, height: 2, background: C.gray, opacity: e }} /> : null}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, opacity: e }}>
              <div
                style={{
                  width: 52,
                  height: 34,
                  borderRadius: 6,
                  border: `2px ${s.fill === "ghost" ? "dashed" : "solid"} ${col}`,
                  background: s.fill === "solid" ? `${C.neon}55` : s.fill === "bad" ? `${C.danger}66` : "transparent",
                  boxShadow: s.fill === "bad" ? glow(C.danger, 0.7) : undefined,
                }}
              />
              <div style={{ fontFamily: F.mono, fontSize: 15, color: s.fill === "bad" ? C.danger : C.gray }}>{s.t}</div>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

const BUGS: { title: string; stamp: string; at: number; steps: Step[] }[] = [
  {
    title: "heap-use-after-free in node:zlib",
    stamp: "use after free",
    at: 77.07,
    steps: [
      { t: "alloc", fill: "solid" },
      { t: "free", fill: "hollow" },
      { t: "touch", fill: "bad" },
    ],
  },
  {
    title: "double-free in the CSS parser",
    stamp: "double free",
    at: 80.61,
    steps: [
      { t: "alloc", fill: "solid" },
      { t: "free", fill: "hollow" },
      { t: "free", fill: "bad" },
    ],
  },
  {
    title: "tlsSocket.setSession() leaked an SSL_SESSION per call",
    stamp: "leak",
    at: 82.95,
    steps: [
      { t: "alloc", fill: "solid" },
      { t: "error", fill: "solid" },
      { t: "never freed", fill: "ghost" },
    ],
  },
];

/**
 * Bun's last Zig release, read as a changelog: real fixed bugs arriving one per
 * sentence, each stamped with its class and a three-step sketch of what it does
 * to a block of memory.
 */
export const BunBugs: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40, width: 330 }}>
          <Mark name="bun" size={190} delay={at(71.1)} label="Bun" />
          <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: ramp(frame, at(72.7), 12) }}>
            <Mark name="zig" size={64} delay={at(72.7)} />
            <div>
              <div style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>v1.3.14</div>
              <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>last Zig release</div>
            </div>
          </div>
        </div>

        <Panel delay={at(72.9)} width={1180} padding={44}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, marginBottom: 26 }}>
            BUG FIXES
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
            {BUGS.map((b) => {
              const e = ramp(frame, at(b.at), 12);
              const stamp = ramp(frame, at(b.at) + 10, 8);
              return (
                <div
                  key={b.stamp}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 28,
                    padding: "22px 26px",
                    borderRadius: 14,
                    background: "rgba(14,17,21,0.7)",
                    border: `1px solid ${C.panel}`,
                    opacity: e,
                    translate: `0px ${(1 - e) * 18}px`,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: F.mono, fontSize: 25, color: C.white, marginBottom: 14 }}>{b.title}</div>
                    <Lifetime steps={b.steps} delay={at(b.at) + 14} />
                  </div>
                  <div
                    style={{
                      padding: "10px 22px",
                      border: `3px solid ${C.danger}`,
                      borderRadius: 8,
                      fontFamily: F.bold,
                      fontSize: 28,
                      color: C.danger,
                      textTransform: "uppercase",
                      letterSpacing: 2,
                      rotate: "-4deg",
                      opacity: stamp,
                      boxShadow: glow(C.danger, 0.5),
                      whiteSpace: "nowrap",
                    }}
                  >
                    {b.stamp}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Defences already in place — a sanitizer on every commit, fuzzing round the
 * clock — and the bugs walking through both anyway. Then the man who had to
 * sleep on it.
 */
export const StillComing: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const who = ramp(frame, at(93.6), 14);

  return (
    <AbsoluteFill style={{ ...center, gap: 60 }}>
      <Kicker delay={at(86.2)}>Bun's defences</Kicker>
      <GateSequence
        gates={[
          { label: "AddressSanitizer", sub: "every commit", icon: "shield", pass: 0.6, at: at(86.6) },
          { label: "Fuzzilli", sub: "fuzzing 24/7", icon: "clock", pass: 0.65, at: at(88.8) },
        ]}
        crowd={46}
        flowAt={at(87.2)}
        every={4}
        travel={40}
        width={1600}
        height={400}
        accent={C.danger}
        delay={at(86.3)}
      />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 28,
          padding: "20px 36px",
          borderRadius: 18,
          border: `1px solid ${C.panel}`,
          background: "rgba(26,30,35,0.85)",
          opacity: who,
          translate: `0px ${(1 - who) * 16}px`,
        }}
      >
        <Mark name="bun" size={64} delay={at(94.5)} />
        <div>
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Jarred Sumner</div>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>created Bun</div>
        </div>
        <div style={{ width: 1, height: 60, background: C.panel, marginLeft: 10 }} />
        <Icon name="clock" size={50} color={C.danger} />
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.danger }}>crashes at night</div>
      </div>
    </AbsoluteFill>
  );
};

const OUTCOMES = [
  { bug: "use after free", result: "error[E0382]", at: 100.9 },
  { bug: "double free", result: "error[E0382]", at: 101.5 },
  { bug: "leak on error path", result: "freed on every path", at: 104.2 },
];

/**
 * The key detail, in the language itself: a scope, an early return, a value
 * used after it is gone. Rust refuses the two lines that would be bugs, and
 * the closing brace frees the buffer on every way out.
 */
export const CompileErrors: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={center}>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <CodeBlock
          title="safe Rust"
          delay={at(99.0)}
          markAt={at(100.6)}
          size={26}
          width={1040}
          lines={[
            { text: "fn handle(req: Request) -> Result<()> {" },
            { text: "let buf = Buffer::new(4096);", indent: 1 },
            { text: "parse(&req, &buf)?;", indent: 1, mark: "good", note: "early return: buf still freed" },
            { text: "drop(buf);", indent: 1 },
            { text: "buf.flush();", indent: 1, mark: "bad", note: "E0382 · borrow of moved value" },
            { text: "drop(buf);", indent: 1, mark: "bad", note: "E0382 · use of moved value" },
            { text: "}", mark: "good", note: "out of scope → freed" },
          ]}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          {OUTCOMES.map((o) => {
            const e = ramp(frame, at(o.at), 12);
            return (
              <div key={o.bug} style={{ opacity: e, translate: `${(1 - e) * 20}px 0px` }}>
                <div style={{ fontFamily: F.bold, fontSize: 26, color: C.danger, textTransform: "uppercase", letterSpacing: 1.5 }}>
                  {o.bug}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 8 }}>
                  <Icon name="check" size={30} color={C.neon} />
                  <span style={{ fontFamily: F.mono, fontSize: 26, color: C.neon }}>{o.result}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Jarred's line as a quote, then what it means at agent speed: a style guide
 * is a dashed gate that red lines walk straight through unless someone reads
 * them; the compiler is a solid one that checks every line, every time.
 */
export const FeedbackLoop: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const guide = ramp(frame, at(116.4), 14);
  const rate = ramp(frame, at(122.4), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(116.29)} fade={10}>
        <AbsoluteFill style={center}>
          <QuoteBlock source="Jarred Sumner · creator of Bun" delay={at(111.5)} size={64} maxWidth={1500}>
            Compiler errors are a better feedback loop than a style guide.
          </QuoteBlock>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(116.29)} to={at(126)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 70, paddingTop: 60 }}>
          <div style={{ position: "relative" }}>
            <CodeFlood
              lanes={4}
              flowAt={at(116.3)}
              rate={0.5}
              speed={15}
              bugShare={0.18}
              source={{ label: "model", sub: "writing", icon: "sparkle" }}
              width={1600}
              height={230}
            />
            <div
              style={{
                position: "absolute",
                left: 230 + 0.64 * 1370 - 4,
                top: -10,
                width: 8,
                height: 250,
                borderRadius: 4,
                border: `2px dashed ${C.gray}`,
                opacity: guide,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 230 + 0.64 * 1370,
                top: -70,
                translate: "-50% 0px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                opacity: guide,
                whiteSpace: "nowrap",
              }}
            >
              <Icon name="file" size={34} color={C.gray} />
              <span style={{ fontFamily: F.bold, fontSize: 30, color: C.gray }}>style guide</span>
              <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>· needs a reviewer</span>
            </div>
          </div>

          <CodeFlood
            lanes={4}
            flowAt={at(116.3)}
            rate={0.5}
            speed={15}
            bugShare={0.18}
            source={{ label: "model", sub: "writing", icon: "sparkle" }}
            gateAt={at(118.9)}
            gateLabel="compiler"
            gateSub="every line, every time"
            gateMark={<Mark name="rust" size={48} delay={at(118.9)} />}
            caughtLabel="rejected"
            width={1600}
            height={230}
          />

          <div
            style={{
              position: "absolute",
              right: 120,
              bottom: 70,
              display: "flex",
              alignItems: "baseline",
              gap: 14,
              opacity: rate,
              translate: `0px ${(1 - rate) * 14}px`,
            }}
          >
            <span style={{ fontFamily: F.display, fontSize: 64, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>
              1,300
            </span>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>lines / min at peak</span>
          </div>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

const CLAUDE_GRID = Array.from({ length: 64 }, (_, i) => i);

/**
 * The math that changed: three people's year drawn as three long bars, and
 * the rewrite that actually happened as a sliver eleven days long — run by a
 * wall of Claude instances, with the token bill next to it.
 */
export const TheMath: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const barW = 900;
  const year = ramp(frame, at(127.6), 40);
  const days = ramp(frame, at(133.2), 12);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 150px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, opacity: ramp(frame, at(125.5), 12), marginBottom: 6 }}>
          THE BUN REWRITE
        </div>
        {[0, 1, 2].map((r) => (
          <div key={r} style={{ display: "flex", alignItems: "center", gap: 30, opacity: ramp(frame, at(127.1) + r * 5, 12) }}>
            <div style={{ width: 70, display: "flex", justifyContent: "center" }}>
              <PersonGlyph size={54} color={C.white} />
            </div>
            <div style={{ display: "flex", gap: 4, width: barW }}>
              {Array.from({ length: 12 }, (_, m) => (
                <div
                  key={m}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 4,
                    background: `${C.gray}${year * 12 > m ? "66" : "14"}`,
                    border: `1px solid ${C.gray}44`,
                  }}
                />
              ))}
            </div>
            {r === 1 ? (
              <Tag delay={at(128.6)} size={30} color={C.white}>
                ≈ 1 year · by hand
              </Tag>
            ) : null}
          </div>
        ))}

        <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: 18, opacity: ramp(frame, at(131.0), 12) }}>
          <div style={{ width: 70, display: "flex", justifyContent: "center" }}>
            <Mark name="claude" size={54} delay={at(131.0)} />
          </div>
          <div style={{ width: barW, position: "relative", height: 44 }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                height: 44,
                width: (11 / 365) * barW + 6,
                borderRadius: 4,
                background: C.neon,
                boxShadow: glow(C.neon, 1.2),
                transform: `scaleX(${days})`,
                transformOrigin: "left center",
              }}
            />
          </div>
          <Tag delay={at(133.4)} size={30} color={C.neon}>
            11 days
          </Tag>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 80, marginTop: 50 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(16, 38px)", gap: 9 }}>
            {CLAUDE_GRID.map((i) => {
              const e = ramp(frame, at(131.4) + (i % 16) * 1.2 + Math.floor(i / 16) * 4, 8);
              return (
                <Img
                  key={i}
                  src={staticFile("resources/yt-video-69/logos/claude.svg")}
                  style={{ width: 38, height: 38, opacity: e, translate: `0px ${(1 - e) * 8}px` }}
                />
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 70 }}>
            <StatCard value="~64" label="Claudes at once" delay={at(132.2)} size={68} align="flex-start" />
            <StatCard value="$165K" label="in tokens" delay={at(135.4)} size={68} align="flex-start" />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The result you can measure: memory while bundling the same project over and
 * over in one process — the Zig build climbing in a straight line, the Rust
 * build flat. Ends on Claude Code quietly running on it.
 */
export const MemoryFlat: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const cc = ramp(frame, at(147.1), 14);

  return (
    <AbsoluteFill style={{ ...center, paddingTop: 30 }}>
      <div style={{ width: 1500 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 46 }}>
          <div style={{ opacity: ramp(frame, at(138.6), 12) }}>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>memory, one process</div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>same 60-module project, bundled again and again</div>
          </div>
          <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
            {[
              { name: "zig" as const, label: "v1.3.14 · Zig", col: C.danger },
              { name: "rust" as const, label: "v1.4.0 · Rust", col: C.neon },
            ].map((s, i) => (
              <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 14, opacity: ramp(frame, at(139.2) + i * 8, 12) }}>
                <Mark name={s.name} size={48} delay={at(139.2) + i * 8} />
                <div style={{ width: 28, height: 4, background: s.col, borderRadius: 2 }} />
                <span style={{ fontFamily: F.mono, fontSize: 22, color: C.white }}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
        <LineChart
          width={1300}
          height={460}
          min={0}
          max={7000}
          suffix=" MB"
          delay={at(139.6)}
          drawDuration={110}
          xLabels={["500 builds", "1,000", "1,500", "2,000 builds"]}
          series={[
            { label: "v1.3.14", color: C.danger, values: [1914, 3506, 5097, 6745] },
            { label: "v1.4.0", color: C.neon, values: [526, 586, 608, 609] },
          ]}
        />
      </div>
      <div
        style={{
          position: "absolute",
          right: 130,
          bottom: 90,
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "14px 26px",
          borderRadius: 16,
          border: `1px solid ${C.neon}66`,
          background: "rgba(26,30,35,0.9)",
          opacity: cc,
          translate: `0px ${(1 - cc) * 14}px`,
        }}
      >
        <Mark name="claude" size={52} delay={at(147.1)} />
        <div>
          <div style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>Claude Code</div>
          <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>v2.1.181+ · runs on Rust Bun</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
