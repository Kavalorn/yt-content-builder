import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

/**
 * The two answer shapes this film keeps putting next to each other: a chat
 * model's paragraph, and a typed model's record.
 *
 * They live here rather than in `src/shared/` because they are a running visual
 * rhyme of this one script — the same two panels return in Act 1, Act 3 and
 * Act 6 so the viewer reads them without a caption by the third time.
 * `Terminal` types characters and `CodeBlock` marks lines; neither says
 * "this answer arrived as prose, over several seconds, word by word".
 */
export const ProseOutput: React.FC<{
  /** The apologetic opener every chat model puts in front of the answer. */
  preamble?: string;
  /** Ruled grey lines standing in for the body text. */
  lines?: number;
  /** Fenced block drawn under the prose — the payload buried in the words. */
  fenced?: string[];
  label?: string;
  /** Caption bottom right — token count, latency. */
  cost?: string;
  delay?: number;
  lineEvery?: number;
  width?: number;
  style?: React.CSSProperties;
}> = ({
  preamble,
  lines = 4,
  fenced,
  label = "chat model · response",
  cost,
  delay = 0,
  lineEvery = 9,
  width = 720,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const rows = Array.from({ length: lines }, (_, i) => i);

  return (
    <div
      style={{
        width,
        borderRadius: 16,
        background: "rgba(42,50,58,0.5)",
        border: `1px solid ${C.gray}33`,
        overflow: "hidden",
        opacity: enter,
        translate: `0px ${(1 - enter) * 18}px`,
        ...style,
      }}
    >
      <div
        style={{
          padding: "13px 24px",
          background: C.panel,
          fontFamily: F.mono,
          fontSize: 18,
          letterSpacing: 1.6,
          textTransform: "uppercase",
          color: C.gray,
        }}
      >
        {label}
      </div>

      <div style={{ padding: 28 }}>
        {preamble ? (
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 27,
              color: C.gray,
              marginBottom: 22,
              opacity: interpolate(frame, [delay + 8, delay + 20], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {preamble}
          </div>
        ) : null}

        {rows.map((i) => {
          const at = delay + 16 + i * lineEvery;
          const w = 62 + ((i * 37) % 38);
          return (
            <div
              key={i}
              style={{
                height: 13,
                borderRadius: 7,
                marginBottom: 14,
                width: `${w}%`,
                background: `${C.gray}40`,
                opacity: interpolate(frame, [at, at + 7], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            />
          );
        })}

        {fenced ? (
          <div
            style={{
              marginTop: 20,
              padding: "18px 20px",
              borderRadius: 10,
              background: "#0B1016",
              border: `1px solid ${C.gray}22`,
              opacity: interpolate(
                frame,
                [delay + 16 + lines * lineEvery, delay + 28 + lines * lineEvery],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
              ),
            }}
          >
            {fenced.map((f) => (
              <div
                key={f}
                style={{
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.gray,
                  lineHeight: 1.6,
                  whiteSpace: "pre",
                }}
              >
                {f}
              </div>
            ))}
          </div>
        ) : null}

        {cost ? (
          <div
            style={{
              marginTop: 24,
              textAlign: "right",
              fontFamily: F.mono,
              fontSize: 24,
              color: C.danger,
              opacity: interpolate(
                frame,
                [delay + 30 + lines * lineEvery, delay + 42 + lines * lineEvery],
                [0, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
              ),
            }}
          >
            {cost}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export type TypedField = { key: string; value: string; accent?: string };

/** The typed answer: a closed record that lands whole, in one pass. */
export const TypedOutput: React.FC<{
  fields: TypedField[];
  label?: string;
  /** Caption bottom right — the latency this answer cost. */
  cost?: string;
  delay?: number;
  width?: number;
  size?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  fields,
  label = "jev · response",
  cost,
  delay = 0,
  width = 720,
  size = 34,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();
  // One snap, not a stagger: the whole record is computed in a single pass,
  // so nothing inside it is allowed to arrive after anything else.
  const snap = interpolate(frame, [delay, delay + 7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const flash = interpolate(frame, [delay, delay + 4, delay + 18], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        width,
        borderRadius: 16,
        background: "#0B1016",
        border: `1px solid ${accent}${snap > 0.5 ? "aa" : "33"}`,
        boxShadow: glow(accent, 0.3 + flash * 0.9),
        overflow: "hidden",
        opacity: snap,
        ...style,
      }}
    >
      <div
        style={{
          padding: "13px 24px",
          background: C.panel,
          fontFamily: F.mono,
          fontSize: 18,
          letterSpacing: 1.6,
          textTransform: "uppercase",
          color: accent,
        }}
      >
        {label}
      </div>

      <div style={{ padding: "28px 30px" }}>
        {fields.map((f) => (
          <div
            key={f.key}
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 16,
              marginBottom: 14,
              fontFamily: F.mono,
              fontSize: size,
            }}
          >
            <span style={{ color: C.gray }}>{f.key}</span>
            <span style={{ color: `${C.gray}77` }}>:</span>
            <span
              style={{
                color: f.accent ?? C.white,
                textShadow: textGlow(f.accent ?? accent, 0.7),
              }}
            >
              {f.value}
            </span>
          </div>
        ))}

        {cost ? (
          <div
            style={{
              marginTop: 20,
              textAlign: "right",
              fontFamily: F.mono,
              fontSize: 24,
              color: accent,
            }}
          >
            {cost}
          </div>
        ) : null}
      </div>
    </div>
  );
};
