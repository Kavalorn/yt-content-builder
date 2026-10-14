import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CopyDrift } from "../../shared/CopyDrift";
import { GraceDrain } from "../../shared/GraceDrain";
import { Icon, type IconName } from "../../shared/Icons";
import { PollSchedule } from "../../shared/PollSchedule";
import { ProcessList } from "../../shared/ProcessList";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Terminal } from "../../shared/Terminal";
import { ToggleRow } from "../../shared/ToggleRow";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

/** The two processes, named the way `ps` prints them. Same PIDs all film. */
const DAEMON_CMD = "codex app-server --managed-daemon";
const LOOP_CMD = "codex app-server daemon pid-update-loop";
const DAY = 30 * 3600;

const MonoTag: React.FC<{ children: React.ReactNode; color?: string; size?: number }> = ({ children, color = C.gray, size = 22 }) => (
  <div style={{ fontFamily: F.mono, fontSize: size, letterSpacing: 3, textTransform: "uppercase", color }}>{children}</div>
);

/* ── Windows closed ─────────────────────────────────────────────── */

const WINDOWS = [
  { title: "codex — ~/notes", lines: ["codex", "› summarise yesterday's diff", "• Done"] },
  { title: "codex — ~/infra", lines: ["codex", "› bump the node base image", "• Ran docker build ."] },
  { title: "codex — ~/web", lines: ["codex", "› why is the build slow?", "• Reading vite.config.ts"] },
  { title: "codex — ~/api", lines: ["codex", "› add retries to the webhook client", "• Edited src/webhooks/client.ts"] },
];
const CASCADE = [
  { x: -230, y: -180 },
  { x: -80, y: -70 },
  { x: 70, y: 40 },
  { x: 220, y: 150 },
];

/**
 * The hook. Every window goes, front to back, the clock jumps an hour, and in
 * the empty frame one thing is still awake. Nothing in the picture says
 * "daemon" yet — the viewer gets the symptom before the cause.
 */
export const WindowsClosed: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const closeAt = [r(2.3), r(1.85), r(1.4), r(0.95)];
  const open = closeAt.filter((c) => frame < c).length;

  const roll = interpolate(frame, [r(2.5), r(3.15)], [0, 60], { ...clamp, easing: EASE });
  const minutes = 2 + Math.floor(roll);
  const time = `${13 + Math.floor(minutes / 60)}:${pad(minutes % 60)}`;
  const skip = interpolate(frame, [r(3.0), r(3.3)], [0, 1], { ...clamp, easing: EASE });

  const ping = interpolate(frame, [r(3.32), r(3.6)], [0, 1], { ...clamp, easing: EASE });
  const pulse = 0.5 + 0.5 * Math.sin((frame - r(3.32)) / 5);

  return (
    <AbsoluteFill>
      {WINDOWS.map((w, i) => {
        const c = closeAt[i];
        const gone = interpolate(frame, [c, c + 9], [0, 1], { ...clamp, easing: EASE });
        if (gone >= 1) return null;
        return (
          <div
            key={w.title}
            style={{
              position: "absolute",
              left: 960 - 500 + CASCADE[i].x,
              top: 540 - 150 + CASCADE[i].y,
              opacity: 1 - gone,
              translate: `0px ${gone * 40}px`,
            }}
          >
            <Terminal
              title={w.title}
              lines={w.lines}
              delay={-20 + i * 3}
              typeAt={i === WINDOWS.length - 1 ? 0 : -400}
              cps={60}
              width={1000}
              fontSize={28}
            />
          </div>
        );
      })}

      {/* HUD: windows open, wall clock */}
      <div style={{ position: "absolute", top: 70, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 120 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <MonoTag>windows open</MonoTag>
          <div style={{ fontFamily: F.mono, fontSize: 64, color: open > 0 ? C.white : C.gray }}>{open}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <MonoTag>clock</MonoTag>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <div style={{ fontFamily: F.mono, fontSize: 64, color: C.white }}>{time}</div>
            <div style={{ fontFamily: F.mono, fontSize: 30, color: C.neon, opacity: skip, textShadow: textGlow(C.neon, 0.7) }}>+1 h</div>
          </div>
        </div>
      </div>

      {/* the one thing still awake */}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: ping }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34, translate: `0px ${(1 - ping) * 20}px` }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 30,
              padding: "34px 60px",
              borderRadius: 26,
              background: `${C.neon}12`,
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.8 + pulse * 0.8),
            }}
          >
            <div style={{ width: 30, height: 30, borderRadius: 15, background: C.neon, opacity: 0.5 + pulse * 0.5, boxShadow: glow(C.neon, 1.4) }} />
            <Icon name="download" size={64} color={C.neon} />
            <div style={{ fontFamily: F.bold, fontSize: 76, color: C.white, textShadow: textGlow(C.neon, 0.8) }}>update check</div>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>14:02:07 · codex</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ── Silent daemon ──────────────────────────────────────────────── */

