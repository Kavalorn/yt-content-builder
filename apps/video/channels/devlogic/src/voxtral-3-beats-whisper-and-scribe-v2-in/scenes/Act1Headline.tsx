import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { SlopeChart } from "../../shared/SlopeChart";
import { StageRail } from "../../shared/StageRail";
import { Kicker } from "../../shared/Type";
import { WordErrors } from "../../shared/WordErrors";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FleursBoard } from "../components/FleursBoard";
import { HeroStat } from "../components/HeroStat";
import { GeminiMark, GoogleMark, InitialMark, MistralMark } from "../components/marks";
import { PASSAGE, VOXTRAL_ERRORS, WHISPER_ERRORS, errorsAt, longText } from "../components/passage";
import { off, rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useFade = () => {
  const frame = useCurrentFrame();
  return (at: number, over = 12) => interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });
};

const ModelLabel: React.FC<{ name: string; sub: string; opacity?: number }> = ({ name, sub, opacity = 1 }) => (
  <span style={{ opacity, display: "flex", alignItems: "baseline", gap: 14 }}>
    {name}
    <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>{sub}</span>
  </span>
);

/**
 * The hook: one passage, transcribed twice. The rate is counted, not read —
 * fifteen words flip in Whisper's copy while the voice says "fifteen", four in
 * Voxtral's when it says "four".
 */
export const HundredWords: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();

  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Reveal delay={t(0.2)}>
        <Kicker>Errors per 100 spoken words</Kicker>
      </Reveal>
      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        <WordErrors
          text={PASSAGE}
          errors={WHISPER_ERRORS}
          delay={t(0.38)}
          typeOver={off(1.6)}
          flipAt={t(3.0)}
          flipEvery={5}
          mark={
            <span style={{ opacity: fade(t(2.4)) }}>
              <InitialMark letter="W" />
            </span>
          }
          label={<ModelLabel name="Whisper large-v3" sub="OpenAI" opacity={fade(t(2.4))} />}
          accent={C.gray}
          width={820}
        />
        <WordErrors
          text={PASSAGE}
          errors={VOXTRAL_ERRORS}
          delay={t(0.38)}
          typeOver={off(1.6)}
          flipAt={t(8.4)}
          flipEvery={6}
          mark={<MistralMark delay={t(5.76)} />}
          label={<ModelLabel name="Voxtral Small" sub="Transcribe 3" opacity={fade(t(6.4))} />}
          accent={C.neon}
          width={820}
          style={{
            borderColor: `${C.neon}${fade(t(6.4)) > 0.5 ? "99" : "33"}`,
            boxShadow: fade(t(6.4)) > 0.5 ? glow(C.neon, 0.5) : "0 24px 60px rgba(0,0,0,0.45)",
          }}
        />
      </div>
      <div style={{ display: "flex", gap: 20, height: 56 }}>
        <Chip delay={t(9.6)}>FLEURS benchmark</Chip>
        <Chip delay={t(10.5)}>45 languages</Chip>
      </div>
    </AbsoluteFill>
  );
};

const LONG = 300;
const LONG_TEXT = longText(LONG, "meeting");
const LONG_WHISPER = errorsAt(LONG, 0.149, "whisper");
const LONG_VOXTRAL = errorsAt(LONG, 0.04, "voxtral");

const Verdict: React.FC<{ icon: IconName; text: string; color: string; at: number }> = ({ icon, text, color, at }) => {
  const fade = useFade();
  const p = fade(at);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        marginTop: 26,
        alignSelf: "center",
        padding: "14px 30px",
        borderRadius: 999,
        border: `1px solid ${color}`,
        background: `${color}18`,
        boxShadow: glow(color, 0.5),
        opacity: p,
        translate: `0 ${(1 - p) * 14}px`,
      }}
    >
      <Icon name={icon} size={34} color={color} />
      <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{text}</span>
    </div>
  );
};

