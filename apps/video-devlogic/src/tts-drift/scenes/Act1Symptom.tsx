import { AbsoluteFill, Freeze, interpolate, useCurrentFrame } from "remotion";
import { DriftTrack } from "../../shared/DriftTrack";
import { VoiceOrb } from "../../shared/ModelBadge";
import { ParagraphStack } from "../../shared/ParagraphStack";
import { SplitCompare } from "../../shared/SplitCompare";
import { TimeRuler } from "../../shared/TimeRuler";
import { Mono, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, EASE_IO, F, textGlow } from "../../shared/theme";
import { DriftNeedle } from "../../shared/DriftNeedle";
import { rel, type SceneComponent } from "../timeline";

const FULL_SPAN = 45 * 60;

/**
 * The hook. Black, one waveform, one ruler. It plays for 4.9s and freezes
 * dead — the held silence is the point — then the ruler re-labels from
 * `0:00–0:10` to `0:00–45:00` in a hard 2-frame cut (never a tween, rule 5),
 * and the same clip is suddenly a sliver you can barely see. No text: the
 * two ruler end-labels are the only numbers on screen, and the voice never
 * says either of them.
 */
export const TenSecondDemo: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const freezeAt = t(4.9);
  const rescaleAt = t(5.86);
  const rescaled = frame >= rescaleAt;
  const span = rescaled ? FULL_SPAN : 10;
  const waveColor = rescaled ? C.qwen : C.neon;
  const wavePct = (10 / span) * 100;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TimeRuler
        seconds={10}
        rescaleAt={rescaleAt}
        rescaleTo={FULL_SPAN}
        width={1560}
        height={240}
      >
        <Freeze frame={freezeAt} active={(f) => f >= freezeAt}>
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: `${wavePct}%`,
            }}
          >
            <Waveform bars={40} height={200} color={waveColor} seed="hook" />
          </div>
        </Freeze>
      </TimeRuler>
    </AbsoluteFill>
  );
};

/**
 * A chapter as paragraph blocks, playhead running at real speed. Blocks
 * behind it stay reference-neon until "the narrator changes" — then the
 * ones already passed start tinting toward the drift ramp. On "not the
 * words" the stack splits into two tracks: TEXT stays perfectly neon,
 * VOICE keeps drifting. That contrast is the whole sentence.
 */
export const NarratorChanges: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const sceneEnd = t(20.64);
  const driftStart = t(15.22);
  const splitAt = t(18.4);

  const playhead = interpolate(frame, [0, sceneEnd], [0.03, 0.94], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const amount = interpolate(frame, [driftStart, splitAt], [0, 0.6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IO,
  });
  const splitIn = interpolate(frame, [splitAt - 4, splitAt + 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TimeRuler
        seconds={FULL_SPAN}
        ticks={false}
        height={10}
        width={1500}
        playhead={playhead * FULL_SPAN}
        style={{ marginBottom: 54 }}
      />
      <div style={{ position: "relative", width: 1500, height: 320 }}>
        <div style={{ position: "absolute", inset: 0, opacity: 1 - splitIn }}>
          <ParagraphStack playhead={playhead} amount={amount} width={1500} height={300} />
        </div>
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: splitIn,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 46,
          }}
        >
          <DriftTrack label="TEXT" amount={0} chunks={10} width={1500} height={100} />
          <DriftTrack label="VOICE" amount={amount} chunks={10} width={1500} height={100} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Three unlabelled needles, one per sentence: pitch, room, pace. No axis
 * numbers — see the honesty constraint in slide-plan.md. The shape is the
 * argument, not a measurement this film does not have.
 */
export const PitchRoomPace: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 74 }}>
      <DriftNeedle label="F0" delay={t(20.64)} moveAt={t(20.64)} offset={0.5} width={1000} />
      <DriftNeedle label="RT60" delay={t(22.56)} moveAt={t(22.56)} offset={0.62} width={1000} />
      <DriftNeedle label="WPM" delay={t(24.02)} moveAt={t(24.02)} offset={0.42} width={1000} />
    </AbsoluteFill>
  );
};

