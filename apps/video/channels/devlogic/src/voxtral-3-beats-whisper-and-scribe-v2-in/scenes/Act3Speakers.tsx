import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { ShiftBars } from "../../shared/ShiftBars";
import { SlopeChart } from "../../shared/SlopeChart";
import { SpeakerLanes } from "../../shared/SpeakerLanes";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { WordErrors } from "../../shared/WordErrors";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { GeminiMark, InitialMark, MicrosoftMark, MistralMark } from "../components/marks";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useFade = () => {
  const frame = useCurrentFrame();
  return (at: number, over = 12) => interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });
};

const Pill: React.FC<{ at: number; color?: string; icon?: IconName; dashed?: boolean; children: React.ReactNode }> = ({
  at,
  color = C.neon,
  icon,
  dashed,
  children,
}) => {
  const fade = useFade();
  const p = fade(at);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 26px",
        borderRadius: 999,
        border: `${dashed ? "2px dashed" : "1px solid"} ${color}`,
        background: `${color}14`,
        fontFamily: F.mono,
        fontSize: 22,
        letterSpacing: 2,
        textTransform: "uppercase",
        color,
        whiteSpace: "nowrap",
        opacity: p,
        translate: `0 ${(1 - p) * 12}px`,
      }}
    >
      {icon ? <Icon name={icon} size={26} color={color} /> : null}
      {children}
    </div>
  );
};

/** A four-person meeting as speaker lanes; then the two ways a word goes wrong. */
export const WhoSaidWhat: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  return (
    <AbsoluteFill style={{ padding: "120px 110px 70px", justifyContent: "center", alignItems: "center", gap: 30 }}>
      <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
        <Pill at={t(141.8)} color={C.gray} icon="check">
          FLEURS · one clean voice
        </Pill>
        <Pill at={t(148.5)} color={C.neon} icon="users">
          Diarization · who said what
        </Pill>
      </div>
      <SpeakerLanes
        speakers={[
          { label: "Ana", accent: C.neon },
          { label: "Ben", accent: "#8B7BF7" },
          { label: "Chen", accent: C.qwen },
          { label: "Dara", accent: "#5FB0FF" },
        ]}
        words={[
          { text: "ship", speaker: 0 },
          { text: "Friday?", speaker: 0, heard: "fry day?" },
          { text: "not", speaker: 1 },
          { text: "yet", speaker: 1, wrong: 2 },
          { text: "billing", speaker: 2 },
          { text: "tests", speaker: 2 },
          { text: "fail", speaker: 2 },
          { text: "since", speaker: 3 },
          { text: "Tuesday", speaker: 3, heard: "choose day" },
          { text: "who", speaker: 0 },
          { text: "owns", speaker: 0 },
          { text: "it?", speaker: 0 },
          { text: "me", speaker: 1, wrong: 3 },
        ]}
        delay={t(144.6)}
        playAt={t(144.8)}
        playOver={100}
        errorsAt={t(157.6)}
        errorEvery={14}
        size={22}
        width={1700}
        laneHeight={108}
        labelWidth={210}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: fade(t(153.6)) }}>
        <MistralMark size={36} delay={t(153.6)} />
        <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase", marginRight: 10 }}>scored on</span>
        <Pill at={t(154.4)} color={C.gray} icon="users">
          AMI meetings
        </Pill>
        <Pill at={t(155.0)} color={C.gray} icon="phone">
          Switchboard calls
        </Pill>
        <Pill at={t(155.4)} color={C.gray} icon="phone">
          CallHome
        </Pill>
        <Pill at={t(155.8)} color={C.gray} icon="users">
          AISHELL-4
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