/** The same rates over an hour: density of red marks is the whole argument. */
export const OneHourMeeting: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ padding: "110px 110px 70px", justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={t(12.4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="clock" size={30} color={C.neon} />
          <Kicker>One-hour meeting</Kicker>
        </div>
      </Reveal>
      <div style={{ display: "flex", gap: 40 }}>
        {[
          { label: "Whisper large-v3", mark: <InitialMark letter="W" />, errs: LONG_WHISPER, accent: C.gray, every: 1, verdict: { icon: "file" as const, text: "fix line by line", color: C.danger, at: t(16.8) } },
          { label: "Voxtral Small", mark: <MistralMark />, errs: LONG_VOXTRAL, accent: C.neon, every: 3, verdict: { icon: "eye" as const, text: "skim", color: C.neon, at: t(15.0) } },
        ].map((d, i) => (
          <div key={d.label} style={{ display: "flex", flexDirection: "column" }}>
            <WordErrors
              text={LONG_TEXT}
              errors={d.errs}
              abstract
              size={20}
              counter={false}
              delay={t(12.4) + i * 4}
              flipAt={t(13.0)}
              flipEvery={d.every}
              mark={d.mark}
              label={d.label}
              accent={d.accent}
              width={800}
            />
            <Verdict {...d.verdict} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const RivalCard: React.FC<{ marks: React.ReactNode; name: string; sub: string; at: number; beatAt: number }> = ({
  marks,
  name,
  sub,
  at,
  beatAt,
}) => {
  const fade = useFade();
  const p = fade(at);
  const beat = fade(beatAt, 10);
  return (
    <div
      style={{
        width: 380,
        height: 290,
        borderRadius: 24,
        padding: "30px 26px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        background: "linear-gradient(160deg, rgba(42,50,58,0.92), rgba(26,30,35,0.9))",
        border: `1px solid ${C.gray}33`,
        opacity: p * interpolate(beat, [0, 1], [1, 0.78]),
        translate: `0 ${(1 - p) * 20}px`,
      }}
    >
      <div style={{ display: "flex", gap: 14, height: 56, alignItems: "center" }}>{marks}</div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, lineHeight: 1.1 }}>{name}</div>
        <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase", marginTop: 8 }}>
          {sub}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "8px 20px",
          borderRadius: 999,
          background: `${C.neon}1c`,
          border: `1px solid ${C.neon}`,
          opacity: beat,
          translate: `0 ${(1 - beat) * 10}px`,
        }}
      >
        <Icon name="check" size={24} color={C.neon} strokeWidth={2.6} />
        <span style={{ fontFamily: F.mono, fontSize: 20, color: C.neon, letterSpacing: 2.5, textTransform: "uppercase" }}>beaten</span>
      </div>
    </div>
  );
};

/** The launch headline as Mistral wrote it, and the three names it beats. */
export const Headline: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const q = fade(t(18.5), 16);

  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 64 }}>
      <div style={{ maxWidth: 1500, opacity: q, translate: `0 ${(1 - q) * 20}px` }}>
        <div style={{ fontFamily: F.bold, fontSize: 60, lineHeight: 1.18, color: C.white, textAlign: "center" }}>
          <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>“</span>It outperforms Whisper, Scribe v2 and Gemini 3.5
          Transcribe.<span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>”</span>
        </div>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 16, marginTop: 28 }}>
          <MistralMark size={40} delay={t(18.5)} />
          <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2.5, textTransform: "uppercase" }}>
            Mistral · Voxtral 3 announcement
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <RivalCard marks={<InitialMark letter="W" size={52} />} name="Whisper large-v3" sub="OpenAI" at={t(22.6)} beatAt={t(23.6)} />
        <RivalCard marks={<InitialMark letter="E" size={52} />} name="Scribe v2" sub="ElevenLabs" at={t(24.2)} beatAt={t(25.2)} />
        <RivalCard
          marks={
            <>
              <GeminiMark size={52} delay={t(26.7)} />
              <GoogleMark size={46} delay={t(28.5)} />
            </>
          }
          name="Gemini 3.5 Transcribe"
          sub="Google"
          at={t(26.7)}
          beatAt={t(28.0)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Named languages on one side; on the other, what guessing the language costs. */
export const Languages: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const langs = [
    { code: "EN", name: "English", at: t(29.6) },
    { code: "FR", name: "French", at: t(30.2) },
    { code: "ES", name: "Spanish", at: t(30.9) },
  ];
  const legend = [
    { mark: <MistralMark size={38} delay={t(33.0)} />, name: "Voxtral Small", color: C.neon, at: t(33.0) },
    {
      mark: (
        <>
          <GoogleMark size={34} delay={t(35.2)} />
          <GeminiMark size={38} delay={t(35.2)} />
        </>
      ),
      name: "Gemini 3.5 Transcribe",
      color: C.danger,
      at: t(35.2),
    },
  ];

  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 90 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 420 }}>
        <Reveal delay={t(29.5)}>
          <Kicker>Named in the claim</Kicker>
        </Reveal>
        {langs.map((l) => {
          const p = fade(l.at);
          return (
            <div
              key={l.code}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                padding: "22px 30px",
                borderRadius: 20,
                background: `${C.neon}12`,
                border: `1px solid ${C.neon}88`,
                boxShadow: glow(C.neon, 0.4),
                opacity: p,
                translate: `0 ${(1 - p) * 18}px`,
              }}
            >
              <span style={{ fontFamily: F.mono, fontSize: 48, color: C.neon, textShadow: textGlow(C.neon, 0.6), width: 80 }}>{l.code}</span>
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{l.name}</span>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 30, opacity: fade(t(32.4)) }}>
        <div style={{ display: "flex", gap: 50 }}>
          {legend.map((l) => (
            <div key={l.name} style={{ display: "flex", alignItems: "center", gap: 14, opacity: fade(l.at) }}>
              {l.mark}
              <span style={{ fontFamily: F.bold, fontSize: 30, color: l.color }}>{l.name}</span>
            </div>
          ))}
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>
          word error rate · lower is better
        </div>
        <SlopeChart
          series={[
            { label: "Voxtral", from: 4.0, to: 4.1, color: C.neon, at: t(33.2) },
            { label: "Gemini", from: 4.5, to: 6.1, color: C.danger, at: t(35.4) },
          ]}
          columns={["language given", "language guessed"]}
          min={3}
          max={7}
          width={1080}
          height={420}
          delay={t(32.4)}
          drawDuration={off(1.1)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Two more headline numbers, owned by Voxtral alone. */
export const SpeakersPrice: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 56 }}>
      <Reveal delay={t(37.8)}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <MistralMark size={52} delay={t(37.8)} />
          <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>Voxtral Small Transcribe 3</span>
        </div>
      </Reveal>
      <div style={{ display: "flex", gap: 44 }}>
        <HeroStat icon="users" title="Telling speakers apart" value="18.4%" sub="lowest error of every system tested" delay={t(38.2)} />
        <HeroStat icon="dollar" title="One hour of audio" value="$0.24" sub="$0.004 per minute" delay={t(41.4)} />
      </div>
    </AbsoluteFill>
  );
};

