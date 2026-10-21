import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CostSheet } from "../../shared/CostSheet";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FleursBoard } from "../components/FleursBoard";
import { GeminiMark, InitialMark, MistralMark } from "../components/marks";
import { Pill } from "../components/Pill";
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

const AUDIENCE: { icon: IconName; label: string; verdict: string; color: string }[] = [
  { icon: "globe", label: "Multilingual · who said what", verdict: "strongest case", color: C.neon },
  { icon: "mic", label: "On Whisper large-v3", verdict: "big gain", color: C.neon },
  { icon: "bolt", label: "Building a voice agent", verdict: "with a caveat", color: C.qwen },
  { icon: "check", label: "Happy with Scribe v2", verdict: "small gain", color: C.gray },
];

/**
 * The act's spine: who is watching, and how good a reason each of them has
 * to switch. Rows keep their slot before they arrive, so the board never
 * reflows between scenes; `active` is the viewer the narration is talking to.
 */
const Audience: React.FC<{ at: number[]; active: number; headAt?: number }> = ({ at, active, headAt = 0 }) => {
  const fade = useFade();
  const head = fade(headAt);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: 640, flex: "none" }}>
      <div style={{ fontFamily: F.bold, fontSize: 54, color: C.white, letterSpacing: -0.5, marginBottom: 10, opacity: head, translate: `0 ${(1 - head) * 14}px` }}>
        Who should switch?
      </div>
      {AUDIENCE.map((a, i) => {
        const p = Number.isFinite(at[i]) ? fade(at[i], 14) : 0;
        const on = i === active;
        return (
          <div
            key={a.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "24px 28px",
              borderRadius: 18,
              background: on ? `linear-gradient(90deg, ${a.color}1e, ${C.panel}cc)` : `${C.panel}aa`,
              border: `1px solid ${on ? a.color : C.gray + "22"}`,
              boxShadow: on ? glow(a.color, 0.45) : "none",
              opacity: p * (on ? 1 : 0.45),
              translate: `${(1 - p) * -24}px 0`,
            }}
          >
            <Icon name={a.icon} size={44} color={on ? a.color : C.gray} />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{a.label}</span>
              <span style={{ fontFamily: F.mono, fontSize: 20, color: a.color, letterSpacing: 2, textTransform: "uppercase" }}>{a.verdict}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const StatRow: React.FC<{ icon: IconName; label: string; sub: string; value: string; at: number }> = ({ icon, label, sub, value, at }) => {
  const fade = useFade();
  const p = fade(at, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 26,
        width: 960,
        padding: "26px 36px",
        borderRadius: 20,
        background: "linear-gradient(160deg, rgba(42,50,58,0.92), rgba(26,30,35,0.9))",
        border: `1px solid ${C.neon}44`,
        opacity: p,
        translate: `0 ${(1 - p) * 16}px`,
      }}
    >
      <Icon name={icon} size={52} color={C.neon} />
      <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{label}</span>
        <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>{sub}</span>
      </div>
      <span style={{ fontFamily: F.bold, fontSize: 88, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>{value}</span>
    </div>
  );
};

/** The two strongest reasons to switch: mixed-language audio, and leaving Whisper. */
export const WhoSwitches: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const active = frame >= t(297.22) ? 1 : 0;
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Audience headAt={t(286.48)} at={[t(288.52), t(297.22), Infinity, Infinity]} active={active} />
      <div style={{ position: "relative", width: 1020, height: 760 }}>
        <Phase from={0} to={t(297.1)} style={{ gap: 26 }}>
          <StatRow icon="globe" label="45 languages" sub="FLEURS · language given" value="4.0%" at={t(289.48)} />
          <StatRow icon="phone" label="Callers switch languages" sub="FLEURS · language guessed" value="4.1%" at={t(290.98)} />
          <StatRow icon="users" label="Who said what" sub="cpWER · meetings and calls" value="18.4%" at={t(293.44)} />
        </Phase>
        <Phase from={t(296.9)} to={t(305.8) + 30} style={{ gap: 44 }}>
          <SpeedupBars
            title="Word error rate · FLEURS"
            beforeName="Whisper large-v3"
            afterName="Voxtral Small"
            width={1000}
            labelWidth={300}
            rowHeight={84}
            delay={t(297.5)}
            rows={[
              { label: "Language given", before: 14.9, after: 4.0, beforeLabel: "14.9%", afterLabel: "4.0%", factor: "≈ ¼", at: t(297.78), collapseAt: t(301.66), focus: true },
              { label: "Language guessed", before: 16.0, after: 4.1, beforeLabel: "16.0%", afterLabel: "4.1%", factor: "≈ ¼", at: t(298.18), collapseAt: t(301.9) },
            ]}
          />
          <div style={{ display: "flex", gap: 22 }}>
            <Pill at={t(303.46)} color={C.neon} icon="users">
              + speaker labels
            </Pill>
            <Pill at={t(304.36)} color={C.gray} dashed>
              Whisper: none
            </Pill>
          </div>
        </Phase>
      </div>
    </AbsoluteFill>
  );
};

const ModelCard: React.FC<{ name: string; price: string; priceAt: number; at: number; lit?: boolean; children?: React.ReactNode }> = ({
  name,
  price,
  priceAt,
  at,
  lit,
  children,
}) => {
  const fade = useFade();
  const priceP = fade(priceAt);
  return (
    <div style={{ opacity: lit ? 1 : 0.55 }}>
      <Panel delay={at} accent={C.neon} active={lit} padding={32} style={{ flexDirection: "row", alignItems: "center", gap: 26 }}>
        <MistralMark size={56} delay={at} />
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white, whiteSpace: "nowrap" }}>{name}</span>
        {children}
        <span style={{ display: "flex", alignItems: "baseline", gap: 10, opacity: priceP, translate: `0 ${(1 - priceP) * 12}px` }}>
          <span style={{ fontFamily: F.bold, fontSize: 64, lineHeight: 1, color: lit ? C.neon : C.gray, textShadow: lit ? textGlow(C.neon, 0.8) : "none" }}>{price}</span>
          <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>/ hour</span>
        </span>
      </Panel>
    </div>
  );
};

