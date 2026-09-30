import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Chip } from "../../shared/Chip";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Cursor, PointerPath } from "../../shared/PointerPath";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { DotsMark } from "../components/DotsMark";
import { FailureTile } from "../components/FailureTile";
import { PageSkeleton } from "../components/PageSkeleton";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const kickerAt: React.CSSProperties = { position: "absolute", left: 120, top: 128 };
const RES = "yt-video-41";

const pill = (color: string, size = 32): React.CSSProperties => ({
  display: "flex",
  alignItems: "center",
  gap: size * 0.4,
  padding: `${size * 0.3}px ${size * 0.8}px`,
  borderRadius: 999,
  border: `2px solid ${color}`,
  background: `${color}14`,
  fontFamily: F.mono,
  fontSize: size,
  color,
  whiteSpace: "nowrap",
});

const VENDORS = ["anthropic/", "google/", "openai/", "qwen/", "mistralai/", "deepseek/"];

/**
 * The model, demoted on purpose: the orb steps aside, OpenRouter takes the
 * frame, and a vendor list scrolls under a single flag.
 */
export const AnyModel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const aside = interpolate(frame, [r(301.1), r(302.1)], [0, 1], { ...clamp, easing: EASE_IO });
  const pickAt = r(304.8);
  const active = Math.max(0, Math.min(VENDORS.length - 1, Math.floor((frame - pickAt) / 10)));
  const picking = frame >= pickAt;

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 960 - 130,
          top: 540 - 170,
          translate: `${aside * -560}px 0px`,
          opacity: 1 - aside * 0.45,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 26,
        }}
      >
        <Reveal delay={r(300.3)}>
          <VoiceOrb size={260} accent={C.teal} />
        </Reveal>
        <Reveal delay={r(300.5)}>
          <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>model</span>
        </Reveal>
      </div>

      <div
        style={{
          position: "absolute",
          left: 820,
          top: 200,
          display: "flex",
          flexDirection: "column",
          gap: 40,
        }}
      >
        <Reveal delay={r(302.9)} y={20}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <Logo name="openrouter" dir={RES} size={110} />
            <span style={{ fontFamily: F.bold, fontSize: 84, color: C.white }}>OpenRouter</span>
          </div>
        </Reveal>
        <Reveal delay={r(303.6)} y={20}>
          <div
            style={{
              width: 900,
              borderRadius: 26,
              padding: "26px 34px",
              background: `${C.bgDeep}F2`,
              border: `2px solid ${C.teal}88`,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {VENDORS.map((v, i) => {
              const on = picking && i === active;
              return (
                <div
                  key={v}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 18,
                    padding: "8px 20px",
                    borderRadius: 14,
                    fontFamily: F.mono,
                    fontSize: 38,
                    color: on ? C.neon : C.gray,
                    background: on ? `${C.neon}14` : "transparent",
                    border: `2px solid ${on ? C.neon : "transparent"}`,
                  }}
                >
                  <Icon name={on ? "check" : "sparkle"} size={32} color={on ? C.neon : `${C.gray}88`} />
                  {v}
                  <span style={{ color: `${C.gray}66` }}>model</span>
                </div>
              );
            })}
          </div>
        </Reveal>
        <Reveal delay={pickAt - 6} y={14}>
          <div style={{ ...pill(C.neon, 34), alignSelf: "flex-start" }}>
            <Icon name="repeat" size={34} color={C.neon} />1 flag
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const STEPS: { n: string; icon?: IconName; logo?: string; label: string; at: number }[] = [
  { n: "01", icon: "terminal", label: "one command", at: 307.5 },
  { n: "02", logo: "openrouter", label: "your key", at: 309.9 },
  { n: "03", icon: "link", label: "localhost", at: 311.8 },
  { n: "04", icon: "layers", label: "chat | browser", at: 313.4 },
];

/**
 * Launch in four beats, then the running app: the conversation on the left,
 * the live browser on the right with the pointer drifting across it while
 * the model thinks.
 */