/**
 * Two voices at the two ends of the ruler, then the schematic drift curve
 * drawn across the full 45 minutes with the ten-second demo window sitting
 * on it — thinner than the curve's own stroke. Captioned `schematic` because
 * there is no primary measurement behind the shape.
 */
export const ACousin: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const orb2At = t(27.2);
  const curveStart = t(30.0);
  const windowAt = t(30.8);

  const drawP = interpolate(frame, [curveStart, curveStart + 110], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const W = 1000;
  const H = 190;
  const POINTS = 24;
  const yAt = (p: number) => H - 24 - p * (H - 64) - Math.sin(p * Math.PI * 1.3) * 8;
  const shown = Math.max(2, Math.round(drawP * POINTS));
  const path = Array.from({ length: shown }, (_, i) => {
    const p = i / (POINTS - 1);
    const x = p * W;
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${yAt(p).toFixed(1)}`;
  }).join(" ");

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          width: 1560,
          marginBottom: 40,
        }}
      >
        <VoiceOrb accent={C.neon} size={150} delay={0} />
        <VoiceOrb accent={C.qwen} size={150} delay={orb2At} />
      </div>

      <TimeRuler
        seconds={FULL_SPAN}
        width={1560}
        height={190}
        windows={[{ from: 0, to: 10, color: C.gray, label: "10s demo", delay: windowAt }]}
      >
        {drawP > 0 ? (
          <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
            <path
              d={path}
              fill="none"
              stroke={C.qwen}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: `drop-shadow(0 0 8px ${C.qwen}88)` }}
            />
          </svg>
        ) : null}
      </TimeRuler>

      <Mono delay={curveStart + 14} size={24} style={{ marginTop: 28 }}>
        schematic — shape, not measurement
      </Mono>
    </AbsoluteFill>
  );
};

/**
 * Almost the whole chunk row dimmed to near-black; one chunk spotlit at a
 * time, checked off faster and faster. Every single one passes — solo
 * review is structurally blind, which is the entire point of the dimming.
 */
export const SoloReview: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const checkTimes = [40.0, 42.28, 43.0, 43.6, 44.1, 44.6, 45.0, 45.3].map(t);
  const checks = checkTimes
    .map((ct, i) => (frame >= ct ? i : -1))
    .filter((i) => i >= 0);
  const solo = checks.length < checkTimes.length ? checks.length : null;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <DriftTrack
        chunks={checkTimes.length}
        solo={solo}
        checks={checks}
        label="one chunk at a time"
        width={1500}
        height={170}
      />
    </AbsoluteFill>
  );
};

/**
 * The dimming lifts all at once — the full neon→amber row was always there.
 * The seams dissolve into one continuous bar, then a split: the 10s the
 * demo measured versus the 45:00 you are actually building. Act title lands
 * here, at the end, because it had to be earned first (rule 4).
 */
export const StitchedTogether: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const unified = frame >= t(54.18);
  const splitAt = t(55.84);
  const revealIn = interpolate(frame, [splitAt - 2, splitAt + 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <DriftTrack chunks={8} seams={!unified} unified={unified} width={1500} height={150} />

      <div style={{ opacity: revealIn }}>
        <SplitCompare
          left={
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: F.bold, fontSize: 60, color: C.gray }}>0:10</div>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 3,
                  color: C.gray,
                  marginTop: 12,
                  textTransform: "uppercase",
                }}
              >
                what the demo measures
              </div>
            </div>
          }
          right={
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 60,
                  color: C.neon,
                  textShadow: textGlow(C.neon),
                }}
              >
                45:00
              </div>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 3,
                  color: C.neon,
                  marginTop: 12,
                  textTransform: "uppercase",
                }}
              >
                what you are building
              </div>
            </div>
          }
        />
      </div>

      <div style={{ opacity: revealIn }}>
        <Title size={54} accent={C.neon}>
          Same demo. Different product.
        </Title>
      </div>
    </AbsoluteFill>
  );
};