const Prop: React.FC<{ k: string; v: React.ReactNode; at: number; color?: string }> = ({ k, v, at, color = C.white }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 20, opacity: e, translate: `${(1 - e) * -14}px 0px` }}>
      <div style={{ width: 170, fontFamily: F.mono, fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: C.gray }}>{k}</div>
      <div style={{ fontFamily: F.mono, fontSize: 36, color }}>{v}</div>
    </div>
  );
};

/**
 * An interactive session spawns the daemon; then the session's window goes
 * and leaves only its outline, while the daemon's card keeps ticking. The
 * card's properties are the sentence — no TTY, no window, an uptime that
 * runs past a day, and the only two things that end it.
 */
export const SilentDaemon: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const version = interpolate(frame, [r(5.8), r(6.2)], [0, 1], { ...clamp, easing: EASE });
  const termGone = interpolate(frame, [r(12.2), r(12.6)], [0, 1], { ...clamp, easing: EASE });
  const wire = interpolate(frame, [r(9.9), r(10.3)], [0, 1], { ...clamp, easing: EASE });
  const spark = interpolate(frame, [r(9.9), r(10.4)], [0, 1], clamp);
  const card = interpolate(frame, [r(10.2), r(10.6)], [0, 1], { ...clamp, easing: EASE });
  const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(frame / 5));

  const uptime =
    Math.max(0, frame - r(10.2)) / 30 +
    interpolate(frame, [r(13.6), r(16.2)], [0, DAY], { ...clamp, easing: Easing.in(Easing.quad) });
  const clock = `${pad(uptime / 3600)}:${pad((uptime % 3600) / 60)}:${pad(uptime % 60)}`;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 120,
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "14px 30px",
          borderRadius: 999,
          border: `1px solid ${C.neon}88`,
          background: `${C.neon}12`,
          opacity: version,
          translate: `0px ${(1 - version) * -12}px`,
        }}
      >
        <MonoTag color={C.gray}>Codex CLI</MonoTag>
        <div style={{ fontFamily: F.mono, fontSize: 34, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>0.157.0</div>
        <MonoTag color={C.gray}>and later</MonoTag>
      </div>

      <div style={{ display: "flex", alignItems: "center", marginTop: 60 }}>
        {/* the session, and the outline it leaves */}
        <div style={{ position: "relative", width: 760, height: 300 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 18,
              border: `2px dashed ${C.panel}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: termGone,
            }}
          >
            <MonoTag size={26}>window closed</MonoTag>
          </div>
          <div style={{ position: "absolute", inset: 0, opacity: 1 - termGone, translate: `0px ${termGone * 30}px` }}>
            <Terminal
              title="codex — interactive session"
              lines={["codex", "› refactor the login flow", "• Working"]}
              delay={r(7.9)}
              typeAt={r(8.2)}
              cps={42}
              width={760}
              fontSize={30}
            />
          </div>
        </div>

        {/* spawn wire — cut when the session goes */}
        <div style={{ position: "relative", width: 140, height: 40 }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 19,
              borderTop: `3px dashed ${C.teal}`,
              scale: `${wire} 1`,
              transformOrigin: "left center",
              opacity: 1 - termGone,
            }}
          />
          {spark > 0 && spark < 1 ? (
            <div
              style={{
                position: "absolute",
                left: spark * 128,
                top: 13,
                width: 14,
                height: 14,
                borderRadius: 7,
                background: C.neon,
                boxShadow: glow(C.neon, 1.2),
              }}
            />
          ) : null}
        </div>

        {/* the daemon */}
        <div
          style={{
            width: 820,
            boxSizing: "border-box",
            padding: "36px 42px",
            borderRadius: 22,
            background: "rgba(14,17,21,0.94)",
            border: `2px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.5),
            opacity: card,
            translate: `0px ${(1 - card) * 24}px`,
            display: "flex",
            flexDirection: "column",
            gap: 22,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="server" size={44} color={C.neon} />
            <MonoTag color={C.neon} size={24}>background daemon</MonoTag>
            <div style={{ flex: 1 }} />
            <div style={{ width: 18, height: 18, borderRadius: 9, background: C.neon, opacity: pulse, boxShadow: glow(C.neon, 1) }} />
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 32, color: C.white }}>{DAEMON_CMD}</div>
          <div style={{ height: 1, background: C.panel }} />
          <Prop k="uptime" v={clock} at={r(10.4)} color={C.neon} />
          <Prop k="tty" v="?" at={r(12.5)} />
          <Prop k="window" v="none" at={r(13.1)} />
          <Prop k="ends on" v="stop · reboot" at={r(14.9)} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── Update loop ────────────────────────────────────────────────── */

const CYCLE: { label: string; icon: IconName; at: number; color: string }[] = [
  { label: "check", icon: "globe", at: 22.9, color: C.neon },
  { label: "download", icon: "download", at: 23.95, color: C.qwen },
  { label: "restart backend", icon: "bolt", at: 24.85, color: C.qwen },
];

/**
 * The second row lands under the first in the process table, and the
 * schedule underneath is drawn to scale: a pin hugging launch, then the
 * hourly beat. The run that finds a release drives the three steps, and the
 * last one replaces the daemon row in place — its clock goes back to zero.
 */
export const UpdateLoop: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44, paddingTop: 40 }}>
      <ProcessList
        title="ps -ef | grep codex"
        width={1600}
        rows={[
          { pid: 48213, name: "daemon", cmd: DAEMON_CMD, at: -20, uptime: DAY, restartAt: r(24.95) },
          { pid: 48217, name: "updater", cmd: LOOP_CMD, at: r(16.7), uptime: DAY, accent: C.neon },
        ]}
        delay={-20}
      />

      <PollSchedule
        span={200}
        first={5}
        every={60}
        tick={10}
        startLabel="launch"
        firstLabel="+5 min"
        everyLabel="every hour"
        sweepAt={r(20.2)}
        sweepDuration={r(22.95) - r(20.2)}
        hit={3}
        hitLabel="new release"
        width={1600}
        height={290}
        delay={r(19.9)}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        {CYCLE.map((s, i) => {
          const at = r(s.at);
          const show = interpolate(frame, [r(22.6) + i * 3, r(22.6) + i * 3 + 10], [0, 1], { ...clamp, easing: EASE });
          const lit = frame >= at;
          const flash = interpolate(frame, [at, at + 16], [1, 0], clamp);
          return (
            <React.Fragment key={s.label}>
              {i > 0 ? <div style={{ fontFamily: F.mono, fontSize: 36, color: lit ? s.color : C.panel, opacity: show }}>→</div> : null}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  padding: "16px 30px",
                  borderRadius: 14,
                  border: `2px solid ${lit ? s.color : C.panel}`,
                  background: lit ? `${s.color}18` : "rgba(14,17,21,0.8)",
                  boxShadow: lit ? glow(s.color, 0.5 + flash) : "none",
                  opacity: show,
                  translate: `0px ${(1 - show) * 14}px`,
                }}
              >
                <Icon name={s.icon} size={36} color={lit ? s.color : C.gray} />
                <div style={{ fontFamily: F.bold, fontSize: 36, color: lit ? C.white : C.gray }}>{s.label}</div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ── Killed turn ────────────────────────────────────────────────── */

/**
 * A turn mid-flight, the restart's drain window opening under it, the
 * minute running out in three seconds of film, and the kill. Below it, the
 * confirmation that would have been polite — drawn as an outline, because it
 * never appears.
 */
export const KilledTurn: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ghost = interpolate(frame, [r(30.75), r(31.1)], [0, 1], { ...clamp, easing: EASE });
  const never = interpolate(frame, [r(31.1), r(31.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70, paddingTop: 50 }}>
      <GraceDrain
        task="Migrate auth to OAuth"
        sub="codex · turn in progress"
        steps={["Read 14 files", "Edited src/auth/session.ts", "Running the test suite"]}
        runAt={0}
        from={0.34}
        reach={0.71}
        drainAt={r(27.7)}
        drainOver={r(30.0) - r(27.7)}
        budget={60}
        drainLabel="backend restart"
        killLabel="SIGKILL"
        width={1440}
      />

      <div
        style={{
          position: "relative",
          width: 760,
          boxSizing: "border-box",
          padding: "30px 40px",
          borderRadius: 18,
          border: `2px dashed ${C.gray}66`,
          opacity: ghost,
          translate: `0px ${(1 - ghost) * 16}px`,
          display: "flex",
          alignItems: "center",
          gap: 28,
        }}
      >
        <div style={{ flex: 1, fontFamily: F.bold, fontSize: 36, color: `${C.gray}aa` }}>Restart Codex now?</div>
        {["Later", "Restart"].map((b) => (
          <div key={b} style={{ padding: "12px 24px", borderRadius: 10, border: `2px dashed ${C.gray}55`, fontFamily: F.bold, fontSize: 26, color: `${C.gray}88` }}>
            {b}
          </div>
        ))}
        <div
          style={{
            position: "absolute",
            right: -26,
            top: -26,
            padding: "8px 18px",
            borderRadius: 10,
            background: C.bgDeep,
            border: `2px solid ${C.danger}`,
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.danger,
            opacity: never,
            translate: `0px ${(1 - never) * -10}px`,
          }}
        >
          never shown
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── Subscribe ──────────────────────────────────────────────────── */

export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard pressAt={r(34.45)} delay={r(32.4)} />
    </AbsoluteFill>
  );
};

/* ── Own copy ───────────────────────────────────────────────────── */

/**
 * What you installed against what the daemon runs from. The copy lands
 * byte-identical, its size counts the cost of keeping a second one, and then
 * only the copy moves — the folder it lives in moves with it.
 */
export const OwnCopy: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <CopyDrift
        source={{ label: "you installed", icon: "download", sub: "npm i -g @openai/codex", path: "node_modules/@openai/codex/" }}
        copy={{ label: "daemon runs", icon: "server", sub: "a private copy", path: "~/.codex/packages/app-server-daemon/releases/{v}/" }}
        version="0.157.0"
        bumps={["0.158.0"]}
        bumpAt={r(43.0)}
        copyAt={r(37.4)}
        sameAt={r(38.7)}
        sameLabel="byte-identical"
        driftLabel="drifted"
        size="374 MB"
        sizeAt={r(40.0)}
        width={1700}
        delay={r(35.6)}
      />
    </AbsoluteFill>
  );
};

