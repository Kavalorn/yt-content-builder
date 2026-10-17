import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BackgroundJobs } from "../../shared/BackgroundJobs";
import { Chip } from "../../shared/Chip";
import { HubSpokes } from "../../shared/HubSpokes";
import { Icon } from "../../shared/Icons";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { Reveal } from "../../shared/Reveal";
import { TimedCode } from "../../shared/TimedCode";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { KeyCap, NodeBox } from "../components/Bits";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The split that was always there: client and server, wired — and then the
 * wire goes cold, because only power users ever used the server on its own.
 */
export const ClientServer: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const link = interpolate(frame, [r(224.4), r(225.0)], [0, 1], { ...clamp, easing: EASE });
  const cold = interpolate(frame, [r(227.3), r(228.0)], [0, 1], clamp);
  const lineColor = cold > 0.5 ? `${C.gray}77` : C.neon;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <Kicker delay={r(223.6)}>OpenCode, from day one</Kicker>
        <div style={{ display: "flex", alignItems: "center" }}>
          <NodeBox label="client" sub="the terminal UI" icon="chat" delay={r(223.9)} width={440} size={42} />
          <svg width={360} height={60}>
            <line
              x1={0}
              y1={30}
              x2={360 * link}
              y2={30}
              stroke={lineColor}
              strokeWidth={5}
              strokeDasharray={cold > 0.5 ? "14 12" : undefined}
              style={{ filter: cold > 0.5 ? "none" : `drop-shadow(0 0 8px ${C.neon})` }}
            />
          </svg>
          <NodeBox label="server" sub="mostly unused" icon="server" delay={r(224.3)} width={440} size={42} dim={cold} />
        </div>
        <Reveal delay={r(229.0)} y={16}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "14px 28px",
              borderRadius: 999,
              border: `1.5px solid ${C.qwen}`,
              background: `${C.qwen}14`,
            }}
          >
            <Icon name="user" size={32} color={C.qwen} />
            <span style={{ fontFamily: F.mono, fontSize: 28, color: C.qwen }}>power users only</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * One background process at the centre and every client wired to it — the
 * three interfaces first, then your own scripts and scheduled jobs.
 */
export const OneProcess: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", left: 140, top: 90 }}>
        <Kicker delay={r(231.7)}>on your machine</Kicker>
      </div>
      <div style={{ marginTop: 60 }}>
        <HubSpokes
          hub={{ label: "OpenCode server", sub: "1 background process" }}
          width={1640}
          height={820}
          cardWidth={360}
          delay={r(231.8)}
          spokes={[
            { label: "Terminal UI", sub: "TUI", at: r(236.9) },
            { label: "Web", sub: "browser", at: r(238.0) },
            { label: "Desktop app", sub: "native window", at: r(239.0) },
            { label: "Your scripts", sub: "@opencode/client", tag: "auto-discovery", at: r(242.9) },
            { label: "Scheduled tasks", sub: "cron · CI", at: r(248.0) },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Reaching the service from outside its own clients: the same API from the
 * command line, the service paired with another machine, and the native apps
 * that pairing is meant for — drawn dashed, because they are not out yet.
 */
export const Reach: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const pair = interpolate(frame, [r(256.6), r(257.4)], [0, 1], { ...clamp, easing: EASE });
  const phoneIn = interpolate(frame, [r(259.9), r(260.5)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, top: 250 }}>
        <TimedCode
          title="terminal"
          width={760}
          size={32}
          delay={r(251.8)}
          settleAt={r(258.5)}
          lines={[
            { text: "$ opencode api", at: r(252.2), note: "same API" },
            { text: "$ opencode pair", at: r(255.8), note: "other machines" },
          ]}
        />
      </div>

      <div style={{ position: "absolute", left: 1000, top: 170, width: 820, height: 760 }}>
        <div style={{ position: "absolute", left: 0, top: 40 }}>
          <NodeBox label="this machine" sub="OpenCode server" icon="server" delay={r(252.0)} width={380} />
        </div>
        <div style={{ position: "absolute", left: 440, top: 40, opacity: pair }}>
          <NodeBox label="other machine" sub="paired" icon="globe" accent={C.teal} width={380} />
        </div>
        <svg width={820} height={760} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <line
            x1={380}
            y1={95}
            x2={380 + 60 * pair}
            y2={95}
            stroke={C.neon}
            strokeWidth={4}
            style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }}
          />
          <path
            d="M 190 150 C 190 330, 300 330, 300 400"
            fill="none"
            stroke={`${C.gray}aa`}
            strokeWidth={3}
            strokeDasharray="10 9"
            opacity={phoneIn}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            left: 200,
            top: 400,
            opacity: phoneIn,
            translate: `0px ${(1 - phoneIn) * 24}px`,
            display: "flex",
            alignItems: "center",
            gap: 40,
          }}
        >
          <PhoneFrame width={190} lit={0.4}>
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="link" size={56} color={C.gray} />
            </div>
          </PhoneFrame>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>native apps</span>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 24,
                color: C.qwen,
                padding: "6px 14px",
                borderRadius: 8,
                border: `1.5px dashed ${C.qwen}`,
                alignSelf: "flex-start",
              }}
            >
              in the works
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A prompt box that types its text on cue. */
const PromptBox: React.FC<{ text: string; at: number; width?: number }> = ({ text, at, width = 1640 }) => {
  const frame = useCurrentFrame();
  const n = Math.max(0, Math.floor(((frame - at) / 30) * 42));
  const shown = text.slice(0, n);
  const blink = Math.floor(frame / 15) % 2 === 0;
  return (
    <div
      style={{
        width,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "24px 30px",
        borderRadius: 16,
        background: `${C.bgDeep}ee`,
        border: `1.5px solid ${frame >= at ? C.neon : C.panel}`,
        boxShadow: frame >= at ? glow(C.neon, 0.35) : "none",
      }}
    >
      <span style={{ fontFamily: F.mono, fontSize: 32, color: C.neon }}>❯</span>
      <span style={{ fontFamily: F.mono, fontSize: 32, color: C.white, whiteSpace: "pre" }}>{shown}</span>
      {blink ? <span style={{ width: 16, height: 36, background: C.neon }} /> : null}
    </div>
  );
};

