import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { ShiftBars } from "../../shared/ShiftBars";
import { SpotlightField } from "../../shared/SpotlightField";
import { Kicker } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FleursBoard } from "../components/FleursBoard";
import { GeminiMark, InitialMark, MicrosoftMark, MistralMark } from "../components/marks";
import { Pill } from "../components/Pill";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useFade = () => {
  const frame = useCurrentFrame();
  return (at: number, over = 12) => interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });
};

/** The row hidden since act 1 gets its name, bar for bar the same as Voxtral's. */
export const RowTwo: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const same = fade(t(226.83));
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: fade(t(218.63)) }}>
        <MistralMark size={40} delay={t(218.63)} />
        <Kicker>Mistral's main chart · row two</Kicker>
      </div>

      <FleursBoard
        keys={["small", "microsoft"]}
        at={{ small: t(218.8), microsoft: t(220.31) }}
        revealAt={t(221.25)}
        focus={{ microsoft: t(221.25) }}
        shiftAt={t(224.87)}
        max={5}
        ticks={[0, 1, 2, 3, 4, 5]}
        rowHeight={84}
        rowGap={34}
        delay={t(218.7)}
      />

      <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
        <div
          style={{
            padding: "12px 26px",
            borderRadius: 999,
            background: `${C.qwen}22`,
            border: `1px solid ${C.qwen}`,
            boxShadow: glow(C.qwen, 0.5),
            fontFamily: F.bold,
            fontSize: 28,
            color: C.white,
            opacity: same,
            translate: `0 ${(1 - same) * 12}px`,
          }}
        >
          4.0 = 4.0 · 4.1 = 4.1
        </div>
        <Pill at={t(229.75)} color={C.neon} icon="check">
          on Mistral's chart
        </Pill>
        <Pill at={t(230.97)} color={C.danger} icon="cross" dashed>
          in the headline
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

const DATASETS: { name: string; sub?: string; icon: IconName; at: number }[] = [
  { name: "VoxPopuli", sub: "European Parliament speeches", icon: "users", at: 239.11 },
  { name: "Earnings-22", sub: "earnings calls", icon: "chart", at: 240.61 },
  { name: "AgentTalk", icon: "chat", at: 242.19 },
];

