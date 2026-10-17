import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type TimedLine = {
  text: string;
  /** Frame the line starts typing. Omitted → shown from `delay`. */
  at?: number;
  indent?: number;
  /** Margin tag shown once the line is typed. */
  note?: string;
};

const KEYWORDS = new Set([
  "const",
  "let",
  "await",
  "async",
  "return",
  "for",
  "of",
  "in",
  "if",
  "else",
  "import",
  "from",
  "export",
  "function",
  "new",
  "true",
  "false",
]);

type Tok = { text: string; color: string; bold?: boolean };

const tokenize = (line: string, accent: string): Tok[] => {
  const re = /(\/\/.*$|"[^"]*"?|'[^']*'?|`[^`]*`?|[A-Za-z_$][\w$]*|\d+|\s+|.)/g;
  const parts = line.match(re) ?? [];
  return parts.map((p, i) => {
    if (p.startsWith("//")) return { text: p, color: C.gray };
    if (/^["'`]/.test(p)) return { text: p, color: C.qwen };
    if (/^\d+$/.test(p)) return { text: p, color: C.qwen };
    if (KEYWORDS.has(p)) return { text: p, color: accent };
    if (/^[A-Za-z_$]/.test(p) && parts[i + 1] === "(") return { text: p, color: C.white, bold: true };
    if (/^[A-Za-z_$]/.test(p)) return { text: p, color: "#D5DCE2" };
    return { text: p, color: C.gray };
  });
};

/**
 * A code panel whose lines arrive on their own frames — each one typed when
 * the narration reaches it, the newest line lit, the earlier ones settled.
 *
 * `CodeBlock` shows a finished listing and marks lines good or bad all at
 * once; `Terminal` is a single typed stream behind a shell prompt;
 * `GhostEditor` is about an AI completion offered to a person. This is the
 * plain "here is the program, step by step" surface a script-as-explanation
 * needs: per-line `at`, a light JS-ish tint (keywords, strings, calls,
 * comments) so it reads as code without a highlighter, and `focus` to dim
 * everything except the lines the voice is on.
 */
export const TimedCode: React.FC<{
  lines: TimedLine[];
  title?: string;
  cps?: number;
  size?: number;
  width?: number | string;
  focus?: number[];
  focusAt?: number;
  /** Frame after which no line is drawn as "current". */
  settleAt?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  lines,
  title,
  cps = 55,
  size = 30,
  width = 1100,
  focus,
  focusAt,
  settleAt,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const starts = lines.map((l) => l.at ?? delay);
  const shown = starts.filter((s) => frame >= s);
  const current = settleAt !== undefined && frame >= settleAt ? -1 : shown.length ? starts.lastIndexOf(Math.max(...shown)) : -1;
  const focusP =
    focus && focusAt !== undefined ? interpolate(frame, [focusAt, focusAt + 12], [0, 1], clamp) : 0;
  const lineH = size * 1.62;

  return (
    <div
      style={{
        width,
        borderRadius: 18,
        background: `${C.bgDeep}f0`,
        border: `1px solid ${C.panel}`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
        overflow: "hidden",
        opacity: enter,
        translate: `0px ${(1 - enter) * 20}px`,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "16px 22px",
          background: `${C.panel}aa`,
          borderBottom: `1px solid ${C.panel}`,
        }}
      >
        {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
          <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c, opacity: 0.8 }} />
        ))}
        {title ? (
          <span style={{ marginLeft: 14, fontFamily: F.mono, fontSize: 21, color: C.gray }}>{title}</span>
        ) : null}
      </div>

      <div style={{ padding: "18px 0" }}>
        {lines.map((l, i) => {
          const s = starts[i];
          if (frame < s) return <div key={i} style={{ height: lineH }} />;
          const chars = Math.floor(((frame - s) / 30) * cps);
          const visible = l.text.slice(0, chars);
          const typed = chars >= l.text.length;
          const isCur = i === current;
          const fo = focus ? (focus.includes(i) ? 1 : 1 - focusP * 0.7) : 1;
          const toks = tokenize(visible, accent);
          const noteIn = interpolate(frame, [s + Math.ceil((l.text.length / cps) * 30), s + Math.ceil((l.text.length / cps) * 30) + 10], [0, 1], clamp);
          return (
            <div
              key={i}
              style={{
                height: lineH,
                display: "flex",
                alignItems: "center",
                paddingLeft: 26 + (l.indent ?? 0) * size * 1.2,
                paddingRight: 26,
                fontFamily: F.mono,
                fontSize: size,
                whiteSpace: "pre",
                opacity: fo,
                background: isCur || (focus?.includes(i) && focusP > 0) ? `${accent}14` : "transparent",
                boxShadow: isCur ? `inset 4px 0 0 ${accent}` : "none",
              }}
            >
              <span style={{ width: size * 1.4, color: `${C.gray}66`, fontSize: size * 0.7, flexShrink: 0 }}>{i + 1}</span>
              {toks.map((t, k) => (
                <span key={k} style={{ color: t.color, fontWeight: t.bold ? 700 : 400 }}>
                  {t.text}
                </span>
              ))}
              {!typed && isCur ? (
                <span style={{ width: size * 0.55, height: size * 1.05, background: accent, marginLeft: 2, boxShadow: glow(accent, 0.4) }} />
              ) : null}
              {l.note ? (
                <span
                  style={{
                    marginLeft: "auto",
                    paddingLeft: 24,
                    fontFamily: F.mono,
                    fontSize: size * 0.68,
                    color: accent,
                    opacity: noteIn,
                  }}
                >
                  {l.note}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