/** The smaller model: cheaper, and close enough on both boards. */
export const MiniModel: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const index = fade(t(319.8), 14);
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ display: "flex", gap: 36, alignItems: "center" }}>
        <ModelCard name="Voxtral Small" price="$0.24" at={t(306.1)} priceAt={t(306.4)} />
        <ModelCard name="Voxtral Mini" price="$0.21" at={t(308.98)} priceAt={t(312.8)} lit>
          <Pill at={t(311.12)} color={C.neon}>
            4B parameters
          </Pill>
        </ModelCard>
      </div>

      <FleursBoard
        keys={["mini", "gemini", "scribe"]}
        at={{ mini: t(314.9), gemini: t(315.88), scribe: t(317.92) }}
        focus={{ mini: t(315.5) }}
        shiftAt={t(318.6)}
        dim={{ mini: false }}
        accent={{ mini: C.neon }}
        max={7}
        ticks={[0, 2, 4, 6]}
        rowHeight={64}
        rowGap={18}
        delay={t(314.74)}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 50,
          padding: "22px 44px",
          borderRadius: 24,
          background: C.bgDeep,
          border: `1px solid ${C.panel}`,
          opacity: index,
          translate: `0 ${(1 - index) * 16}px`,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2.5, textTransform: "uppercase" }}>AA WER index</span>
        {[
          { mark: <MistralMark size={40} delay={t(319.8)} />, name: "Voxtral Mini", v: "2.22", color: C.neon },
          { mark: <InitialMark letter="E" size={40} />, name: "Scribe v2", v: "2.18", color: C.white },
        ].map((r) => (
          <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {r.mark}
            <span style={{ fontFamily: F.bold, fontSize: 30, color: C.gray }}>{r.name}</span>
            <span style={{ fontFamily: F.bold, fontSize: 52, color: r.color, textShadow: textGlow(r.color, 0.4) }}>{r.v}</span>
          </div>
        ))}
        <Pill at={t(321.3)} color={C.qwen}>
          just behind
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