/** One row under Voxtral, name withheld, bar for bar the same. */
export const HiddenRow: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const tag = fade(t(47.0));
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: fade(t(44.1)) }}>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2.5, textTransform: "uppercase", marginRight: 10 }}>
          In the headline
        </span>
        {["Whisper", "Scribe v2", "Gemini 3.5 Transcribe"].map((n) => (
          <span
            key={n}
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              border: `1px solid ${C.gray}55`,
              fontFamily: F.bold,
              fontSize: 26,
              color: C.white,
            }}
          >
            {n}
          </span>
        ))}
      </div>

      <FleursBoard
        keys={["small", "microsoft"]}
        at={{ small: t(44.3), microsoft: t(46.0) }}
        shiftAt={t(52.4)}
        max={5}
        ticks={[0, 1, 2, 3, 4, 5]}
        rowHeight={84}
        rowGap={34}
        delay={t(44.2)}
      />

      <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 26px",
            borderRadius: 999,
            border: `1px dashed ${C.qwen}`,
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.qwen,
            opacity: tag,
            translate: `0 ${(1 - tag) * 12}px`,
          }}
        >
          <Icon name="eye" size={26} color={C.qwen} />
          not in the headline
        </div>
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
            opacity: fade(t(50.6)),
          }}
        >
          4.0 = 4.0 · 4.1 = 4.1
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The four questions the rest of the film answers. */
export const Roadmap: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 90 }}>
      <Reveal delay={t(53.8)}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <MistralMark size={64} delay={t(53.8)} />
          <span style={{ fontFamily: F.bold, fontSize: 68, color: C.white, letterSpacing: -0.5 }}>What did the chart prove?</span>
        </div>
      </Reveal>
      <StageRail
        stages={[
          { label: "The claim", sub: "the chart" },
          { label: "The real win", sub: "who said what" },
          { label: "The rounding error", sub: "0.08 points" },
          { label: "The missing name", sub: "row two", accent: C.qwen },
        ]}
        delays={[t(54.6), t(56.0), t(57.5), t(59.6)]}
        width={1640}
        size={32}
      />
    </AbsoluteFill>
  );
};
