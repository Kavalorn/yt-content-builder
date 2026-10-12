import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F, glow, mixHex } from "./theme";

export type EditorLine = {
  text: string;
  /** Frame the line starts being typed. Omitted: on screen from `delay`. */
  at?: number;
};

const KEYWORDS = new Set([
  "def", "return", "for", "in", "if", "else", "elif", "while", "import", "from",
  "const", "let", "function", "class", "new", "not", "and", "or", "None", "True", "False",
]);

const KEY = mixHex(C.teal, C.white, 0.35);
const STR = mixHex(C.neon, C.white, 0.55);

/** Tiny highlighter: comments, strings, keywords. Enough to read as code, not
 * enough to pretend to be a language server. */
const Highlighted: React.FC<{ text: string }> = ({ text }) => {
  const trimmed = text.trimStart();
  if (trimmed.startsWith("#") || trimmed.startsWith("//")) {
    return <span style={{ color: C.gray, fontStyle: "italic" }}>{text}</span>;
  }
  const parts = text.split(/("[^"]*"?|'[^']*'?|\b\w+\b)/);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith('"') || p.startsWith("'")) return <span key={i} style={{ color: STR }}>{p}</span>;
        if (KEYWORDS.has(p)) return <span key={i} style={{ color: KEY }}>{p}</span>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
};

/**
 * A code editor at the moment an AI inline completion ghosts in — and what the
 * person at the keyboard does with it.
 *
 * `Terminal` types a command, `CodeBlock` shows finished code with verdicts,
 * `AgentTui` is a whole agent session. None of them has the one thing an
 * AI-coding argument usually turns on: the grey suggestion sitting *in front
 * of* the caret, not yet code, waiting for Tab. Here the suggestion streams in
 * as `ghost` at `ghostAt`, and is either dismissed (`rejectAt`, lines peel off
 * bottom-up and the caret is left alone on an empty row) or taken
 * (`acceptAt`, the ghost turns into ordinary text). Human `lines` with an
 * `at` are typed character by character, so "the person wrote this" and "the
 * model offered this" are visibly different kinds of text. `caretTag` puts a
 * multiplayer-style name flag on the caret.
 */
export const GhostEditor: React.FC<{
  file?: string;
  lines: EditorLine[];
  ghost?: string[];
  ghostAt?: number;
  /** Frames between ghost lines streaming in. */
  ghostEvery?: number;
  rejectAt?: number;
  acceptAt?: number;
  /** Small pill at the end of the first ghost row ("Tab to accept"). */
  hint?: string;
  /** Indent (in spaces) of the empty caret row after untyped lines. */
  caretIndent?: number;
  caretTag?: string;
  caretTagAt?: number;
  /** Characters per second for typed lines. */
  cps?: number;
  /** Minimum number of rows the body is tall. */
  rows?: number;
  width?: number;
  size?: number;
  accent?: string;
  ghostColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  file = "main.py",
  lines,
  ghost = [],
  ghostAt,
  ghostEvery = 2,
  rejectAt,
  acceptAt,
  hint,
  caretIndent = 0,
  caretTag,
  caretTagAt = 0,
  cps = 14,
  rows = 12,
  width = 1400,
  size = 28,
  accent = C.neon,
  ghostColor = C.qwen,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const rowH = Math.round(size * 1.55);

  const shown = lines
    .filter((l) => frame >= (l.at ?? delay))
    .map((l) => {
      if (l.at === undefined) return { text: l.text, typed: false, done: true };
      // Indentation lands at once, as an editor's auto-indent would.
      const lead = l.text.length - l.text.trimStart().length;
      const n = Math.min(l.text.length, lead + Math.floor(((frame - l.at) * cps) / fps));
      return { text: l.text.slice(0, n), typed: true, done: n >= l.text.length };
    });
  const last = shown[shown.length - 1];
  // The caret sits at the end of a line the person typed; after lines that
  // were simply there, it waits on a fresh row of its own.
  const caretOnLast = last?.typed ?? false;
  const typing = last?.typed && !last.done;

  const ghostGone = rejectAt !== undefined && frame > rejectAt + ghost.length + 12;
  const ghostOn = ghostAt !== undefined && frame >= ghostAt && !ghostGone && ghost.length > 0;
  const accepted = acceptAt === undefined ? 0 : interpolate(frame, [acceptAt, acceptAt + 10], [0, 1], clamp);

  const blink = typing || Math.floor(frame / 16) % 2 === 0;
  const tag = interpolate(frame, [caretTagAt, caretTagAt + 10], [0, 1], { ...clamp, easing: EASE });

  const g0 = ghostAt ?? 0;
  const ghostLine = (i: number) => {
    const inA = interpolate(frame, [g0 + i * ghostEvery, g0 + i * ghostEvery + 6], [0, 1], clamp);
    const outT = rejectAt === undefined ? 0 : interpolate(frame, [rejectAt + (ghost.length - 1 - i), rejectAt + (ghost.length - 1 - i) + 9], [0, 1], { ...clamp, easing: EASE });
    return {
      opacity: inA * (1 - outT) * interpolate(accepted, [0, 1], [0.62, 1]),
      translate: `${outT * 46}px 0px`,
      color: mixHex(ghostColor, C.white, accepted),
      fontStyle: accepted > 0.5 ? "normal" : "italic",
    } as const;
  };

  // Zero net width (3px bar, -3px margin), so text after the caret does not
  // shift when it blinks or moves.
  const caret = (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        width: 3,
        height: size * 1.2,
        marginRight: -3,
        verticalAlign: "middle",
        background: blink ? accent : "transparent",
        boxShadow: blink ? glow(accent, 0.7) : "none",
      }}
    >
      {caretTag ? (
        <span
          style={{
            position: "absolute",
            left: 0,
            bottom: size * 1.2 + 6,
            padding: "3px 10px",
            borderRadius: "6px 6px 6px 0",
            background: accent,
            color: C.bgDeep,
            fontFamily: F.bold,
            fontSize: size * 0.6,
            whiteSpace: "nowrap",
            fontStyle: "normal",
            opacity: tag,
            translate: `0px ${(1 - tag) * 8}px`,
          }}
        >
          {caretTag}
        </span>
      ) : null}
    </span>
  );

  type Row = { key: string; node: React.ReactNode; active?: boolean };
  const body: Row[] = shown.map((l, i) => ({
    key: `l${i}`,
    active: caretOnLast && i === shown.length - 1,
    node: (
      <>
        <Highlighted text={l.text} />
        {caretOnLast && i === shown.length - 1 ? caret : null}
      </>
    ),
  }));

  const ghostRows = ghostOn ? ghost : [];
  if (!caretOnLast) {
    body.push({
      key: "caret",
      active: true,
      node: (
        <>
          {" ".repeat(caretIndent)}
          {caret}
        </>
      ),
    });
  }
  // The first ghost row shares the caret's row: completions start where the
  // caret is, not on a line of their own.
  ghostRows.forEach((g, i) => {
    const content = <span style={ghostLine(i)}>{i === 0 ? g.slice(caretOnLast ? 0 : caretIndent) : g}</span>;
    if (i === 0) {
      const row = body[body.length - 1];
      body[body.length - 1] = {
        ...row,
        node: (
          <>
            {row.node}
            {content}
            {hint ? (
              <span
                style={{
                  marginLeft: 26,
                  padding: "4px 12px",
                  borderRadius: 8,
                  border: `1px solid ${ghostColor}66`,
                  background: `${ghostColor}14`,
                  color: ghostColor,
                  fontFamily: F.mono,
                  fontStyle: "normal",
                  fontSize: size * 0.58,
                  verticalAlign: "middle",
                  opacity: ghostLine(0).opacity * (1 - accepted),
                }}
              >
                {hint}
              </span>
            ) : null}
          </>
        ),
      };
    } else {
      body.push({ key: `g${i}`, node: content });
    }
  });

  const total = Math.max(rows, body.length);

  return (
    <div
      style={{
        width,
        borderRadius: 18,
        overflow: "hidden",
        background: `${C.bgDeep}F0`,
        border: `1px solid ${C.panel}`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        ...style,
      }}
    >
      <div
        style={{
          height: 54,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "0 22px",
          background: C.panel,
        }}
      >
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 13, height: 13, borderRadius: 7, background: `${C.gray}55` }} />
        ))}
        <div
          style={{
            marginLeft: 22,
            height: 54,
            display: "flex",
            alignItems: "center",
            padding: "0 22px",
            background: `${C.bgDeep}F0`,
            borderTop: `2px solid ${accent}`,
            fontFamily: F.mono,
            fontSize: 20,
            color: C.white,
          }}
        >
          {file}
        </div>
      </div>
      <div style={{ padding: "22px 0", fontFamily: F.mono, fontSize: size, color: C.white }}>
        {Array.from({ length: total }).map((_, i) => {
          const row = body[i];
          return (
            <div
              key={row?.key ?? `e${i}`}
              style={{
                height: rowH,
                display: "flex",
                alignItems: "center",
                background: row?.active ? `${accent}0C` : "transparent",
              }}
            >
              <div
                style={{
                  width: 74,
                  paddingRight: 22,
                  textAlign: "right",
                  color: row?.active ? accent : `${C.gray}66`,
                  fontSize: size * 0.72,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </div>
              <div style={{ whiteSpace: "pre", paddingLeft: 18 }}>{row?.node}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
