import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { ContextPile } from "../../shared/ContextPile";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { RoundTrips } from "../../shared/RoundTrips";
import { Phase } from "../../shared/Scene";
import { TimedCode } from "../../shared/TimedCode";
import { Highlight, Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Arrow, NodeBox, Strike } from "../components/Bits";
import { off, rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const RES = "yt-video-55";

/**
 * Classic tool calling as a sequence diagram, with the model's context next
 * to it: every return arrow drops one more result card into the window, so
 * "every intermediate result flows through the model" is something the pile
 * shows rather than something the screen says.
 */
export const RoundTrip: SceneComponent = ({ start }) => {
  const r = rel(start);
  const every = off(2.1);
  const first = r(75.33);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 140, top: 90 }}>
        <Kicker delay={r(72.67)} accent={C.qwen}>
          classic tool calling
        </Kicker>
      </div>
      <div style={{ position: "absolute", left: 120, top: 190 }}>
        <RoundTrips
          left={{ label: "Model", icon: "cpu" }}
          right={{ label: "Tools", sub: "MCP", icon: "server" }}
          mode="sequential"
          trips={4}
          at={first}
          every={every}
          width={1000}
          height={780}
          accent={C.qwen}
          delay={r(72.9)}
        />
      </div>
      <div style={{ position: "absolute", right: 140, top: 150 }}>
        <ContextPile
          label="model context"
          items={["result 1", "result 2", "result 3", "result 4"]}
          count={4}
          dropAt={first + every + 8}
          dropEvery={every * 2}
          cardColor={C.teal}
          cardHeight={120}
          task="your task"
          delay={r(73.4)}
          width={560}
          height={780}
        />
        <div style={{ height: 22 }} />
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Chip delay={r(86.6)} accent={C.qwen}>
            every result, through the model
          </Chip>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The same job written as a script, typed line by line as the narration names
 * each step, with the batched sequence diagram beside it firing once — one
 * script across, the calls as ticks on the far side, one answer back.
 */
export const AsAScript: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, top: 110 }}>
        <Kicker delay={r(92.7)}>the same job, as a script</Kicker>
      </div>
      <div style={{ position: "absolute", left: 110, top: 220 }}>
        <TimedCode
          title="script.js"
          width={980}
          size={30}
          delay={r(92.9)}
          settleAt={r(101.0)}
          lines={[
            { text: 'const issues = await tracker.search("bug")', at: r(94.61) },
            { text: "const owners = await Promise.all(", at: r(95.45) },
            { text: "issues.map((i) => db.lookup(i.author))", indent: 1, at: r(97.41) },
            { text: ")", at: r(98.6) },
            { text: "return summarize(owners)", at: r(99.45) },
          ]}
        />
      </div>
      <div style={{ position: "absolute", right: 110, top: 200 }}>
        <RoundTrips
          left={{ label: "Model", icon: "cpu" }}
          right={{ label: "Tools", sub: "MCP", icon: "server" }}
          mode="batched"
          trips={5}
          at={r(101.33)}
          every={14}
          width={680}
          height={720}
          delay={r(93.2)}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The package: an MCP server and an OpenAPI endpoint go in, plain functions
 * come out, and the box in the middle is a small JavaScript interpreter — the
 * JavaScript mark lands on the word.
 */
export const CodeModePackage: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const box = interpolate(frame, [r(105.0), r(105.6)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 80 }}>
        <Title delay={r(103.75)} size={104} accent={C.neon}>
          <span style={{ textShadow: textGlow(C.neon, 0.8) }}>Code Mode</span>
        </Title>

        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 34, width: 380 }}>
            <NodeBox label="MCP server" icon="server" accent={C.teal} delay={r(110.6)} width={380} />
            <NodeBox label="OpenAPI" sub="any HTTP endpoint" icon="globe" accent={C.teal} delay={r(111.9)} width={380} />
          </div>
          <Arrow length={90} at={r(112.6)} color={C.teal} />

          <div
            style={{
              width: 500,
              padding: "34px 36px",
              boxSizing: "border-box",
              borderRadius: 20,
              background: `${C.bgDeep}ee`,
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.7),
              opacity: box,
              translate: `0px ${(1 - box) * 22}px`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 20,
            }}
          >
            <Logo name="javascript" dir={RES} size={96} delay={r(106.5)} />
            <span style={{ fontFamily: F.mono, fontSize: 32, color: C.neon }}>@opencode/codemode</span>
            <span style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>minimal JS interpreter</span>
          </div>

          <Arrow length={90} at={r(113.2)} color={C.neon} />
          <TimedCode
            title="functions"
            width={560}
            size={25}
            delay={r(113.0)}
            settleAt={r(116.5)}
            lines={[
              { text: "tracker.search(query)", at: r(113.4) },
              { text: "tracker.create(issue)", at: r(113.9) },
              { text: "billing.getInvoice(id)", at: r(114.5) },
              { text: "billing.listCustomers()", at: r(115.0) },
            ]}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Engine: React.FC<{ label: string; sub: string; at: number; strikeAt: number }> = ({ label, sub, at, strikeAt }) => (
  <div style={{ position: "relative" }}>
    <NodeBox label={label} sub={sub} icon="layers" accent={C.gray} delay={at} width={430} size={36} />
    <Strike at={strikeAt} thickness={7} />
  </div>
);

