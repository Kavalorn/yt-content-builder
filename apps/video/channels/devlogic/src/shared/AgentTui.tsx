import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, mixHex } from "./theme";

export type TuiLine = { kind: "user" | "agent" | "tool" | "dim"; text: string; at?: number };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A terminal coding agent's own interface, drawn as a TUI inside a terminal
 * window: transcript, prompt box, status line.
 *
 * `Terminal` is a shell that types commands; `ChatUI` is a web chat app. This
 * is the third surface — a full-screen terminal program — and it has two
 * states worth showing: `themeAt` blends from a plain monochrome look into the
 * accented theme, and `fullAt` cross-fades from inline mode (the agent drawn
 * under the shell's scrollback) to full-screen mode (the agent owns the whole
 * terminal, with header and status bar). Both are opacity and colour changes;
 * nothing in the window moves.
 */
export const AgentTui: React.FC<{
  title?: string;
  model?: string;
  lines: TuiLine[];
  input?: string;
  status?: string;
  scrollback?: string[];
  themeAt?: number;
  fullAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  size?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  title = "agent",
  model = "model",
  lines,
  input = "",
  status = "",
  scrollback = ["$ cd project", "$ git status", "On branch main", "nothing to commit, working tree clean"],
  themeAt,
  fullAt,
  width = 1500,
  height = 820,
  accent = C.neon,
  size = 26,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const th = themeAt === undefined ? 1 : interpolate(frame, [themeAt, themeAt + 18], [0, 1], { ...clamp, easing: EASE });
  const full = fullAt === undefined ? 1 : interpolate(frame, [fullAt, fullAt + 16], [0, 1], { ...clamp, easing: EASE });
  const col = (plain: string, themed: string) => mixHex(plain, themed, th);
  const caret = Math.floor(frame / 15) % 2 === 0 ? 1 : 0;

  const tone: Record<TuiLine["kind"], string> = {
    user: col(C.white, accent),
    agent: col(C.gray, C.white),
    tool: col("#7c858c", C.teal),
    dim: "#6b747b",
  };

  const chat = (rowGap: number) =>
    lines.map((l, i) => {
      const a = l.at === undefined ? 1 : interpolate(frame, [l.at, l.at + 8], [0, 1], clamp);
      return (
        <div key={i} style={{ display: "flex", gap: 16, opacity: a, marginBottom: rowGap, fontFamily: F.mono, fontSize: size }}>
          <span style={{ color: tone[l.kind], width: 28, flexShrink: 0 }}>{l.kind === "user" ? "❯" : l.kind === "tool" ? "⚙" : l.kind === "agent" ? "●" : " "}</span>
          <span style={{ color: tone[l.kind], whiteSpace: "pre" }}>{l.text}</span>
        </div>
      );
    });

  const inputBox = (
    <div
      style={{
        border: `1px solid ${col("#59626a", accent)}`,
        borderRadius: 10 * th + 2,
        padding: "14px 18px",
        fontFamily: F.mono,
        fontSize: size,
        color: C.white,
        display: "flex",
        gap: 14,
        background: col(C.bgDeep, C.panel) + "88",
      }}
    >
      <span style={{ color: col(C.gray, accent) }}>❯</span>
      <span>{input}</span>
      <span style={{ width: size * 0.55, background: col(C.gray, accent), opacity: caret }} />
    </div>
  );

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 18,
        overflow: "hidden",
        border: `1px solid ${col("#3a434b", accent)}66`,
        background: `linear-gradient(165deg, ${col("#14171a", C.bg)}, ${C.bgDeep})`,
        boxShadow: `0 30px 80px rgba(0,0,0,0.6), 0 0 ${50 * th}px ${accent}1c`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {/* the terminal emulator's own title bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 18px", background: "#0b0d10" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
          <div key={c} style={{ width: 12, height: 12, borderRadius: "50%", background: `${c}99` }} />
        ))}
        <span style={{ marginLeft: 12, fontFamily: F.mono, fontSize: 18, color: "#6b747b" }}>terminal</span>
      </div>

      <div style={{ position: "relative", flex: 1 }}>
        {/* inline: the agent under the shell's scrollback */}
        <div style={{ position: "absolute", inset: 0, padding: "22px 30px", opacity: 1 - full, display: "flex", flexDirection: "column" }}>
          {scrollback.map((s) => (
            <div key={s} style={{ fontFamily: F.mono, fontSize: size, color: "#6b747b", marginBottom: 8 }}>
              {s}
            </div>
          ))}
          <div style={{ fontFamily: F.mono, fontSize: size, color: C.gray, margin: "8px 0 18px" }}>$ {title}</div>
          <div style={{ flex: 1, overflow: "hidden" }}>{chat(10)}</div>
          {inputBox}
        </div>

        {/* full-screen: the agent owns the terminal */}
        <div style={{ position: "absolute", inset: 0, opacity: full, display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 30px",
              background: col("#20262c", C.panel),
              borderBottom: `2px solid ${col("#3a434b", accent)}`,
              fontFamily: F.mono,
              fontSize: size * 0.85,
            }}
          >
            <span style={{ color: col(C.white, accent), letterSpacing: 2 }}>{title}</span>
            <span style={{ color: C.gray }}>{model}</span>
          </div>
          <div style={{ flex: 1, padding: "26px 30px", overflow: "hidden" }}>{chat(16)}</div>
          <div style={{ padding: "0 30px 16px" }}>{inputBox}</div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "10px 30px",
              background: col("#20262c", C.panel),
              fontFamily: F.mono,
              fontSize: size * 0.7,
              color: C.gray,
            }}
          >
            <span>{status}</span>
            <span style={{ color: col(C.gray, accent) }}>full-screen</span>
          </div>
        </div>
      </div>
    </div>
  );
};
