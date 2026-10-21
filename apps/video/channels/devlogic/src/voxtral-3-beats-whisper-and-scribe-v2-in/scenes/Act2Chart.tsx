import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { MacroAverage } from "../../shared/MacroAverage";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Kicker } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, mixHex, textGlow } from "../../shared/theme";
import { FleursBoard } from "../components/FleursBoard";
import { GeminiMark, InitialMark, MistralMark } from "../components/marks";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useFade = () => {
  const frame = useCurrentFrame();
  return (at: number, over = 12) => interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });
};

const Arrow: React.FC<{ opacity: number }> = ({ opacity }) => (
  <svg width={56} height={30} style={{ opacity, flex: "none" }}>
    <path d="M2 15h46M38 5l12 10-12 10" stroke={C.teal} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The seven entrants, the hidden one already among them. */
const SevenMarks: React.FC<{ delay: number; size?: number }> = ({ delay, size = 50 }) => {
  const fade = useFade();
  const marks = [
    <MistralMark key="s" size={size} />,
    <div key="m" style={{ width: size, height: size, borderRadius: size / 2, border: `2px dashed ${C.qwen}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.bold, fontSize: size * 0.5, color: C.qwen }}>
      ?
    </div>,
    <MistralMark key="mi" size={size} />,
    <GeminiMark key="g" size={size} />,
    <InitialMark key="e" letter="E" size={size} />,
    <InitialMark key="gp" letter="G" size={size} />,
    <InitialMark key="w" letter="W" size={size} />,
  ];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center", width: size * 4 + 16 * 3 }}>
      {marks.map((m, i) => (
        <div key={i} style={{ opacity: fade(delay + i * 4), translate: `0 ${(1 - fade(delay + i * 4)) * 10}px` }}>
          {m}
        </div>
      ))}
    </div>
  );
};

const StepCard: React.FC<{ at: number; title: string; sub: string; children: React.ReactNode }> = ({ at, title, sub, children }) => (
  <Panel delay={at} width={360} padding={30} style={{ height: 380, alignItems: "center", justifyContent: "space-between", textAlign: "center" }}>
    <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
    <div>
      <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{title}</div>
      <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 1.5, textTransform: "uppercase", marginTop: 10, lineHeight: 1.4 }}>
        {sub}
      </div>
    </div>
  </Panel>
);

/** How the chart was made: who, on what, in how many languages, scored how. */
export const BenchSetup: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const rule = fade(t(75.8), 16);

  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 56 }}>
      <Reveal delay={t(64.0)}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <MistralMark size={40} delay={t(64.0)} />
          <Kicker>Mistral's own benchmark run</Kicker>
        </div>
      </Reveal>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <StepCard at={t(66.4)} title="7 models" sub="one row each">
          <SevenMarks delay={t(66.6)} />
        </StepCard>
        <Arrow opacity={fade(t(67.8))} />
        <StepCard at={t(67.9)} title="FLEURS" sub="sentences read aloud">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <Icon name="mic" size={64} color={C.neon} />
            <Waveform bars={22} width={260} height={80} color={C.neon} seed="fleurs" />
          </div>
        </StepCard>
        <Arrow opacity={fade(t(71.0))} />
        <StepCard at={t(71.1)} title="45 languages" sub="supported by all seven">
          <div style={{ fontFamily: F.bold, fontSize: 150, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon, 1) }}>45</div>
        </StepCard>
        <Arrow opacity={fade(t(73.6))} />
        <StepCard at={t(73.7)} title="Word error rate" sub="WER">
          <div style={{ fontFamily: F.mono, fontSize: 56, color: C.white, lineHeight: 1.2 }}>
            <span style={{ color: C.danger }}>errors</span>
            <div style={{ height: 3, background: C.gray, margin: "8px 0" }} />
            <span>words</span>
          </div>
        </StepCard>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 26,
          padding: "16px 36px",
          borderRadius: 999,
          border: `1px solid ${C.neon}66`,
          background: `${C.neon}10`,
          opacity: rule,
          translate: `0 ${(1 - rule) * 14}px`,
        }}
      >
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>per 100 words</span>
        <span style={{ width: 2, height: 34, background: C.gray + "55" }} />
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.neon, display: "flex", alignItems: "center", gap: 12 }}>
          <svg width={26} height={30}>
            <path d="M13 2v24M4 17l9 9 9-9" stroke={C.neon} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          lower is better
        </span>
      </div>
    </AbsoluteFill>
  );
};

const CallCard: React.FC<{ at: number; state: string; given: boolean; lineAt: number }> = ({ at, state, given, lineAt }) => {
  const fade = useFade();
  const line = fade(lineAt, 14);
  const tint = given ? C.neon : C.qwen;
  const mono: React.CSSProperties = { fontFamily: F.mono, fontSize: 38, lineHeight: 1.6, color: C.white, whiteSpace: "pre" };
  return (
    <Panel delay={at} accent={tint} active width={720} padding={44} style={{ gap: 28 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: tint, letterSpacing: 3, textTransform: "uppercase" }}>{state}</span>
        <Waveform bars={14} width={150} height={40} color={tint} seed={state} />
      </div>
      <div style={{ padding: "26px 30px", borderRadius: 16, background: C.bgDeep, border: `1px solid ${C.panel}` }}>
        <div style={mono}>
          <span style={{ color: C.neon }}>transcribe</span>(
        </div>
        <div style={mono}>
          {"  "}audio=<span style={{ color: C.qwen }}>"call.wav"</span>,
        </div>
        <div
          style={{
            ...mono,
            margin: "0 -14px",
            padding: "0 14px",
            borderRadius: 8,
            background: given ? `${C.neon}${line > 0.5 ? "22" : "00"}` : "transparent",
            border: given ? "none" : `2px dashed ${C.qwen}${line > 0.5 ? "aa" : "00"}`,
            opacity: given ? 1 : 0.9,
          }}
        >
          {given ? (
            <>
              {"  "}language=<span style={{ color: C.qwen }}>"fr"</span>,
            </>
          ) : (
            <span style={{ color: C.qwen, opacity: line }}>{"  "}language = ?</span>
          )}
        </div>
        <div style={mono}>)</div>
      </div>
    </Panel>
  );
};

/** The two runs every model got: the same call, with and without the language code. */
export const TwoRuns: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const twice = fade(t(78.5));
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 54 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: twice, translate: `0 ${(1 - twice) * 14}px` }}>
        <Kicker>Every model</Kicker>
        <span style={{ fontFamily: F.bold, fontSize: 72, color: C.neon, textShadow: textGlow(C.neon, 0.8), lineHeight: 1 }}>×2</span>
      </div>
      <div style={{ display: "flex", gap: 50 }}>
        <CallCard at={t(80.2)} state="language given" given lineAt={t(84.4)} />
        <CallCard at={t(82.0)} state="language guessed" given={false} lineAt={t(86.3)} />
      </div>
    </AbsoluteFill>
  );
};

/** Mistral's main chart, read row by row, then switched to "guessed". */
export const FleursChart: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const red = interpolate(frame, [t(106.1), t(106.9)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ padding: "130px 110px 80px", justifyContent: "center", alignItems: "center" }}>
      <FleursBoard
        delay={t(88.6)}
        at={{ small: t(90.3), microsoft: t(90.5), mini: t(92.0), gemini: t(92.0), scribe: t(93.5), gpt: t(94.9), whisper: t(97.0) }}
        shiftAt={t(98.7)}
        shift={{ small: t(100.0), microsoft: t(100.0), mini: t(100.0), gpt: t(100.0), scribe: t(102.1), whisper: t(104.3), gemini: t(106.1) }}
        focus={{ small: t(100.0), gemini: t(106.1) }}
        accent={{ gemini: mixHex(C.gray, C.danger, red) }}
        delta={{ gemini: { label: "+36%", color: C.danger }, small: { label: "+0.1", color: C.neon }, scribe: { label: "±0", color: C.gray } }}
      />
    </AbsoluteFill>
  );
};

const SourceCard: React.FC<{ at: number; icon: IconName; title: string; seeds: string[] }> = ({ at, icon, title, seeds }) => {
  const fade = useFade();
  return (
    <Panel delay={at} width={720} padding={40} style={{ gap: 26 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Icon name={icon} size={46} color={C.neon} />
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{title}</span>
      </div>
      {seeds.map((s, i) => (
        <div key={s} style={{ display: "flex", alignItems: "center", gap: 22, opacity: fade(at + 6 + i * 5) }}>
          <Waveform bars={26} width={420} height={56} color={C.teal} seed={s} />
          <span
            style={{
              padding: "8px 18px",
              borderRadius: 999,
              border: `2px dashed ${C.qwen}`,
              fontFamily: F.mono,
              fontSize: 24,
              color: C.qwen,
              whiteSpace: "nowrap",
            }}
          >
            lang: ?
          </span>
        </div>
      ))}
    </Panel>
  );
};

/** Why the guessed column is the one that counts: real audio has no label on it. */
export const Unlabeled: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const rows = [
    { name: "Voxtral Small", mark: <MistralMark size={40} />, v: "4.1", color: C.neon },
    { name: "Scribe v2", mark: <InitialMark letter="E" size={40} />, v: "4.9", color: C.white },
    { name: "Gemini 3.5 Transcribe", mark: <GeminiMark size={40} />, v: "6.1", color: C.danger },
  ];
  const col = fade(t(116.4), 16);
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div style={{ display: "flex", gap: 44 }}>
        <SourceCard at={t(113.4)} icon="phone" title="Call center" seeds={["call-a"]} />
        <SourceCard at={t(115.0)} icon="globe" title="Multilingual app" seeds={["app-a"]} />
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 40,
          padding: "26px 44px",
          borderRadius: 24,
          background: C.bgDeep,
          border: `1px solid ${C.qwen}77`,
          boxShadow: glow(C.qwen, 0.4),
          opacity: col,
          translate: `0 ${(1 - col) * 18}px`,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.qwen, letterSpacing: 3, textTransform: "uppercase" }}>language guessed</span>
        {rows.map((r) => (
          <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {r.mark}
            <span style={{ fontFamily: F.bold, fontSize: 28, color: C.gray }}>{r.name}</span>
            <span style={{ fontFamily: F.bold, fontSize: 52, color: r.color, textShadow: textGlow(r.color, 0.5) }}>{r.v}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const LANGS =
  "AR BN BG CA ZH CS DA NL EN ET FI FR DE EL GU HI HU IS ID IT JA KN KO LV LT MK MS ML MR NO FA PL PT RO RU SK SL ES SV FIL TE TH TR UK VI".split(" ");

/** Named in the claim, never scored on their own: everything pours into one average. */
export const NoSeparateScore: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const quote = fade(t(120.5), 14);
  const none = fade(t(122.6), 12);
  return (
    <AbsoluteFill style={{ padding: "110px 110px 60px", justifyContent: "center", alignItems: "center", gap: 100 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40, height: 60 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: quote, translate: `0 ${(1 - quote) * 12}px` }}>
          <MistralMark size={40} delay={t(120.5)} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>“including in English, French and Spanish”</span>
        </div>
        <div
          style={{
            padding: "10px 24px",
            borderRadius: 999,
            border: `2px dashed ${C.danger}`,
            fontFamily: F.mono,
            fontSize: 24,
            color: C.danger,
            letterSpacing: 2,
            textTransform: "uppercase",
            opacity: none,
            translate: `0 ${(1 - none) * 12}px`,
          }}
        >
          own score: none
        </div>
      </div>
      <MacroAverage
        members={LANGS}
        cols={9}
        delay={t(118.6)}
        fillOver={20}
        groups={[
          { members: ["EN", "FR", "ES"], at: t(118.9), tag: "named in the claim", color: C.neon },
          { members: ["BN", "FI", "TE"], at: t(127.5), tag: "Bengali · Finnish · Telugu", color: C.teal },
        ]}
        valueAt={t(125.4)}
        pourAt={t(128.2)}
        pourOver={46}
        value="4.0"
        valueLabel="One FLEURS average"
        valueSub="Voxtral Small · language given"
      />
    </AbsoluteFill>
  );
};

/** The headline, restated with the qualifiers the chart supports. */
export const HonestVersion: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const head = fade(t(130.5), 16);
  const lines: { icon: IconName; text: React.ReactNode; at: number; color: string }[] = [
    { icon: "globe", text: "across 45 languages, on average", at: t(132.4), color: C.neon },
    { icon: "ear", text: "biggest lead when it has to guess the language", at: t(134.8), color: C.neon },
    {
      icon: "eye",
      text: (
        <span style={{ display: "flex", alignItems: "center", gap: 18 }}>
          among the rivals Mistral named
          {["Whisper", "Scribe v2", "Gemini 3.5"].map((n) => (
            <span key={n} style={{ padding: "6px 16px", borderRadius: 999, border: `1px solid ${C.gray}55`, fontSize: 24, color: C.gray }}>
              {n}
            </span>
          ))}
          <span
            style={{
              width: 46,
              height: 46,
              borderRadius: 23,
              border: `2px dashed ${C.qwen}`,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
              color: C.qwen,
            }}
          >
            ?
          </span>
        </span>
      ),
      at: t(139.4),
      color: C.qwen,
    },
  ];

  return (
    <AbsoluteFill style={{ padding: "120px 140px 80px", justifyContent: "center", alignItems: "flex-start", gap: 30 }}>
      <Reveal delay={t(130.4)}>
        <Kicker>The honest version</Kicker>
      </Reveal>
      <div style={{ display: "flex", alignItems: "center", gap: 24, opacity: head, translate: `0 ${(1 - head) * 18}px`, marginBottom: 20 }}>
        <MistralMark size={70} delay={t(130.5)} />
        <span style={{ fontFamily: F.bold, fontSize: 92, color: C.white, letterSpacing: -1 }}>
          Voxtral Small: <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>fewest errors</span>
        </span>
      </div>
      {lines.map((l, i) => {
        const p = fade(l.at, 14);
        return (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 24,
              padding: "18px 30px",
              borderLeft: `4px solid ${l.color}`,
              background: `linear-gradient(90deg, ${l.color}16, transparent)`,
              opacity: p,
              translate: `0 ${(1 - p) * 14}px`,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 34, color: l.color }}>+</span>
            <Icon name={l.icon} size={40} color={l.color} />
            <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{l.text}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