/** What both batch models share: hints, languages, and where the audio goes. */
export const BothModels: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const head = fade(t(324.74));
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 44 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: head, translate: `0 ${(1 - head) * 14}px` }}>
        <MistralMark size={52} delay={t(324.74)} />
        <span style={{ fontFamily: F.bold, fontSize: 56, color: C.white, letterSpacing: -0.5 }}>Voxtral Small + Voxtral Mini</span>
      </div>

      <div style={{ display: "flex", gap: 40 }}>
        <FeatureCard
          icon={<Icon name="target" size={48} color={C.neon} />}
          title="Key terms"
          value="No fine-tuning"
          sub="context biasing, per request"
          delay={t(325.74)}
          width={780}
        />
        <FeatureCard
          icon={<Icon name="globe" size={48} color={C.neon} />}
          title="Languages"
          value="50+"
          sub="all 24 official EU languages"
          delay={t(328.62)}
          width={780}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Panel delay={t(334.12)} padding={30} style={{ flexDirection: "row", alignItems: "center", gap: 20 }}>
          <Icon name="cloud" size={48} color={C.neon} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Mistral API</span>
            <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>hosted in the EU</span>
          </div>
        </Panel>
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2, textTransform: "uppercase", opacity: fade(t(336.9)) }}>or</span>
        <Panel delay={t(337.24)} padding={30} style={{ flexDirection: "row", alignItems: "center", gap: 20 }}>
          <Icon name="server" size={48} color={C.neon} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Your own machines</span>
            <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>self-deployed</span>
          </div>
        </Panel>
        <ToggleRow label="Keep audio" icon="mic" flipAt={t(340.04)} onColor={C.qwen} width={460} delay={t(338.64)} />
      </div>
    </AbsoluteFill>
  );
};

/** Realtime: fast and cheap enough for an agent, still behind Gemini on accuracy. */
export const VoiceAgent: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const caveat = fade(t(348.46), 14);
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Audience at={[0, 0, t(341.58), Infinity]} active={2} />
      <Panel delay={t(343.18)} accent={C.neon} active width={1020} padding={44} style={{ gap: 34 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <MistralMark size={52} delay={t(343.18)} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Voxtral Mini Transcribe Realtime 3</span>
        </div>
        <div style={{ display: "flex", gap: 80 }}>
          {[
            { value: "< 500 ms", label: "delay, streaming", at: t(345.04) },
            { value: "$0.48", label: "per hour", at: t(346.82) },
          ].map((s) => (
            <div key={s.label} style={{ display: "flex", flexDirection: "column", gap: 10, opacity: fade(s.at), translate: `0 ${(1 - fade(s.at)) * 14}px` }}>
              <span style={{ fontFamily: F.bold, fontSize: 96, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon, 1) }}>{s.value}</span>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>{s.label}</span>
            </div>
          ))}
        </div>
        <div style={{ borderTop: `1px solid ${C.panel}`, paddingTop: 28, display: "flex", alignItems: "center", gap: 36, opacity: caveat, translate: `0 ${(1 - caveat) * 14}px` }}>
          <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase", lineHeight: 1.4 }}>
            live WER
            <br />
            FLEURS 35
          </span>
          {[
            { mark: <GeminiMark size={40} delay={t(348.46)} />, name: "Gemini 3.5 Realtime", v: "4.2", color: C.qwen },
            { mark: <MistralMark size={40} delay={t(348.46)} />, name: "Voxtral best", v: "5.7", color: C.white },
          ].map((r) => (
            <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 14 }}>
              {r.mark}
              <span style={{ fontFamily: F.bold, fontSize: 28, color: C.gray }}>{r.name}</span>
              <span style={{ fontFamily: F.bold, fontSize: 52, color: r.color, textShadow: textGlow(r.color, 0.4) }}>{r.v}</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex" }}>
          <Pill at={t(349.84)} color={C.qwen} icon="alert">
            Gemini stays ahead
          </Pill>
        </div>
      </Panel>
    </AbsoluteFill>
  );
};