/** The second leaderboard: what it mixes, then who actually sits above Voxtral. */
export const SecondBoard: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const head = fade(t(235.63), 14);
  return (
    <AbsoluteFill>
      <Phase from={0} to={t(243.3)} style={{ padding: "120px 110px 80px", gap: 60 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ opacity: fade(t(233.15)) }}>
            <Kicker>Second leaderboard on the page</Kicker>
          </div>
          <div style={{ fontFamily: F.bold, fontSize: 84, color: C.white, letterSpacing: -1, opacity: head, translate: `0 ${(1 - head) * 16}px` }}>
            Artificial Analysis <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>WER index</span>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2.5, textTransform: "uppercase", opacity: fade(t(238.25)) }}>
            weighted mix of three sets
          </div>
        </div>
        <div style={{ display: "flex", gap: 40 }}>
          {DATASETS.map((d) => (
            <Panel key={d.name} delay={t(d.at)} width={480} padding={40} style={{ gap: 22, alignItems: "center", textAlign: "center", height: 300, justifyContent: "center" }}>
              <Icon name={d.icon} size={72} color={C.neon} />
              <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{d.name}</div>
              {d.sub ? (
                <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 1.5, textTransform: "uppercase", lineHeight: 1.4 }}>{d.sub}</div>
              ) : null}
            </Panel>
          ))}
        </div>
      </Phase>

      <Phase from={t(243.0)} to={t(263.25) + 30} style={{ padding: "130px 110px 80px" }}>
        <ShiftBars
          title="Artificial Analysis"
          sub="WER index · weighted · lower is better"
          max={4.5}
          ticks={[0, 1, 2, 3, 4]}
          unit="%"
          width={1700}
          labelWidth={500}
          rowHeight={60}
          rowGap={20}
          delay={t(243.1)}
          gap={{ a: 2, b: 3, label: "0.08", at: t(249.07), color: C.qwen }}
          rows={[
            {
              label: "Fun-Realtime-ASR",
              sub: "preview",
              mark: <InitialMark letter="F" />,
              value: 1.73,
              display: "1.73",
              accent: C.qwen,
              at: t(258.97),
              delta: "#1 of 37",
              deltaColor: C.qwen,
              deltaAt: t(260.45),
            },
            {
              label: "AI Transcribe 2",
              sub: "Microsoft",
              mark: <MicrosoftMark />,
              value: 2.04,
              display: "2.04",
              accent: C.qwen,
              at: t(253.89),
              focusAt: t(254.65),
              delta: "ahead of Voxtral",
              deltaColor: C.qwen,
              deltaAt: t(254.65),
            },
            { label: "Voxtral Small", sub: "Transcribe 3 · Mistral", mark: <MistralMark />, value: 2.1, display: "2.10", accent: C.neon, at: t(243.35), focusAt: t(243.6) },
            { label: "Scribe v2", sub: "ElevenLabs", mark: <InitialMark letter="E" />, value: 2.18, display: "2.18", accent: C.gray, at: t(245.15) },
            { label: "Gemini 3.5 Transcribe", sub: "Google", mark: <GeminiMark />, value: 2.6, display: "2.60", accent: C.gray, at: t(250.57) },
            { label: "Whisper large-v3", sub: "OpenAI", mark: <InitialMark letter="W" />, value: 4.07, display: "4.07", accent: C.gray, at: t(252.23) },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

const LIVE_WORDS = "so the next release ships to our customers in March".split(" ");

/** Words landing while the speaker is still mid-sentence. */
const LiveStrip: React.FC<{ delay: number; typeAt: number }> = ({ delay, typeAt }) => {
  const frame = useCurrentFrame();
  const fade = useFade();
  const p = fade(delay, 14);
  const shown = Math.max(0, Math.min(LIVE_WORDS.length, Math.floor((frame - typeAt) / 6) + 1));
  const caret = Math.floor(frame / 15) % 2 === 0;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 36,
        width: 1700,
        padding: "26px 40px",
        borderRadius: 24,
        background: C.bgDeep,
        border: `1px solid ${C.panel}`,
        opacity: p,
        translate: `0 ${(1 - p) * 16}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, flex: "none" }}>
        <div style={{ width: 18, height: 18, borderRadius: 9, background: C.danger, boxShadow: glow(C.danger, 0.8), opacity: 0.55 + 0.45 * Math.abs(Math.sin(frame / 9)) }} />
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.danger, letterSpacing: 3 }}>LIVE</span>
      </div>
      <Waveform bars={26} width={320} height={64} color={C.teal} seed="live" />
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: F.mono, fontSize: 38, color: C.white, whiteSpace: "nowrap", overflow: "hidden" }}>
        {LIVE_WORDS.slice(0, frame >= typeAt ? shown : 0).join(" ")}
        <span style={{ width: 16, height: 44, background: C.neon, boxShadow: glow(C.neon, 0.6), opacity: caret ? 1 : 0 }} />
      </div>
    </div>
  );
};

/** Realtime: Gemini's one run against every Voxtral delay setting. */
export const LiveTranscription: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 44 }}>
      <LiveStrip delay={t(263.4)} typeAt={t(265.05)} />
      <ShiftBars
        title="Live transcription"
        sub="FLEURS · 35 languages · WER · lower is better"
        max={8}
        ticks={[0, 2, 4, 6, 8]}
        unit="%"
        width={1700}
        labelWidth={500}
        rowHeight={56}
        rowGap={18}
        delay={t(267.41)}
        gap={{ a: 0, b: 1, label: "+1.5", at: t(274.3), color: C.qwen }}
        rows={[
          { label: "Gemini 3.5 Realtime", sub: "Google", mark: <GeminiMark />, value: 4.2, accent: C.qwen, at: t(268.09), focusAt: t(270.51) },
          { label: "Voxtral Mini Realtime 3", sub: "2400 ms delay", mark: <MistralMark />, value: 5.7, accent: C.neon, at: t(272.11), focusAt: t(274.01) },
          { label: "Voxtral Mini Realtime 3", sub: "960 ms delay", mark: <MistralMark />, value: 6.0, accent: C.teal, dim: true, at: t(272.4) },
          { label: "Voxtral Mini Realtime 3", sub: "480 ms delay", mark: <MistralMark />, value: 6.4, accent: C.teal, dim: true, at: t(272.65) },
          { label: "Voxtral Mini Realtime 3", sub: "240 ms delay", mark: <MistralMark />, value: 7.4, accent: C.teal, dim: true, at: t(272.9) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The headline as a spotlight on three names; widened, the rest of the field was there all along. */
export const Spotlight: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const credit = fade(t(282.79), 14);
  const beaten = { sub: "named rival", value: "beaten", accent: C.neon };
  return (
    <AbsoluteFill style={{ padding: "110px 140px 70px", justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, height: 56 }}>
        <MistralMark size={40} delay={t(275.5)} />
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, opacity: fade(t(275.5)) }}>“Outperforms Whisper, Scribe v2 and Gemini 3.5 Transcribe”</span>
        <Pill at={t(276.73)} color={C.neon} icon="check">
          true
        </Pill>
      </div>

      <SpotlightField
        width={1640}
        height={620}
        cardWidth={250}
        cardHeight={280}
        delay={t(275.6)}
        beam={[2, 4]}
        widenAt={t(282.79)}
        beamLabel="the headline"
        wideLabel="the full page"
        items={[
          { label: "AI Transcribe 2", sub: "Microsoft · FLEURS", mark: <MicrosoftMark size={56} />, value: "tie" },
          { label: "Fun-Realtime-ASR", sub: "preview · AA index", mark: <InitialMark letter="F" size={56} />, value: "1st" },
          { label: "Whisper large-v3", mark: <InitialMark letter="W" size={56} />, at: t(277.83), ...beaten },
          { label: "Scribe v2", mark: <InitialMark letter="E" size={56} />, at: t(278.05), ...beaten },
          { label: "Gemini 3.5 Transcribe", mark: <GeminiMark size={56} />, at: t(278.29), ...beaten },
          { label: "Gemini 3.5 Realtime", sub: "Google · live", mark: <GeminiMark size={56} />, value: "1st" },
        ]}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "14px 32px",
          borderRadius: 999,
          border: `1px solid ${C.neon}66`,
          background: `${C.neon}10`,
          opacity: credit,
          translate: `0 ${(1 - credit) * 14}px`,
        }}
      >
        <MistralMark size={36} delay={t(282.79)} />
        <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>Every chart here: published by Mistral</span>
      </div>
    </AbsoluteFill>
  );
};