/** cpWER, all systems Mistral scored; Whisper keeps an empty row. */
export const DiarizationScores: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ padding: "130px 110px 80px", justifyContent: "center", alignItems: "center" }}>
      <ShiftBars
        title="Who said what"
        sub="cpWER · meetings and calls · lower is better"
        max={40}
        ticks={[0, 10, 20, 30, 40]}
        unit="%"
        width={1700}
        labelWidth={500}
        delay={t(161.0)}
        rows={[
          { label: "Voxtral Small", sub: "Transcribe 3 · Mistral", mark: <MistralMark />, value: 18.4, accent: C.neon, at: t(161.3), focusAt: t(161.6) },
          { label: "Voxtral Mini", sub: "Transcribe 3 · Mistral", mark: <MistralMark />, value: 18.6, accent: C.teal, dim: true, at: t(161.9) },
          { label: "Pyannote", sub: "speaker specialist", mark: <InitialMark letter="P" />, value: 19.0, accent: C.white, at: t(167.2) },
          { label: "AI Transcribe 2", sub: "Microsoft", mark: <MicrosoftMark />, value: 20.3, accent: C.qwen, dim: true, redacted: true, at: t(163.0) },
          { label: "Scribe v2", sub: "ElevenLabs", mark: <InitialMark letter="E" />, value: 23.0, accent: C.gray, at: t(163.0) },
          {
            label: "Gemini 3.5 Transcribe",
            sub: "Google",
            mark: <GeminiMark />,
            value: 38.4,
            accent: C.gray,
            at: t(164.2),
            delta: "2.1× Voxtral",
            deltaColor: C.danger,
            deltaAt: t(165.6),
          },
          { label: "Whisper large-v3", sub: "OpenAI", mark: <InitialMark letter="W" />, value: 0, missing: "no speaker labels", accent: C.gray, at: t(172.8) },
        ]}
      />
    </AbsoluteFill>
  );
};

const CALL =
  "Thanks, operator. Joining me today is our CFO, Ingrid Valtonen. Third-quarter revenue at Halvorsen Robotics grew 18%, led by the Kestrel X2 arm and demand from our Nordvik data centers.";

const Recall: React.FC<{ mark: React.ReactNode; name: string; value: string; at: number; color: string; tag?: React.ReactNode }> = ({
  mark,
  name,
  value,
  at,
  color,
  tag,
}) => {
  const fade = useFade();
  const p = fade(at);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      {mark}
      <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{name}</span>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 84,
          lineHeight: 1,
          color,
          textShadow: textGlow(color, 0.7),
          opacity: p,
          translate: `0 ${(1 - p) * 14}px`,
          minWidth: 250,
        }}
      >
        {value}
      </span>
      {tag}
    </div>
  );
};

/** An earnings call: the names a transcript exists for are the ones it misses. */
export const Jargon: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  const row = fade(t(183.0), 14);
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", justifyContent: "center", alignItems: "center", gap: 54 }}>
      <WordErrors
        text={CALL}
        errors={[
          { index: 9, heard: "Val Tonen." },
          { index: 13, heard: "Halverson" },
          { index: 20, heard: "Kestral" },
          { index: 27, heard: "Nord Vic" },
        ]}
        keys={[8, 9, 13, 14, 20, 21, 27]}
        keysAt={t(178.4)}
        flipAt={t(179.8)}
        flipEvery={14}
        counterLabel="key terms missed"
        label="Earnings call"
        sub="Earnings-22 · company, product and people names"
        mark={<Icon name="chart" size={46} color={C.neon} />}
        size={40}
        width={1600}
        delay={t(176.7)}
      />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 70,
          padding: "30px 50px",
          borderRadius: 24,
          background: C.bgDeep,
          border: `1px solid ${C.panel}`,
          opacity: row,
          translate: `0 ${(1 - row) * 18}px`,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2.5, textTransform: "uppercase" }}>key-term recall</span>
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Out of the box</span>
        </div>
        <Recall
          mark={<MistralMark size={44} delay={t(183.0)} />}
          name="Voxtral Small"
          value="81.4%"
          at={t(186.0)}
          color={C.neon}
          tag={
            <Pill at={t(183.8)} color={C.qwen}>
              trails
            </Pill>
          }
        />
        <Recall mark={<InitialMark letter="E" size={44} />} name="Scribe v2" value="84.0%" at={t(188.4)} color={C.white} />
      </div>
    </AbsoluteFill>
  );
};

const KEY_TERMS = new Set(["Valtonen", "Halvorsen", "Kestrel X2", "Nordvik"]);
const HINTS = [
  "Brightline", "Osterman", "Valtonen", "Corvane", "Tidewell",
  "Pellucid", "Marrow AI", "Halvorsen", "Quillon", "Sabeline",
  "Durnhoff", "Vexa", "Arkwright", "Kestrel X2", "Lumen Bay",
  "Torvik", "Callisto", "Brennan", "Nordvik", "Iselin",
];