/* ── Official record ────────────────────────────────────────────── */

const NOTE_BARS = [0.62, 0.48, 0.7, null, 0.55, 0.4, 0.66];

/**
 * Two official artefacts, one after the other. The release notes: a list of
 * entries as grey bars, and the one that covered all of this, quoted in full
 * — plus the config reference count the voice does not mention. Then the
 * stop command, and a process table that disagrees with it.
 */
export const OfficialRecord: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const quote = interpolate(frame, [r(45.9), r(46.3)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(48.78) + 4}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          <div
            style={{
              width: 1560,
              boxSizing: "border-box",
              padding: "40px 50px",
              borderRadius: 22,
              background: "rgba(14,17,21,0.92)",
              border: `1px solid ${C.panel}`,
              boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
            }}
          >
            <Reveal delay={r(45.5)} y={14}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginBottom: 30 }}>
                <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>Codex CLI 0.157.0</div>
                <MonoTag>release notes</MonoTag>
              </div>
            </Reveal>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {NOTE_BARS.map((w, i) =>
                w === null ? (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      gap: 22,
                      padding: "22px 28px",
                      borderRadius: 12,
                      borderLeft: `5px solid ${C.neon}`,
                      background: `${C.neon}12`,
                      boxShadow: glow(C.neon, quote * 0.5),
                      opacity: quote,
                      translate: `0px ${(1 - quote) * 12}px`,
                    }}
                  >
                    <div style={{ fontFamily: F.regular, fontSize: 38, lineHeight: 1.4, color: C.white }}>
                      “Enabled automatic background-server startup for eligible interactive sessions, with recovery
                      choices when server settings are incompatible.”
                    </div>
                  </div>
                ) : (
                  <Reveal key={i} delay={r(45.55) + i * 2} y={8}>
                    <div style={{ display: "flex", alignItems: "center", gap: 18, paddingLeft: 33 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 5, background: C.teal }} />
                      <div style={{ height: 16, width: `${w * 100}%`, borderRadius: 8, background: C.panel }} />
                    </div>
                  </Reveal>
                ),
              )}
            </div>
          </div>
          <Reveal delay={r(47.2)} y={10}>
            <div style={{ display: "flex", alignItems: "center", gap: 22, fontFamily: F.mono, fontSize: 28, color: C.gray }}>
              <span>config reference</span>
              <span style={{ color: C.white }}>daemon_auto_start</span>
              <span style={{ color: C.qwen, padding: "6px 16px", border: `1px solid ${C.qwen}`, borderRadius: 8 }}>0 entries</span>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(48.78)} to={r(51.88) + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Terminal title="terminal" lines={["codex app-server daemon stop"]} delay={r(48.8)} typeAt={r(49.0)} cps={40} width={1600} fontSize={36} />
          <ProcessList
            title="ps -ef | grep codex"
            width={1600}
            delay={r(49.5)}
            rows={[
              { pid: 51902, name: "daemon", cmd: DAEMON_CMD, at: r(49.6), uptime: 2 * 3600 + 14 * 60, stopAt: r(50.1) },
              {
                pid: 48217,
                name: "updater",
                cmd: LOOP_CMD,
                at: r(49.75),
                uptime: DAY + 3 * 3600,
                note: "still running · 70 s after stop",
                noteAt: r(50.8),
              },
            ]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/* ── One flag ───────────────────────────────────────────────────── */

const EFFECTS: { label: string; icon: IconName; at: number; color: string }[] = [
  { label: "daemon", icon: "server", at: 52.7, color: C.neon },
  { label: "hourly updater", icon: "clock", at: 53.15, color: C.neon },
  { label: "killed turns", icon: "cross", at: 53.6, color: C.danger },
];

const FIX: { cmd: string; sub?: string; at: number }[] = [
  { cmd: "daemon_auto_start = false", sub: "config.toml · or codex features disable daemon_auto_start", at: 56.1 },
  { cmd: "codex app-server daemon stop", at: 57.05 },
  { cmd: "kill <pid>", sub: LOOP_CMD, at: 58.05 },
];

const FixStep: React.FC<{ n: number; cmd: string; sub?: string; at: number; doneAt: number }> = ({ n, cmd, sub, at, doneAt }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  const done = frame >= doneAt;
  const flash = interpolate(frame, [doneAt, doneAt + 16], [1, 0], clamp);
  return (
    <div
      style={{
        width: 1440,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 30,
        padding: "22px 34px",
        borderRadius: 18,
        background: "rgba(14,17,21,0.9)",
        border: `2px solid ${done ? `${C.neon}88` : C.panel}`,
        boxShadow: done ? glow(C.neon, 0.3 + flash) : "none",
        opacity: e,
        translate: `0px ${(1 - e) * 16}px`,
      }}
    >
      <div
        style={{
          width: 58,
          height: 58,
          borderRadius: 29,
          border: `2px solid ${C.neon}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.bold,
          fontSize: 30,
          color: C.neon,
          flexShrink: 0,
        }}
      >
        {n}
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontFamily: F.mono, fontSize: 38, color: C.white }}>{cmd}</div>
        {sub ? <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{sub}</div> : null}
      </div>
      <div style={{ opacity: done ? 1 : 0 }}>
        <Icon name="check" size={48} color={C.neon} />
      </div>
    </div>
  );
};

/**
 * The root cause as one settings row, on by default, with everything the
 * film showed hanging off it. Then the fix in its real order: the flag goes
 * off first (so the next session does not bring it all back), the daemon is
 * stopped, and the updater — which the stop command misses — is killed.
 */
export const OneFlag: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stem = interpolate(frame, [r(52.5), r(52.8)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 170 }}>
      <ToggleRow
        label={<span style={{ fontFamily: F.mono }}>daemon_auto_start</span>}
        sub="default · since 0.157.0"
        icon="sliders"
        flipAt={r(56.4)}
        onColor={C.danger}
        width={1440}
        delay={r(52.0)}
      />

      <div style={{ position: "relative", width: 1440, flex: 1 }}>
        <Phase from={0} to={r(56.02) + 4} style={{ justifyContent: "flex-start", paddingTop: 0 }}>
          <div style={{ width: 4, height: 70 * stem, background: `${C.danger}88` }} />
          <div style={{ display: "flex", gap: 40 }}>
            {EFFECTS.map((e) => {
              const show = interpolate(frame, [r(e.at), r(e.at) + 10], [0, 1], { ...clamp, easing: EASE });
              return (
                <div
                  key={e.label}
                  style={{
                    width: 420,
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    gap: 22,
                    padding: "30px 34px",
                    borderRadius: 18,
                    border: `2px solid ${e.color}77`,
                    background: `${e.color}10`,
                    opacity: show,
                    translate: `0px ${(1 - show) * 18}px`,
                  }}
                >
                  <Icon name={e.icon} size={50} color={e.color} />
                  <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{e.label}</div>
                </div>
              );
            })}
          </div>
        </Phase>

        <Phase from={r(56.02)} to={r(59.36) + 60} style={{ justifyContent: "flex-start", paddingTop: 46, gap: 22 }}>
          {FIX.map((s, i) => (
            <FixStep key={s.cmd} n={i + 1} cmd={s.cmd} sub={s.sub} at={r(s.at)} doneAt={r(s.at) + 16} />
          ))}
        </Phase>
      </div>
    </AbsoluteFill>
  );
};
