import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Chip } from "../../shared/Chip";
import { CodeBlock } from "../../shared/CodeBlock";
import { DriftTrack } from "../../shared/DriftTrack";
import { Logo } from "../../shared/Logo";
import { VoiceOrb } from "../../shared/ModelBadge";
import { ParagraphStack, snapToGap, type Cut } from "../../shared/ParagraphStack";
import { Beat } from "../../shared/Scene";
import { TimeRuler } from "../../shared/TimeRuler";
import { Kicker, Mono, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, EASE_IO, F, mixHex } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const FULL_SPAN = 45 * 60;

/** One line of a spec table, redrawn from the real docs. Local to this file —
 * used only for the two VibeVoice model rows (3.1, 3.3). */
const SpecRow: React.FC<{
  name: string;
  context: string;
  length: string;
  weight?: React.ReactNode;
  accent?: string;
  delay?: number;
}> = ({ name, context, length, weight, accent = C.neon, delay = 0 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 34,
        padding: "20px 32px",
        borderRadius: 12,
        background: `${C.panel}66`,
        border: `1px solid ${accent}33`,
        opacity: p,
        translate: `0px ${(1 - p) * 16}px`,
      }}
    >
      <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white, minWidth: 320 }}>
        {name}
      </span>
      <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, minWidth: 110 }}>
        {context}
      </span>
      <span style={{ fontFamily: F.bold, fontSize: 30, color: accent }}>{length}</span>
      {weight ? <span style={{ marginLeft: "auto" }}>{weight}</span> : null}
    </div>
  );
};

// ── 3.1 · VibeVoice, the proof ──────────────────────────────────────

const ProofBeat: React.FC<{ orbAt: number }> = ({ orbAt }) => {
  const frame = useCurrentFrame();
  const orbIn = interpolate(frame, [orbAt, orbAt + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  // Flat, non-drifting hues for the 4 speakers — deliberately outside the
  // neon→amber ramp, since that ramp means drift and these four hold identity.
  const orbColors = [C.neon, C.teal, mixHex(C.neon, C.white, 0.35), mixHex(C.neon, C.teal, 0.5)];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <DriftTrack
        chunks={8}
        width={1000}
        height={40}
        label="act 1 · stitched"
        delay={0}
        style={{ opacity: 0.4 }}
      />
      <TimeRuler seconds={FULL_SPAN} width={1500} height={70} delay={0} />
      <DriftTrack unified seams={false} from={C.neon} to={C.neon} width={1500} height={120} delay={6} />
      <div style={{ display: "flex", gap: 56, opacity: orbIn, translate: `0px ${(1 - orbIn) * 14}px` }}>
        {orbColors.map((c, i) => (
          <VoiceOrb key={i} accent={c} size={104} delay={0} />
        ))}
      </div>
      <Mono delay={30} size={22}>
        microsoft/VibeVoice · docs/vibevoice-tts.md
      </Mono>
    </AbsoluteFill>
  );
};

export const VibeVoiceProof: SceneComponent = ({ start }) => {
  const t = rel(start);
  const introEnd = t(138.5);
  const sceneEnd = t(146.48);

  return (
    <>
      <Beat from={0} duration={introEnd}>
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 54 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
            <Logo name="microsoft" dir="yt-video-4" size={90} delay={t(130.94)} />
            <Title accent={C.white} size={70} delay={t(130.94) + 4} align="left">
              VibeVoice
            </Title>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, width: 1200 }}>
            <SpecRow name="VibeVoice-1.5B" context="64K ctx" length="~90 min" accent={C.gray} delay={t(133.88)} />
            <SpecRow
              name="VibeVoice-Large"
              context="32K ctx"
              length="~45 min"
              accent={C.neon}
              delay={t(133.88) + 14}
            />
          </div>
        </AbsoluteFill>
      </Beat>
      <Beat from={introEnd} duration={sceneEnd - introEnd}>
        <ProofBeat orbAt={t(139.66) - introEnd} />
      </Beat>
    </>
  );
};

// ── 3.2 · Then they took it down ────────────────────────────────────

export const RemovalNotice: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const heroAt = t(148.04);
  const resolveAt = t(155.3);

  const heroIn = interpolate(frame, [heroAt, heroAt + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const heroOut = interpolate(frame, [resolveAt - 10, resolveAt], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const secondIn = interpolate(frame, [resolveAt, resolveAt + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90, gap: 28 }}>
      <AppWindow url="github.com/microsoft/VibeVoice" width={1680} height={620} delay={0}>
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 100px",
          }}
        >
          <div
            style={{
              position: "absolute",
              opacity: heroIn * heroOut,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 50,
              lineHeight: 1.32,
              color: C.white,
            }}
          >
            After release, we discovered instances where the tool was used in ways{" "}
            <span style={{ color: C.danger }}>inconsistent with the stated intent</span>.
          </div>
          <div
            style={{
              position: "absolute",
              opacity: secondIn,
              translate: `0px ${(1 - secondIn) * 20}px`,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 54,
              lineHeight: 1.32,
              color: C.white,
            }}
          >
            &hellip;we have removed the <span style={{ color: C.danger }}>VibeVoice-TTS code</span> from
            this repository.
          </div>
        </div>
      </AppWindow>
      <Mono delay={heroAt + 10} size={22}>
        microsoft/VibeVoice · README.md · 2025-09-05
      </Mono>
    </AbsoluteFill>
  );
};