export const LaunchIt: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const think = frame >= r(322.4);
  const dot = (i: number) => 0.3 + 0.7 * Math.max(0, Math.sin((frame - i * 6) / 6));

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(314.5)}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          {STEPS.map((s, i) => (
            <React.Fragment key={s.n}>
              <Reveal delay={r(s.at)} y={30}>
                <div
                  style={{
                    width: 360,
                    height: 400,
                    borderRadius: 30,
                    padding: 34,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
                    border: `2px solid ${C.neon}66`,
                  }}
                >
                  <span style={{ fontFamily: F.mono, fontSize: 34, color: C.teal }}>{s.n}</span>
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    {s.logo ? (
                      <Logo name={s.logo} dir={RES} size={130} />
                    ) : s.icon ? (
                      <Icon name={s.icon} size={130} color={C.neon} />
                    ) : null}
                  </div>
                  <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white, textAlign: "center" }}>{s.label}</span>
                </div>
              </Reveal>
              {i < STEPS.length - 1 ? (
                <Reveal delay={r(STEPS[i + 1].at) - 6} x={-10} y={0}>
                  <span style={{ fontFamily: F.display, fontSize: 60, color: C.teal }}>›</span>
                </Reveal>
              ) : null}
            </React.Fragment>
          ))}
        </div>
      </Phase>

      <Phase from={r(314.5)} to={D + 10}>
        <AppWindow url="localhost" width={1700} height={820} delay={r(314.5)}>
          <div style={{ position: "absolute", inset: 0, display: "flex" }}>
            <div
              style={{
                width: 560,
                padding: 34,
                display: "flex",
                flexDirection: "column",
                gap: 26,
                borderRight: `1px solid ${C.panel}`,
                background: `${C.bgDeep}AA`,
              }}
            >
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>conversation</span>
              <div
                style={{
                  alignSelf: "flex-end",
                  width: 380,
                  padding: 22,
                  borderRadius: 20,
                  background: `${C.teal}44`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div style={{ height: 14, width: "90%", borderRadius: 7, background: `${C.white}AA` }} />
                <div style={{ height: 14, width: "70%", borderRadius: 7, background: `${C.white}88` }} />
              </div>
              <div
                style={{
                  width: 420,
                  padding: 22,
                  borderRadius: 20,
                  background: C.panel,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div style={{ height: 14, width: "95%", borderRadius: 7, background: `${C.gray}88` }} />
                <div style={{ height: 14, width: "80%", borderRadius: 7, background: `${C.gray}66` }} />
                <div style={{ height: 14, width: "60%", borderRadius: 7, background: `${C.gray}55` }} />
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  padding: "18px 24px",
                  borderRadius: 20,
                  alignSelf: "flex-start",
                  border: `2px solid ${C.neon}66`,
                  opacity: think ? 1 : 0,
                }}
              >
                <Icon name="sparkle" size={34} color={C.neon} />
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ width: 16, height: 16, borderRadius: 8, background: C.neon, opacity: dot(i) }} />
                ))}
              </div>
            </div>
            <div style={{ flex: 1, position: "relative" }}>
              <span
                style={{
                  position: "absolute",
                  left: 34,
                  top: 30,
                  fontFamily: F.mono,
                  fontSize: 26,
                  color: C.neon,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span style={{ width: 12, height: 12, borderRadius: 6, background: C.danger }} />
                live browser
              </span>
              <PageSkeleton opacity={0.5} style={{ top: 60 }} />
              <PointerPath
                from={[140, 160]}
                to={[820, 560]}
                moveAt={r(317.6)}
                travel={r(324.7) - r(317.6)}
                wobble={0.9}
                curve={0.3}
                tickEvery={6}
                pressAt={r(325.2)}
                target={{ label: "Search", width: 260, height: 86 }}
                width={1140}
                height={768}
                seed={7}
                style={{ position: "absolute", left: 0, top: 0 }}
              />
            </div>
          </div>
        </AppWindow>
      </Phase>
    </AbsoluteFill>
  );
};

const DAYS = [12, 13, 14, 15, 16];

/**
 * The project's example task as a prompt card: the trip as chips, the five
 * dates as cells waiting for a fare, and the prompt's last line quoted.
 */
