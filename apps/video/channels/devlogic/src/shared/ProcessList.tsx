import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type ProcRow = {
  pid: number | string;
  /** The command line exactly as `ps` would print it. */
  cmd: string;
  /** Short role tag in front of the command ("daemon", "updater"). */
  name?: string;
  /** Controlling terminal; `?` is how `ps` writes "none". */
  tty?: string;
  at?: number;
  /** Seconds already on the clock when the row appears. */
  uptime?: number;
  /** The process is replaced in place: the clock restarts from zero. */
  restartAt?: number;
  /** Clean exit — the row greys out and its clock freezes. */
  stopAt?: number;
  /** Killed — the row turns red and the command is struck through. */
  killAt?: number;
  note?: string;
  noteAt?: number;
  accent?: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const clock = (s: number) => `${pad(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}`;

const COLS = "150px 1fr 90px 190px 230px";

const Row: React.FC<{
  row: ProcRow;
  at: number;
  rate: number;
  size: number;
  height: number;
  accent: string;
  labels: { running: string; stopped: string; killed: string; restart: string };
  stopColor: string;
  killColor: string;
  restartColor: string;
}> = ({ row, at, rate, size, height, accent, labels, stopColor, killColor, restartColor }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  const tone = row.accent ?? accent;

  const killed = row.killAt !== undefined && frame >= row.killAt;
  const stopped = !killed && row.stopAt !== undefined && frame >= row.stopAt;
  const restarting = row.restartAt !== undefined && frame >= row.restartAt && frame < row.restartAt + 24;
  const alive = !killed && !stopped;

  const restarted = row.restartAt !== undefined && frame >= row.restartAt;
  const base = restarted ? (row.restartAt as number) : at;
  const end = Math.min(frame, row.killAt ?? Infinity, row.stopAt ?? Infinity);
  const elapsed = (restarted ? 0 : (row.uptime ?? 0)) + Math.max(0, end - base) * rate;

  // A state change flashes once, so the eye finds the row that moved.
  const changeAt = killed ? row.killAt : stopped ? row.stopAt : restarted ? row.restartAt : undefined;
  const flash = changeAt === undefined ? 0 : interpolate(frame, [changeAt, changeAt + 16], [1, 0], clamp);

  const color = killed ? killColor : stopped ? stopColor : restarting ? restartColor : tone;
  const label = killed ? labels.killed : stopped ? labels.stopped : restarting ? labels.restart : labels.running;
  const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(frame / 5));
  const text = alive ? C.white : killed ? `${killColor}cc` : C.gray;

  const noteIn = row.noteAt === undefined ? 1 : interpolate(frame, [row.noteAt, row.noteAt + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ opacity: enter, translate: `0px ${(1 - enter) * 16}px` }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: COLS,
          alignItems: "center",
          height,
          padding: "0 28px",
          borderRadius: 12,
          background: alive ? `${color}12` : killed ? `${killColor}10` : "transparent",
          borderLeft: `4px solid ${alive || killed ? color : C.panel}`,
          boxShadow: flash > 0 ? glow(color, flash) : "none",
          fontFamily: F.mono,
          fontSize: size,
          color: text,
          opacity: stopped ? 0.62 : 1,
        }}
      >
        <div style={{ color: alive ? tone : C.gray }}>{row.pid}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, minWidth: 0 }}>
          {row.name ? (
            <span
              style={{
                fontSize: size * 0.68,
                letterSpacing: 2,
                textTransform: "uppercase",
                padding: "4px 12px",
                borderRadius: 8,
                border: `1px solid ${alive ? tone : C.panel}`,
                color: alive ? tone : C.gray,
                flexShrink: 0,
              }}
            >
              {row.name}
            </span>
          ) : null}
          <span
            style={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              textDecoration: killed ? "line-through" : "none",
              textDecorationColor: killColor,
            }}
          >
            {row.cmd}
          </span>
        </div>
        <div style={{ color: C.gray }}>{row.tty ?? "?"}</div>
        <div style={{ color: alive ? C.white : C.gray }}>{clock(elapsed)}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, color }}>
          <div
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              background: color,
              opacity: alive && !restarting ? pulse : 1,
              boxShadow: alive ? glow(color, 0.8) : "none",
            }}
          />
          <span style={{ fontSize: size * 0.8, letterSpacing: 2, textTransform: "uppercase" }}>{label}</span>
        </div>
      </div>
      {row.note && noteIn > 0 ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: size * 0.78,
            color,
            padding: "8px 0 0 178px",
            opacity: noteIn,
            translate: `0px ${(1 - noteIn) * 8}px`,
          }}
        >
          {row.note}
        </div>
      ) : null}
    </div>
  );
};

/**
 * A `ps`-style process table: what is actually running on the machine, with
 * its PID, its controlling terminal, how long it has been alive and its state.
 *
 * For films about things that keep running after the user thinks they have
 * stopped — daemons, updaters, orphaned agents, background services. A card
 * says "there is a process"; this says it in the form a developer would check
 * it with, and the TTY column (`?`) shows "no terminal" without a caption.
 * Rows can be replaced in place (`restartAt`: the clock goes back to zero),
 * exit cleanly (`stopAt`: greyed, clock frozen) or be killed (`killAt`: red,
 * struck) — so "stop leaves the other one alive" is two rows that disagree.
 * `rate` is displayed seconds per frame, so an hour can pass in two seconds.
 */
export const ProcessList: React.FC<{
  rows: ProcRow[];
  /** Command shown in the title bar, e.g. `ps -ef | grep codex`. */
  title?: string;
  rate?: number;
  width?: number;
  rowHeight?: number;
  size?: number;
  accent?: string;
  stopColor?: string;
  killColor?: string;
  restartColor?: string;
  runningLabel?: string;
  stoppedLabel?: string;
  killedLabel?: string;
  restartLabel?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  title = "ps -ef",
  rate = 1,
  width = 1500,
  rowHeight = 82,
  size = 28,
  accent = C.neon,
  stopColor = C.gray,
  killColor = C.danger,
  restartColor = C.qwen,
  runningLabel = "running",
  stoppedLabel = "stopped",
  killedLabel = "killed",
  restartLabel = "restarting",
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const labels = { running: runningLabel, stopped: stoppedLabel, killed: killedLabel, restart: restartLabel };

  return (
    <div
      style={{
        width,
        borderRadius: 18,
        overflow: "hidden",
        background: "rgba(14,17,21,0.92)",
        border: `1px solid ${accent}33`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.55), 0 0 50px ${accent}12`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 22}px`,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "16px 28px",
          background: `${C.panel}aa`,
          borderBottom: `1px solid ${accent}22`,
          fontFamily: F.mono,
          fontSize: 22,
          color: C.gray,
        }}
      >
        <span style={{ color: accent }}>$</span>
        {title}
      </div>
      <div style={{ padding: "18px 24px 26px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: COLS,
            padding: "0 32px",
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 3,
            color: C.gray,
          }}
        >
          <div>PID</div>
          <div>COMMAND</div>
          <div>TTY</div>
          <div>ELAPSED</div>
          <div>STATE</div>
        </div>
        {rows.map((row, i) => (
          <Row
            key={`${row.pid}-${i}`}
            row={row}
            at={row.at ?? delay + 6 + i * stagger}
            rate={rate}
            size={size}
            height={rowHeight}
            accent={accent}
            labels={labels}
            stopColor={stopColor}
            killColor={killColor}
            restartColor={restartColor}
          />
        ))}
      </div>
    </div>
  );
};
