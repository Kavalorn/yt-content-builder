import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "./theme";

export type LaneSpeaker = { label: string; accent?: string };

export type LaneWord = {
  text: string;
  /** Lane of the person who actually said it. */
  speaker: number;
  /** Lane the model pinned it on, when that is someone else's. */
  wrong?: number;
  /** What the model wrote, when it misheard the word. */
  heard?: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A conversation as a diarized transcript: one lane per speaker, the words
 * laid out left to right in the order they were spoken, each in the lane of
 * whoever said it.
 *
 * It exists for the two ways speaker-attributed transcription goes wrong, and
 * draws both as motion rather than as a label: a word *pinned on the wrong
 * person* physically drops into that person's lane (its true slot stays as a
 * dashed outline), and a *misheard* word is overwritten where it stands. The
 * counter tallies both, because that is what a speaker-aware error rate
 * (cpWER) counts. `TrackLanes` is an audio editor and has no words in it;
 * `Transcript` is one column of role-tagged messages with no notion of who
 * else was in the room.
 *
 * Words are laid out automatically along the lane width, so keep the
 * conversation short enough to fit one line per lane.
 */
export const SpeakerLanes: React.FC<{
  speakers: LaneSpeaker[];
  words: LaneWord[];
  /** Playhead sweep: each word appears as it is reached. */
  playAt?: number;
  playOver?: number;
  /** Errors land one by one from here, in word order. */
  errorsAt?: number;
  errorEvery?: number;
  counterLabel?: string;
  size?: number;
  width?: number;
  laneHeight?: number;
  labelWidth?: number;
  accent?: string;
  errorColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  speakers,
  words,
  playAt = 10,
  playOver = 150,
  errorsAt = Infinity,
  errorEvery = 12,
  counterLabel = "words wrong",
  size = 26,
  width = 1640,
  laneHeight = 112,
  labelWidth = 230,
  accent = C.neon,
  errorColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const trackW = width - labelWidth;
  const padX = 12;
  const gap = 12;
  const charW = size * 0.56;

  // Natural layout, then squeezed into the track if it runs long.
  const widths = words.map((w) => Math.max(w.text.length, (w.heard ?? "").length) * charW + padX * 2);
  const lefts: number[] = [];
  let cursor = 24;
  words.forEach((w, i) => {
    if (i > 0 && words[i - 1].speaker !== w.speaker) cursor += gap * 1.5;
    lefts.push(cursor);
    cursor += widths[i] + gap;
  });
  const squeeze = Math.min(1, (trackW - 24) / cursor);

  const play = interpolate(frame, [playAt, playAt + playOver], [0, 1], clamp);
  const head = play * trackW;

  let order = 0;
  const errAt = words.map((w) => {
    if (w.wrong === undefined && w.heard === undefined) return Infinity;
    return errorsAt + order++ * errorEvery;
  });
  const wrongNow = errAt.filter((t) => frame >= t).length;
  const errorsShown = Number.isFinite(errorsAt) && frame >= errorsAt - 6;
  const tagColor = (s: number) => speakers[s]?.accent ?? accent;

  return (
    <div style={{ width, opacity: enter, translate: `0 ${(1 - enter) * 20}px`, ...style }}>
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "baseline", gap: 14, height: 76, opacity: errorsShown ? 1 : 0 }}>
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 64,
            lineHeight: 1,
            color: wrongNow > 0 ? errorColor : C.gray,
            textShadow: wrongNow > 0 ? textGlow(errorColor, 0.7) : "none",
          }}
        >
          {wrongNow}
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>
          {counterLabel}
        </span>
      </div>

      <div style={{ position: "relative", height: speakers.length * laneHeight }}>
        {speakers.map((s, i) => (
          <div
            key={s.label}
            style={{
              position: "absolute",
              left: 0,
              top: i * laneHeight,
              width,
              height: laneHeight,
              display: "flex",
              alignItems: "center",
              borderTop: i === 0 ? `1px solid ${C.panel}` : "none",
              borderBottom: `1px solid ${C.panel}`,
            }}
          >
            <div style={{ width: labelWidth, display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  background: `${tagColor(i)}22`,
                  border: `2px solid ${tagColor(i)}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: 24,
                  color: tagColor(i),
                }}
              >
                {s.label.slice(0, 1)}
              </div>
              <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>{s.label}</span>
            </div>
            <div style={{ flex: 1, height: 2, background: `${C.gray}18` }} />
          </div>
        ))}

        {words.map((w, i) => {
          const left = lefts[i] * squeeze;
          const shown = interpolate(head, [left - 10, left + 30], [0, 1], clamp);
          const hit = frame >= errAt[i];
          const drop = w.wrong === undefined ? 0 : interpolate(frame, [errAt[i], errAt[i] + 14], [0, 1], { ...clamp, easing: EASE_IO });
          const lane = w.speaker + (w.wrong === undefined ? 0 : (w.wrong - w.speaker) * drop);
          const top = lane * laneHeight + (laneHeight - size * 1.9) / 2;
          const tint = hit ? errorColor : tagColor(w.speaker);
          return (
            <React.Fragment key={i}>
              {w.wrong !== undefined && drop > 0 ? (
                <div
                  style={{
                    position: "absolute",
                    left: labelWidth + left,
                    top: w.speaker * laneHeight + (laneHeight - size * 1.9) / 2,
                    width: widths[i],
                    height: size * 1.9,
                    borderRadius: 10,
                    border: `2px dashed ${errorColor}88`,
                    opacity: drop,
                  }}
                />
              ) : null}
              <div
                style={{
                  position: "absolute",
                  left: labelWidth + left,
                  top,
                  width: widths[i],
                  height: size * 1.9,
                  borderRadius: 10,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: hit ? `${errorColor}26` : `${tint}18`,
                  border: `1px solid ${tint}${hit ? "" : "66"}`,
                  boxShadow: hit ? glow(errorColor, 0.5) : "none",
                  fontFamily: F.regular,
                  fontSize: size,
                  color: hit ? errorColor : C.white,
                  opacity: shown,
                  translate: `0 ${(1 - shown) * 10}px`,
                  whiteSpace: "nowrap",
                }}
              >
                {hit && w.heard !== undefined ? w.heard : w.text}
              </div>
            </React.Fragment>
          );
        })}

        {play > 0 && play < 1 ? (
          <div
            style={{
              position: "absolute",
              left: labelWidth + head,
              top: -10,
              height: speakers.length * laneHeight + 20,
              width: 3,
              borderRadius: 2,
              background: accent,
              boxShadow: glow(accent, 0.8),
            }}
          />
        ) : null}
      </div>
    </div>
  );
};