export const StressTest: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const scan = interpolate(frame, [r(335.2), r(338.6)], [0, DAYS.length], clamp);

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(326.6)}>The example task</Kicker>
      </div>
      <Reveal delay={r(326.8)} style={{ position: "absolute", left: 140, top: 200 }}>
        <div
          style={{
            width: 1640,
            padding: "40px 50px",
            borderRadius: 32,
            display: "flex",
            flexDirection: "column",
            gap: 40,
            background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
            border: `2px solid ${C.teal}AA`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.mono, fontSize: 30, color: C.gray }}>
              <Icon name="chat" size={36} color={C.gray} />
              prompt
            </div>
            <Chip delay={r(328.2)} size={30} accent={C.qwen}>
              stress test
            </Chip>
          </div>
          <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
            <Chip delay={r(330.4)} size={40}>
              one-way
            </Chip>
            <Chip delay={r(330.9)} size={40} solid>
              Milan → Lisbon
            </Chip>
            <Chip delay={r(332.0)} size={40}>
              economy
            </Chip>
            <Chip delay={r(332.6)} size={40}>
              1 adult
            </Chip>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 26 }}>
            {DAYS.map((d, i) => {
              const seen = scan > i + 0.5;
              return (
                <Reveal key={d} delay={r(333.8) + i * 4} y={20}>
                  <div
                    style={{
                      width: 220,
                      height: 210,
                      borderRadius: 22,
                      padding: 22,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      background: C.bgDeep,
                      border: `2px solid ${seen ? C.neon : `${C.gray}44`}`,
                      boxShadow: seen ? glow(C.neon, 0.35) : "none",
                    }}
                  >
                    <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>{d}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Icon name="dollar" size={30} color={seen ? C.neon : C.gray} />
                      <div
                        style={{
                          height: 16,
                          flex: 1,
                          borderRadius: 8,
                          background: seen ? `${C.neon}66` : `${C.gray}33`,
                        }}
                      />
                    </div>
                  </div>
                </Reveal>
              );
            })}
            <Reveal delay={r(334.4)} x={20} y={0}>
              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginLeft: 20 }}>
                <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>next month</span>
                <span style={{ fontFamily: F.mono, fontSize: 30, color: C.neon }}>cheapest / day</span>
                <Reveal delay={r(339.2)} y={10}>
                  <span style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>none → say so</span>
                </Reveal>
              </div>
            </Reveal>
          </div>
          <Reveal delay={r(342.0)} y={20}>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 30,
                paddingTop: 26,
                borderTop: `1px solid ${C.panel}`,
              }}
            >
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 76,
                  color: C.neon,
                  textShadow: textGlow(C.neon, 0.6),
                }}
              >
                “Do not guess a number.”
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>— dots example prompt</span>
            </div>
          </Reveal>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const FAILS: {
  icon: IconName;
  label: string;
  kind: "load" | "challenge" | "login" | "miss";
  lit?: number;
}[] = [
  { icon: "globe", label: "Page won't load", kind: "load", lit: 348.14 },
  { icon: "shield", label: "Challenge", kind: "challenge", lit: 349.78 },
  { icon: "lock", label: "Login expired", kind: "login" },
  { icon: "target", label: "Click missed", kind: "miss", lit: 350.52 },
];