const MarginTile: React.FC<{ board: string; voxtral: string; scribe: string; gap: string; at: number }> = ({ board, voxtral, scribe, gap, at }) => {
  const fade = useFade();
  const g = fade(at + 18);
  return (
    <Panel delay={at} width={470} padding={40} style={{ gap: 24, alignItems: "center", textAlign: "center" }}>
      <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2.5, textTransform: "uppercase" }}>{board}</span>
      <div style={{ display: "flex", alignItems: "baseline", gap: 18, fontFamily: F.bold, fontSize: 56 }}>
        <span style={{ color: C.neon }}>{voxtral}</span>
        <span style={{ fontSize: 26, color: C.gray }}>vs</span>
        <span style={{ color: C.white }}>{scribe}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, opacity: g, translate: `0 ${(1 - g) * 12}px` }}>
        <span style={{ fontFamily: F.bold, fontSize: 110, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>{gap}</span>
        <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>the whole gap</span>
      </div>
    </Panel>
  );
};

/** Already on Scribe: the margin, both boards, at its true size. */
export const HappyWithScribe: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Audience at={[0, 0, 0, t(351.26)]} active={3} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34, width: 1020 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: fade(t(351.9)) }}>
          <MistralMark size={44} delay={t(351.9)} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Voxtral Small</span>
          <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, margin: "0 10px" }}>VS</span>
          <InitialMark letter="E" size={44} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Scribe v2</span>
        </div>
        <div style={{ display: "flex", gap: 22 }}>
          <Pill at={t(353.66)} color={C.neon} icon="check">
            real
          </Pill>
          <Pill at={t(354.16)} color={C.gray}>
            small
          </Pill>
        </div>
        <div style={{ display: "flex", gap: 40 }}>
          <MarginTile board="FLEURS" voxtral="4.0" scribe="4.9" gap="0.9" at={t(355.02)} />
          <MarginTile board="AA WER index" voxtral="2.10" scribe="2.18" gap="0.08" at={t(356.4)} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Struck: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const fade = useFade();
  const p = fade(at);
  const strike = fade(at + 8, 10);
  return (
    <div
      style={{
        position: "relative",
        padding: "12px 28px",
        borderRadius: 999,
        border: `1px solid ${C.gray}55`,
        fontFamily: F.bold,
        fontSize: 30,
        color: C.gray,
        opacity: p,
        translate: `0 ${(1 - p) * 12}px`,
      }}
    >
      {children}
      <div style={{ position: "absolute", left: 16, right: 16, top: "50%", height: 3, background: C.danger, transformOrigin: "left", scale: `${strike} 1` }} />
    </div>
  );
};

/** The close: an hour of your own audio in, a 24-cent receipt out. */
export const YourOwnAudio: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <Struck at={t(359.02)}>Mistral's chart</Struck>
        <Struck at={t(360.06)}>this video</Struck>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Panel delay={t(360.8)} padding={36} width={520} style={{ gap: 22 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Kicker delay={t(360.8)}>Your own audio</Kicker>
            <Icon name="mic" size={36} color={C.neon} />
          </div>
          <Waveform bars={30} width={448} height={110} color={C.neon} seed="your-audio" />
          <span style={{ fontFamily: F.mono, fontSize: 64, color: C.white, opacity: fade(t(361.22)) }}>1:00:00</span>
        </Panel>
        <Arrow opacity={fade(t(362.4))} />
        <Panel delay={t(363.14)} accent={C.neon} active padding={36} style={{ alignItems: "center", gap: 18 }}>
          <MistralMark size={84} delay={t(363.14)} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Voxtral Small</span>
          <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>Transcribe 3</span>
        </Panel>
        <Arrow opacity={fade(t(364.0))} />
        <CostSheet
          title="Receipt"
          width={560}
          delay={t(364.1)}
          lines={[{ label: "Transcription", unit: "60 min × $0.004", price: "$0.24", at: t(364.3) }]}
          total="$0.24"
          totalLabel="one hour"
          totalAt={t(365.14)}
        />
      </div>
    </AbsoluteFill>
  );
};