/**
 * Orchestration as lanes on a live clock: the main agent never stops; an
 * automatic subagent takes a review off its hands and rings back when done;
 * then the user asks for one by hand, on a different model, while still
 * prompting.
 */
export const Subagents: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 140, top: 100 }}>
        <Kicker delay={r(264.2)}>orchestration</Kicker>
      </div>
      <div style={{ position: "absolute", left: 140, top: 190 }}>
        <BackgroundJobs
          width={1640}
          laneHeight={108}
          startAt={r(264.4)}
          endAt={r(283)}
          delay={r(264.3)}
          lanes={[
            { label: "main agent", sub: "foreground", icon: "cpu", at: r(264.4) },
            { label: "subagent", sub: "automatic", icon: "users", at: r(266.9) },
            { label: "subagent", sub: "your call · other model", icon: "users", at: r(273.4), accent: C.qwen },
          ]}
          jobs={[
            { lane: 0, from: r(264.6), to: r(267.4), label: "edit" },
            { lane: 1, from: r(267.6), to: r(275.6), label: "review", notify: true },
            { lane: 0, from: r(267.7), to: r(271.8), label: "next task" },
            { lane: 0, from: r(272.0), to: r(276.6), label: "tests" },
            { lane: 0, from: r(276.8), to: r(290), label: "keep prompting" },
            { lane: 2, from: r(278.6), to: r(295), label: "review this code", color: C.qwen },
          ]}
        />
      </div>
      <div style={{ position: "absolute", left: 140, top: 820 }}>
        <Reveal delay={r(276.5)} y={18}>
          <PromptBox text="spawn a background subagent to review this code" at={r(276.9)} />
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Shell work leaves the foreground too: a build runs in its own lane and
 * rings when done, and a foreground job that drags gets pushed down a lane by
 * one key — without stopping.
 */
export const BackgroundShell: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 140, top: 100 }}>
        <Kicker delay={r(281.5)}>shell, in the background</Kicker>
      </div>
      <div style={{ position: "absolute", left: 140, top: 190 }}>
        <BackgroundJobs
          width={1640}
          laneHeight={108}
          startAt={r(281.6)}
          endAt={r(296.5)}
          delay={r(281.5)}
          lanes={[
            { label: "main agent", sub: "foreground", icon: "cpu" },
            { label: "shell", sub: "background", icon: "server" },
            { label: "background", sub: "pushed by hotkey", icon: "layers", at: r(291.4) },
          ]}
          jobs={[
            { lane: 0, from: r(281.8), to: r(284.6), label: "edit" },
            { lane: 1, from: r(282.2), to: r(287.0), label: "npm run build", notify: true },
            { lane: 0, from: r(284.8), to: r(287.6), label: "plan" },
            { lane: 0, from: r(287.8), to: r(296), label: "long task", detachAt: r(291.8), detachTo: 2 },
            { lane: 0, from: r(292.4), to: r(296), label: "next prompt" },
          ]}
        />
      </div>
      <div style={{ position: "absolute", left: 140, top: 820, display: "flex", alignItems: "center", gap: 26 }}>
        <Reveal delay={r(290.6)} y={14}>
          <KeyCap pressAt={r(291.6)}>hotkey</KeyCap>
        </Reveal>
        <Chip delay={r(292.0)} accent={C.neon}>
          foreground → background
        </Chip>
      </div>
    </AbsoluteFill>
  );
};