/** Callback to act 1: the same four tiles, and the three this task can hit light up. */
export const EveryFailure: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={kickerAt}>
        <Kicker delay={r(345.2)} accent={C.danger}>
          One task, every failure
        </Kicker>
      </div>
      <div style={{ display: "flex", gap: 30, marginTop: 40 }}>
        {FAILS.map((f, i) => (
          <FailureTile
            key={f.label}
            icon={f.icon}
            label={f.label}
            kind={f.kind}
            at={r(345.4) + i * 5}
            lit={f.lit === undefined ? undefined : r(f.lit)}
            dim={f.lit === undefined}
            width={380}
            style={{ height: 400 }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

const CLIENTS: { logo?: string; icon?: IconName; label: string; at: number }[] = [
  { logo: "claude", label: "Claude Code", at: 356.4 },
  { icon: "terminal", label: "Codex", at: 357.4 },
  { logo: "googlegemini", label: "Gemini CLI", at: 358.1 },
  { icon: "link", label: "any MCP client", at: 359.2 },
];

/**
 * No interface needed: the app window dims away, the browser becomes an MCP
 * server, and the clients plug into it in a row — logos above their names.
 */
export const McpServer: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const dim = interpolate(frame, [r(352.8), r(353.4)], [0, 1], clamp);
  const server = interpolate(frame, [r(354.8), r(354.8) + 12], [0, 1], { ...clamp, easing: EASE });
  const hub = { x: 960, y: 470 };
  const cx = (i: number) => 165 + 180 + i * 410;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(353.84)}>
        <div style={{ position: "relative" }}>
          <AppWindow url="localhost" width={1200} height={620} dim={dim * 0.7}>
            <div style={{ position: "absolute", inset: 0, display: "flex" }}>
              <div style={{ width: 380, background: `${C.bgDeep}AA`, borderRight: `1px solid ${C.panel}` }} />
              <div style={{ flex: 1, position: "relative" }}>
                <PageSkeleton opacity={0.5} />
              </div>
            </div>
          </AppWindow>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              translate: "-50% -50%",
              ...pill(C.gray, 44),
              background: C.bgDeep,
              opacity: dim,
            }}
          >
            interface · optional
          </div>
        </div>
      </Phase>

      <Phase from={r(353.84)} to={D + 10}>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          {CLIENTS.map((c, i) => {
            const wire = interpolate(frame, [r(c.at) - 4, r(c.at) + 12], [0, 1], { ...clamp, easing: EASE });
            const x = cx(i);
            const d = `M ${hub.x} ${hub.y} C ${hub.x} ${hub.y + 90}, ${x} ${hub.y + 60}, ${x} 640`;
            const pulse = ((frame - r(c.at)) / 36) % 1;
            return (
              <g key={c.label} opacity={wire}>
                <path d={d} fill="none" stroke={C.teal} strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - wire} />
                {wire >= 1 ? (
                  <path
                    d={d}
                    fill="none"
                    stroke={C.neon}
                    strokeWidth={6}
                    pathLength={1}
                    strokeDasharray="0.06 0.94"
                    strokeDashoffset={-(1 - pulse)}
                    strokeLinecap="round"
                  />
                ) : null}
              </g>
            );
          })}
        </svg>
        <Reveal delay={r(353.9)} style={{ position: "absolute", left: hub.x - 380, top: 170 }}>
          <div
            style={{
              width: 760,
              height: 300,
              borderRadius: 32,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 26,
              background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.3 + server * 0.4),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              <DotsMark size={100} />
              <span style={{ fontFamily: F.bold, fontSize: 56, color: C.gray }}>browser</span>
            </div>
            <div style={{ ...pill(C.neon, 40), opacity: server, translate: `0px ${(1 - server) * 14}px` }}>
              <Icon name="server" size={40} color={C.neon} />
              MCP server
            </div>
          </div>
        </Reveal>
        {CLIENTS.map((c, i) => (
          <Reveal key={c.label} delay={r(c.at)} y={24} style={{ position: "absolute", left: cx(i) - 180, top: 640 }}>
            <div
              style={{
                width: 360,
                height: 280,
                borderRadius: 28,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 26,
                background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
                border: `2px solid ${C.teal}88`,
              }}
            >
              {c.logo ? <Logo name={c.logo} dir={RES} size={110} /> : c.icon ? <Icon name={c.icon} size={110} color={C.neon} /> : null}
              <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{c.label}</span>
            </div>
          </Reveal>
        ))}
      </Phase>
    </AbsoluteFill>
  );
};

const ORBS = [C.teal, C.qwen, C.ai, C.minimax];
const RANKS = [
  [3, 1, 4, 2],
  [1, 3, 2, 4],
  [2, 4, 1, 3],
  [4, 2, 3, 1],
];

/**
 * The close. Licence chips; then the model leaderboard that never settles;
 * then the one picture the film has been building: the website's line of
 * contact stops at the browser, lands on the pointer, and never reaches the
 * model behind it.
 */