/** The hint list, decoys and all, and what each model does with it. */
export const TakesAHint: SceneComponent = ({ start }) => {
  const t = rel(start);
  const fade = useFade();
  let decoy = 0;
  return (
    <AbsoluteFill style={{ padding: "120px 110px 80px", flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Panel delay={t(190.4)} width={600} padding={36} style={{ gap: 24 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Terms to expect</span>
          <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase", opacity: fade(t(194.0)) }}>
            + up to 100 decoys
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          {HINTS.map((h) => {
            const key = KEY_TERMS.has(h);
            const at = key ? t(191.4) : t(193.4) + decoy++ * 2;
            const p = fade(at, 10);
            return (
              <div
                key={h}
                style={{
                  padding: "10px 18px",
                  borderRadius: 10,
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: key ? C.neon : `${C.gray}aa`,
                  background: key ? `${C.neon}16` : `${C.panel}aa`,
                  border: `1px solid ${key ? C.neon + "99" : C.gray + "22"}`,
                  boxShadow: key ? glow(C.neon, 0.35) : "none",
                  opacity: p,
                  translate: `0 ${(1 - p) * 8}px`,
                }}
              >
                {h}
              </div>
            );
          })}
        </div>
        <div style={{ borderTop: `1px solid ${C.panel}`, paddingTop: 22, display: "flex", flexDirection: "column", gap: 16, opacity: fade(t(202.6)) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <MistralMark size={36} delay={t(202.6)} />
            <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>Context biasing</span>
          </div>
          <div style={{ display: "flex", gap: 14 }}>
            <Pill at={t(204.9)} color={C.neon}>
              key terms
            </Pill>
            <Pill at={t(206.0)} color={C.neon}>
              free-form text
            </Pill>
          </div>
        </div>
      </Panel>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase", opacity: fade(t(190.6)) }}>
          key-term recall · Earnings-22 · higher is better
        </div>
        <div style={{ display: "flex", gap: 34, height: 44 }}>
          {[
            { mark: <MistralMark size={36} delay={t(194.8)} />, name: "Voxtral Small", color: C.neon, at: t(194.8) },
            { mark: <InitialMark letter="E" size={36} />, name: "Scribe v2", color: C.white, at: t(197.7) },
            { mark: <GeminiMark size={36} delay={t(200.0)} />, name: "Gemini 3.5 Transcribe", color: C.gray, at: t(200.0) },
          ].map((l) => (
            <div key={l.name} style={{ display: "flex", alignItems: "center", gap: 12, opacity: fade(l.at) }}>
              {l.mark}
              <span style={{ fontFamily: F.bold, fontSize: 26, color: l.color }}>{l.name}</span>
            </div>
          ))}
        </div>
        <SlopeChart
          series={[
            { label: "Voxtral", from: 81.4, to: 94.6, color: C.neon, at: t(194.8) },
            { label: "Scribe", from: 84.0, to: 94.3, color: C.white, at: t(197.7) },
            { label: "Gemini", from: 80.9, to: 87.3, color: C.gray, at: t(200.0) },
          ]}
          columns={["no hints", "with hints"]}
          min={78}
          max={98}
          width={1000}
          height={480}
          delay={t(190.6)}
          drawDuration={36}
        />
        <div style={{ position: "relative", width: 1000, height: 60 }}>
          <div style={{ position: "absolute", left: 330, translate: "-50% 0" }}>
            <Pill at={t(207.6)} color={C.qwen}>
              raw model · behind
            </Pill>
          </div>
          <div style={{ position: "absolute", left: 670, translate: "-50% 0" }}>
            <Pill at={t(209.8)} color={C.neon} icon="check">
              with a hint · ahead
            </Pill>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The film's one like-and-subscribe beat (rule 14). */
export const Subscribe: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(212.0)}>
        <SubscribeCard delay={t(212.0)} likeAt={t(214.3)} pressAt={t(214.9)} />
      </Reveal>
    </AbsoluteFill>
  );
};