/**
 * Three ways to run the agent's script, and the one that was chosen. The two
 * heavier options are named and crossed out as the voice reaches them, so the
 * choice reads as a choice.
 */
export const RunsNatively: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <Kicker delay={r(118.8)}>where the script runs</Kicker>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <Engine label="Node.js VM" sub="spun up per run" at={r(120.3)} strikeAt={r(121.5)} />
          <div
            style={{
              width: 470,
              padding: "38px 40px",
              boxSizing: "border-box",
              borderRadius: 22,
              background: `${C.neon}14`,
              border: `2.5px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.9),
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
            }}
          >
            <Logo name="javascript" dir={RES} size={80} delay={r(118.9)} />
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.neon }}>codemode</span>
            <Chip delay={r(119.4)} accent={C.neon} solid>
              native
            </Chip>
          </div>
          <Engine label="QuickJS" sub="embedded engine" at={r(122.6)} strikeAt={r(123.9)} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const IDIOMS = [
  { code: "for (const i of items)", label: "loops" },
  { code: "rows.filter(isOpen)", label: "filters" },
  { code: "b(await a())", label: "one into the next" },
];

/**
 * Why code: the team's own line, the three things code does that a single
 * tool call cannot, and then the shape of the difference — a stack of
 * separate calls against one program.
 */
export const WhyCode: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(133.87)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <Title delay={r(125.6)} size={92}>
            Why code?
          </Title>
          <Reveal delay={r(127.5)} y={18}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
              <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>
                “The models <Highlight delay={r(128.6)}>love to write code</Highlight>”
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>— OpenCode team</span>
            </div>
          </Reveal>
          <div style={{ display: "flex", gap: 40 }}>
            {IDIOMS.map((d, i) => (
              <Reveal key={d.label} delay={r(130.4 + i * 0.95)} y={24}>
                <div
                  style={{
                    width: 470,
                    padding: "28px 30px",
                    boxSizing: "border-box",
                    borderRadius: 16,
                    background: `${C.bgDeep}e8`,
                    border: `1.5px solid ${C.neon}88`,
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >
                  <span style={{ fontFamily: F.mono, fontSize: 30, color: C.white, whiteSpace: "nowrap" }}>{d.code}</span>
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon }}>{d.label}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={r(133.87)} to={off(17)}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <Kicker delay={r(138.2)} accent={C.qwen}>
              one breath at a time
            </Kicker>
            <div style={{ height: 10 }} />
            {[0, 1, 2, 3, 4].map((i) => (
              <Reveal key={i} delay={r(138.4 + i * 0.3)} y={12}>
                <div
                  style={{
                    width: 520,
                    height: 76,
                    borderRadius: 12,
                    border: `1.5px solid ${C.qwen}99`,
                    background: `${C.qwen}14`,
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    padding: "0 22px",
                    boxSizing: "border-box",
                  }}
                >
                  <Icon name="chat" size={30} color={C.qwen} />
                  <span style={{ fontFamily: F.mono, fontSize: 25, color: C.qwen }}>call → wait → read</span>
                </div>
              </Reveal>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <Kicker delay={r(134.2)}>one program</Kicker>
            <div style={{ height: 10 }} />
            <TimedCode
              width={640}
              size={26}
              title="workflow.js"
              delay={r(134.3)}
              settleAt={r(137)}
              lines={[
                { text: "const all = await a()", at: r(134.5) },
                { text: "for (const x of all) {", at: r(134.9) },
                { text: "if (x.open) await b(x)", indent: 1, at: r(135.3) },
                { text: "}", at: r(135.7) },
                { text: "return c(all)", at: r(136.0) },
              ]}
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The team's full claim, with attribution, held on screen. */
export const HarderThanAny: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <QuoteBlock source="OpenCode team · 2.0 release notes" delay={r(141.4)} size={66}>
        The models love to write code and OpenCode 2.0 takes advantage of that{" "}
        <Highlight delay={r(142.6)}>more than any other coding agent.</Highlight>
      </QuoteBlock>
    </AbsoluteFill>
  );
};