export const MeetsTheHands: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const shuffle = RANKS[Math.max(0, Math.floor((frame - r(365.6)) / 18)) % RANKS.length];
  const cut = interpolate(frame, [r(368.9), r(368.9) + 12], [0, 1], clamp);
  const meets = interpolate(frame, [r(370.8), r(370.8) + 14], [0, 1], { ...clamp, easing: EASE });
  const hands = interpolate(frame, [r(372.1), r(372.1) + 10], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(365.42)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
          <DotsMark size={200} delay={r(362.8)} />
          <div style={{ display: "flex", gap: 26 }}>
            <Chip delay={r(363.1)} size={44}>
              open source
            </Chip>
            <Chip delay={r(363.8)} size={44} solid>
              MIT license
            </Chip>
          </div>
        </div>
      </Phase>

      <Phase from={r(365.42)} to={r(368.54)}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 90 }}>
          {ORBS.map((c, i) => {
            const rank = shuffle[i];
            return (
              <Reveal key={c} delay={r(365.5) + i * 4} y={24}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
                  <span
                    style={{
                      fontFamily: F.bold,
                      fontSize: 54,
                      color: rank === 1 ? C.neon : C.gray,
                      opacity: rank === 1 ? 1 : 0.6,
                    }}
                  >
                    #{rank}
                  </span>
                  <VoiceOrb size={200} accent={c} />
                  <div
                    style={{
                      width: 200,
                      height: 30 + (5 - rank) * 50,
                      borderRadius: 14,
                      background: `${c}55`,
                      border: `2px solid ${c}`,
                    }}
                  />
                </div>
              </Reveal>
            );
          })}
        </div>
      </Phase>

      <Phase from={r(368.54)} to={D + 10}>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          <path
            d="M 1480 600 C 1200 860, 700 860, 420 640"
            fill="none"
            stroke={C.gray}
            strokeWidth={3}
            strokeDasharray="8 14"
            opacity={0.55}
          />
          <g opacity={cut} transform="translate(950 800)">
            <circle r={32} fill={C.bgDeep} stroke={C.danger} strokeWidth={4} />
            <path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke={C.danger} strokeWidth={5} strokeLinecap="round" />
          </g>
          <line
            x1={1440}
            y1={500}
            x2={1440 - 300 * meets}
            y2={500}
            stroke={C.neon}
            strokeWidth={5}
            opacity={meets}
            style={{ filter: `drop-shadow(0 0 10px ${C.neon})` }}
          />
        </svg>

        <Reveal delay={r(368.6)} style={{ position: "absolute", left: 200, top: 380 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: 0.5 }}>
            <VoiceOrb size={200} accent={C.gray} speed={0.3} />
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.gray }}>model</span>
          </div>
        </Reveal>

        <Reveal delay={r(368.8)} style={{ position: "absolute", left: 700, top: 310 }}>
          <div
            style={{
              position: "relative",
              width: 440,
              height: 380,
              borderRadius: 32,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 24,
              background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
              border: `2px solid ${meets > 0.5 ? C.neon : `${C.neon}55`}`,
              boxShadow: glow(C.neon, meets * 0.7),
            }}
          >
            <Icon name="globe" size={120} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 54, color: C.white }}>browser</span>
            <div
              style={{
                position: "absolute",
                right: -40,
                top: 150,
                opacity: hands,
                translate: `${(1 - hands) * 30}px 0px`,
                filter: `drop-shadow(0 0 ${18 * hands}px ${C.neon})`,
              }}
            >
              <Cursor size={110} color={C.neon} />
            </div>
          </div>
        </Reveal>

        <Reveal delay={r(368.7)} x={30} y={0} style={{ position: "absolute", left: 1440, top: 340 }}>
          <div
            style={{
              width: 330,
              height: 320,
              borderRadius: 30,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 22,
              background: `${C.bgDeep}EE`,
              border: `2px solid ${C.gray}66`,
            }}
          >
            <Icon name="eye" size={110} color={C.white} />
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>website</span>
          </div>
        </Reveal>
      </Phase>
    </AbsoluteFill>
  );
};