// ── 3.3 · Check the status yourself ─────────────────────────────────

export const CheckTheStatus: SceneComponent = ({ start }) => {
  const t = rel(start);
  const kickerAt = t(160.9);
  const sceneEnd = t(164.0);

  return (
    <>
      <Beat from={0} duration={kickerAt}>
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, width: 1340 }}>
            <SpecRow
              name="VibeVoice-1.5B"
              context="64K ctx"
              length="~90 min"
              accent={C.gray}
              delay={0}
              weight={
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <Logo name="huggingface" dir="yt-video-4" size={30} delay={10} />
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon }}>weights available</span>
                </div>
              }
            />
            <SpecRow
              name="VibeVoice-Large"
              context="32K ctx"
              length="~45 min"
              accent={C.neon}
              delay={14}
              weight={
                <span style={{ fontFamily: F.bold, fontSize: 28, color: C.danger }}>Disabled</span>
              }
            />
          </div>
          <Chip accent={C.qwen} delay={40} size={26}>
            verify before you build
          </Chip>
          <Mono delay={54} size={22}>
            microsoft/VibeVoice · README.md · retrieved 2026-08-14
          </Mono>
        </AbsoluteFill>
      </Beat>
      <Beat from={kickerAt} duration={sceneEnd - kickerAt}>
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 22 }}>
          <Kicker accent={C.neon} delay={0}>
            No magic
          </Kicker>
          <Title accent={C.white} size={104} delay={8}>
            It works.
          </Title>
        </AbsoluteFill>
      </Beat>
    </>
  );
};

// ── 3.4 · The boring fix ────────────────────────────────────────────

const SNAP_CUTS: { at: number; delay: number }[] = [
  { at: 0.18, delay: 0 },
  { at: 0.47, delay: 4 },
  { at: 0.76, delay: 8 },
];

/** Act 2's mid-sentence cuts snapping onto the nearest paragraph gap and
 * turning neon — the fix, shown as motion on the same object that showed
 * the failure. */
const SnappingCuts: React.FC = () => {
  const frame = useCurrentFrame();
  const snapWindow = 18;

  const cuts: Cut[] = SNAP_CUTS.map((c) => {
    const target = snapToGap(c.at);
    const p = interpolate(frame, [c.delay, c.delay + snapWindow], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE_IO,
    });
    return {
      at: c.at + (target - c.at) * p,
      kind: p > 0.5 ? "gap" : "mid",
      delay: 0,
    };
  });

  return <ParagraphStack cuts={cuts} width={1500} height={190} delay={0} />;
};

const ROW_WIDTH = 900;

export const TheBoringFix: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100, gap: 40 }}>
      <SnappingCuts />
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <CodeBlock
          width={ROW_WIDTH}
          delay={0}
          markAt={6}
          lines={[{ text: 'split_on = "\\n\\n"', mark: "good", note: "paragraph gaps only" }]}
        />
        <CodeBlock
          width={ROW_WIDTH}
          delay={t(169.6)}
          markAt={t(169.6) + 6}
          lines={[{ text: "seed = 20260814", mark: "good", note: "pinned" }]}
        />
        <CodeBlock
          width={ROW_WIDTH}
          delay={t(170.42)}
          markAt={t(170.42) + 6}
          lines={[{ text: "ref_audio = ref.wav", mark: "good", note: "original clip, every time" }]}
        />
        <CodeBlock
          width={ROW_WIDTH}
          delay={t(170.42) + 10}
          markAt={t(174.94)}
          lines={[{ text: "ref_audio = chunk[n-1]", mark: "bad", note: "compounds drift" }]}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── 3.5 · End to end ────────────────────────────────────────────────

const SAMPLE_STARTS = [180, 650, 1150, 1700, 2300];

export const EndToEnd: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const t = rel(start);
  const sceneEnd = t(185.26);
  const scatterAt = t(183.18);
  const resolveAt = t(184.24);

  const playhead = interpolate(frame, [0, sceneEnd], [0, FULL_SPAN], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const windows =
    frame < resolveAt
      ? SAMPLE_STARTS.map((s, i) => ({
          from: s,
          to: s + 10,
          color: C.gray,
          struck: true,
          delay: scatterAt + i * 3,
        }))
      : [{ from: 0, to: FULL_SPAN, color: C.neon, delay: resolveAt }];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 110 }}>
      <TimeRuler seconds={FULL_SPAN} width={1560} height={230} playhead={playhead} windows={windows} />
    </AbsoluteFill>
  );
};

// ── 3.6 · Not solved yet ────────────────────────────────────────────

export const NotSolvedYet: SceneComponent = ({ start }) => {
  const t = rel(start);
  const titleAt = t(187.92) + 6;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 110, gap: 50 }}>
      <TimeRuler seconds={FULL_SPAN} width={1560} height={240}>
        <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${(10 / FULL_SPAN) * 100}%` }}>
          <Waveform bars={40} height={200} color={C.qwen} seed="hook" />
        </div>
      </TimeRuler>
      <Title accent={C.qwen} size={64} delay={titleAt}>
        Still four pixels wide.
      </Title>
    </AbsoluteFill>
  );
};
