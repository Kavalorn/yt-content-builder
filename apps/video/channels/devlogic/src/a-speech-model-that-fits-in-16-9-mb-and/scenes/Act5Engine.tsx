import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CodeBlock } from "../../shared/CodeBlock";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { MirrorFork } from "../../shared/MirrorFork";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FileGlyph } from "../components/FileStack";
import { LANGUAGES, WHISPER, WHISTLE } from "../components/palette";
import { Pill } from "../components/Pill";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useP = (at: number, dur = 14) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });
};

const Arrow: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <svg width={56} height={30} viewBox="0 0 56 30" style={{ opacity, flexShrink: 0 }}>
    <path d="M2 15 H46 M34 4 L50 15 L34 26" stroke={C.gray} strokeWidth={3} fill="none" />
  </svg>
);

/** A model cartridge sliding into the engine. */
const Cartridge: React.FC<{ icon: IconName; name: string; sub: string; accent: string; at: number }> = ({
  icon,
  name,
  sub,
  accent,
  at,
}) => {
  const p = useP(at, 16);
  return (
    <div
      style={{
        width: 440,
        height: 190,
        borderRadius: 16,
        border: `2px solid ${accent}`,
        background: `linear-gradient(160deg, ${accent}22, ${C.bg}ee)`,
        boxShadow: glow(accent, 0.3),
        display: "flex",
        alignItems: "center",
        gap: 28,
        padding: "0 40px",
        boxSizing: "border-box",
        opacity: p,
        translate: `0px ${(1 - p) * -60}px`,
      }}
    >
      <Icon name={icon} size={70} color={accent} />
      <div>
        <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white }}>{name}</div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 6 }}>{sub}</div>
      </div>
    </div>
  );
};

/**
 * One runtime, two models: the C++ engine drawn as a housing with two slots,
 * the text model already in one and Whistle dropping into the other, then the
 * three ways the same binary can run.
 */
export const Engine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const boxP = useP(r(288.4), 18);
  const arrowP = useP(r(298.7));
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(287.6)}>The engine around it</Kicker>
      <div style={{ height: 50 }} />
      <div
        style={{
          position: "relative",
          width: 1180,
          padding: "70px 60px 50px",
          boxSizing: "border-box",
          borderRadius: 24,
          border: `1.5px solid ${C.teal}`,
          background: `${C.panel}88`,
          display: "flex",
          justifyContent: "center",
          gap: 60,
          opacity: boxP,
          translate: `0px ${(1 - boxP) * 20}px`,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -26,
            left: 50,
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "8px 22px",
            borderRadius: 10,
            background: C.bg,
            border: `1.5px solid ${C.teal}`,
            fontFamily: F.mono,
            fontSize: 30,
            color: C.white,
          }}
        >
          <Icon name="cpu" size={32} color={WHISTLE} />
          C++ engine
        </div>
        <Cartridge icon="chat" name="Needle" sub="text model" accent={C.teal} at={r(292.9)} />
        <Cartridge icon="mic" name="Whistle" sub="speech model" accent={WHISTLE} at={r(293.7)} />
      </div>
      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 26 }}>
        <Pill icon="layers" delay={r(295.2)} size={30}>
          same container
        </Pill>
        <Pill icon="sliders" delay={r(296.4)} size={30}>
          same quantization
        </Pill>
      </div>
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Pill icon="file" delay={r(298.4)} size={34} accent={C.white}>
          1 binary
        </Pill>
        <Arrow opacity={arrowP} />
        <Pill icon="mic" delay={r(299.0)} size={34} solid>
          speech
        </Pill>
        <Pill icon="chat" delay={r(299.5)} size={34} solid>
          text
        </Pill>
        <Pill icon="layers" delay={r(300.0)} size={34} solid>
          both
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

const STAGES: { icon: IconName; label: string; at: number }[] = [
  { icon: "mic", label: "Raw audio", at: 302.0 },
  { icon: "file", label: "Transcribe", at: 303.9 },
  { icon: "target", label: "Match tools", at: 305.4 },
  { icon: "link", label: "JSON", at: 307.4 },
];

/**
 * Voice to function call in one call. The four stages land on their words;
 * the transcript stage then greys out and is marked internal, which is the
 * point — and the output is shown as the shape a caller receives, flagged as
 * an example rather than the engine's literal schema.
 */
export const VoiceToTool: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const hide = interpolate(frame, [r(309.9), r(310.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(301.2)}>One call</Kicker>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        {STAGES.map((s, i) => {
          const p = interpolate(frame, [r(s.at), r(s.at) + 14], [0, 1], { ...clamp, easing: EASE });
          const internal = i === 1 ? hide : 0;
          const last = i === STAGES.length - 1;
          return (
            <React.Fragment key={s.label}>
              {i > 0 ? <Arrow opacity={p} /> : null}
              <div
                style={{
                  position: "relative",
                  width: 300,
                  height: 170,
                  borderRadius: 18,
                  border: `${internal > 0.5 ? "1.5px dashed" : "1.5px solid"} ${last ? WHISTLE : internal > 0.5 ? `${C.gray}66` : C.teal}`,
                  background: last ? `${WHISTLE}18` : `${C.panel}cc`,
                  boxShadow: last ? glow(WHISTLE, 0.35) : "none",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 16,
                  opacity: p * (1 - internal * 0.55),
                  translate: `0px ${(1 - p) * 18}px`,
                }}
              >
                <Icon name={s.icon} size={56} color={last ? WHISTLE : C.white} />
                <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{s.label}</div>
                {i === 1 ? (
                  <div
                    style={{
                      position: "absolute",
                      top: -20,
                      fontFamily: F.mono,
                      fontSize: 20,
                      letterSpacing: 2,
                      color: C.bg,
                      background: C.gray,
                      padding: "4px 12px",
                      borderRadius: 6,
                      opacity: hide,
                    }}
                  >
                    INTERNAL
                  </div>
                ) : null}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <CodeBlock
          title="example output"
          delay={r(308.0)}
          width={820}
          size={28}
          lines={[
            { text: "{" },
            { text: '"function_calls": [', indent: 1 },
            { text: '{ "name": "set_timer",', indent: 2, mark: "good" },
            { text: '"arguments": { "minutes": 10 } }', indent: 3, mark: "good" },
            { text: "]", indent: 1 },
            { text: "}" },
          ]}
        />
        <Pill icon="lock" delay={r(313.6)} size={34} solid>
          on device
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

const Card: React.FC<{ title: string; icon: IconName; at: number; children: React.ReactNode }> = ({
  title,
  icon,
  at,
  children,
}) => {
  const p = useP(at, 16);
  return (
    <div
      style={{
        width: 530,
        height: 520,
        borderRadius: 22,
        border: `1.5px solid ${WHISTLE}55`,
        background: `linear-gradient(160deg, ${C.panel}f0, ${C.bg}f0)`,
        padding: "34px 36px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 30,
        opacity: p,
        translate: `0px ${(1 - p) * 26}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Icon name={icon} size={40} color={WHISTLE} />
        <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{title}</div>
      </div>
      <div style={{ flex: 1, position: "relative" }}>{children}</div>
    </div>
  );
};

/** Word timings drawn as brackets on a time axis, with a confidence bar per word. */
const WordTimes: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const words = [
    { w: "lights", x: 0, len: 150, prob: 0.97 },
    { w: "on", x: 175, len: 70, prob: 0.9 },
    { w: "please", x: 270, len: 180, prob: 0.82 },
  ];
  return (
    <div style={{ position: "relative", height: 330 }}>
      {words.map((wd, i) => {
        const p = interpolate(frame, [at + i * 8, at + i * 8 + 14], [0, 1], { ...clamp, easing: EASE });
        return (
          <div key={wd.w} style={{ position: "absolute", left: wd.x, top: 40, width: wd.len, opacity: p }}>
            <div
              style={{
                padding: "10px 0",
                borderRadius: 10,
                textAlign: "center",
                background: `${C.white}12`,
                border: `1px solid ${C.white}44`,
                fontFamily: F.mono,
                fontSize: 26,
                color: C.white,
              }}
            >
              {wd.w}
            </div>
            {/* start / end bracket */}
            <div
              style={{
                marginTop: 18,
                height: 18,
                border: `2.5px solid ${WHISTLE}`,
                borderTop: "none",
                borderRadius: "0 0 6px 6px",
                transformOrigin: "left center",
                scale: `${p} 1`,
              }}
            />
            {/* probability */}
            <div style={{ marginTop: 28, height: 10, borderRadius: 5, background: `${C.gray}33` }}>
              <div
                style={{
                  width: `${wd.prob * 100 * p}%`,
                  height: "100%",
                  borderRadius: 5,
                  background: C.teal,
                }}
              />
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 20,
          display: "flex",
          gap: 26,
          fontFamily: F.mono,
          fontSize: 22,
          color: C.gray,
          opacity: interpolate(frame, [at + 30, at + 44], [0, 1], clamp),
        }}
      >
        <span style={{ color: WHISTLE }}>start</span>
        <span style={{ color: WHISTLE }}>end</span>
        <span style={{ color: C.teal }}>probability</span>
      </div>
    </div>
  );
};

/** Names pushed up the search by a bias bar that grows on the line. */
const NameBoost: React.FC<{ at: number; growAt: number }> = ({ at, growAt }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 54, paddingTop: 30 }}>
      {["Siobhan", "Krzysztof"].map((n, i) => {
        const p = interpolate(frame, [at + i * 14, at + i * 14 + 14], [0, 1], { ...clamp, easing: EASE });
        const grow = interpolate(frame, [growAt + i * 6, growAt + i * 6 + 24], [0.25, 0.92], { ...clamp, easing: EASE });
        return (
          <div key={n} style={{ opacity: p, translate: `0px ${(1 - p) * 14}px` }}>
            <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{n}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14 }}>
              <div style={{ flex: 1, height: 16, borderRadius: 8, background: `${C.gray}33` }}>
                <div
                  style={{
                    width: `${grow * 100}%`,
                    height: "100%",
                    borderRadius: 8,
                    background: `linear-gradient(90deg, ${C.teal}, ${WHISTLE})`,
                    boxShadow: glow(WHISTLE, 0.3),
                  }}
                />
              </div>
              <Icon name="bolt" size={30} color={WHISTLE} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** An embedding matrix filling one row per 80 ms step. */
const EmbedRows: React.FC<{ at: number; labelAt: number }> = ({ at, labelAt }) => {
  const frame = useCurrentFrame();
  const rows = 11;
  const cols = 16;
  const shown = Math.max(0, Math.min(rows, Math.floor((frame - at) / 4)));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {Array.from({ length: rows }, (_, y) => (
          <div key={y} style={{ display: "flex", gap: 4, opacity: y < shown ? 1 : 0.08 }}>
            {Array.from({ length: cols }, (_, x) => {
              const v = 0.5 + 0.5 * Math.sin(x * 1.3 + y * 0.7) * Math.cos(x * 0.4 - y * 1.1);
              return (
                <div
                  key={x}
                  style={{ width: 24, height: 20, borderRadius: 3, background: WHISTLE, opacity: 0.15 + v * 0.8 }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 24,
          color: WHISTLE,
          opacity: interpolate(frame, [labelAt, labelAt + 12], [0, 1], clamp),
        }}
      >
        1 row / 80 ms
      </div>
    </div>
  );
};

/** Three extra outputs, one card each, landing on the sentence that names it. */
export const Extras: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 40 }}>
        <Card title="Word timestamps" icon="clock" at={r(316.0)}>
          <WordTimes at={r(316.8)} />
        </Card>
        <Card title="Name boosting" icon="target" at={r(321.4)}>
          <NameBoost at={r(322.3)} growAt={r(323.4)} />
        </Card>
        <Card title="Speech embeddings" icon="layers" at={r(325.9)}>
          <EmbedRows at={r(326.6)} labelAt={r(328.2)} />
        </Card>
      </div>
    </AbsoluteFill>
  );
};

const PLATFORMS: { name: string; at: number; logo?: string }[] = [
  { name: "macOS", at: 333.6 },
  { name: "Linux", at: 334.3, logo: "linux" },
  { name: "Android", at: 334.8 },
  { name: "iOS", at: 335.4 },
  { name: "watchOS", at: 335.9 },
  { name: "Windows on ARM", at: 336.6 },
  { name: "RISC-V", at: 337.5 },
  { name: "MIPS", at: 338.1 },
  { name: "Browser", at: 338.6 },
  { name: "WebAssembly", at: 339.2, logo: "webassembly" },
];

/**
 * The count first, then the families named in the narration as tiles, each
 * on its word. Linux and WebAssembly carry their own marks above the name;
 * every other tile is type only.
 */
export const Targets: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div style={{ fontFamily: F.display, fontSize: 240, lineHeight: 1, color: C.white, textShadow: textGlow(WHISTLE, 0.9) }}>
            <CountUp to={17} delay={r(331.1)} duration={30} />
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 26,
              color: C.gray,
              letterSpacing: 3,
              opacity: interpolate(frame, [r(331.6), r(332.1)], [0, 1], clamp),
            }}
          >
            PREBUILT TARGETS
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 230px)", gap: 18 }}>
          {PLATFORMS.map((p) => {
            const e = interpolate(frame, [r(p.at), r(p.at) + 12], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={p.name}
                style={{
                  height: 190,
                  borderRadius: 16,
                  border: `1.5px solid ${e > 0.5 ? `${WHISTLE}88` : `${C.gray}33`}`,
                  background: `linear-gradient(160deg, ${C.panel}ee, ${C.bg}ee)`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 16,
                  opacity: 0.25 + e * 0.75,
                  translate: `0px ${(1 - e) * 14}px`,
                }}
              >
                {p.logo ? <Logo name={p.logo} dir="yt-video-45" size={64} delay={r(p.at)} /> : null}
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: p.name.length > 10 ? 26 : 32,
                    color: e > 0.5 ? C.white : C.gray,
                    textAlign: "center",
                  }}
                >
                  {p.name}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Name: React.FC<{ label: string; color: string }> = ({ label, color }) => (
  <span style={{ fontFamily: F.bold, fontSize: 40, color }}>{label}</span>
);

/**
 * The whole API as three named slots that fill on the words, then the
 * compare command as one clip mirrored into three models at once.
 */
export const Api: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fns = [
    { name: "load", at: 342.9 },
    { name: "transcribe", at: 343.35 },
    { name: "embed", at: 343.85 },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(340.4)}>Speech API</Kicker>
      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 34 }}>
        {fns.map((f, i) => {
          const slot = interpolate(frame, [r(340.6) + i * 4, r(340.6) + i * 4 + 12], [0, 1], { ...clamp, easing: EASE });
          const fill = interpolate(frame, [r(f.at), r(f.at) + 10], [0, 1], { ...clamp, easing: EASE });
          return (
            <div
              key={f.name}
              style={{
                width: 400,
                height: 130,
                borderRadius: 16,
                border: `1.5px solid ${fill > 0.5 ? WHISTLE : `${C.gray}44`}`,
                background: fill > 0.5 ? `${WHISTLE}14` : `${C.bgDeep}aa`,
                boxShadow: fill > 0.5 ? glow(WHISTLE, 0.3) : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: 46,
                color: C.white,
                opacity: slot,
              }}
            >
              <span style={{ opacity: fill, translate: `0px ${(1 - fill) * 10}px` }}>{f.name}()</span>
            </div>
          );
        })}
      </div>
      <div style={{ height: 60 }} />
      <MirrorFork
        source="compare"
        sourceSub="one clip"
        delay={r(344.6)}
        flowAt={r(346.6)}
        width={1400}
        height={400}
        sourceWidth={300}
        nodeWidth={360}
        targets={[
          { node: <Name label="Whistle" color={WHISTLE} />, y: 0.17, accent: WHISTLE, at: r(345.5) },
          { node: <Name label="Whisper" color={WHISPER} />, y: 0.5, accent: WHISPER, at: r(345.9) },
          { node: <Name label="Moonshine" color={C.white} />, y: 0.83, accent: C.gray, at: r(346.4) },
        ]}
      />
    </AbsoluteFill>
  );
};

const LimitCard: React.FC<{ at: number; accent: string; children: React.ReactNode }> = ({ at, accent, children }) => {
  const p = useP(at);
  return (
    <div
      style={{
        width: 520,
        height: 440,
        borderRadius: 22,
        border: `1.5px solid ${accent}77`,
        background: `linear-gradient(160deg, ${C.panel}f0, ${C.bg}f0)`,
        padding: "40px 40px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 26,
        opacity: p,
        translate: `0px ${(1 - p) * 26}px`,
      }}
    >
      {children}
    </div>
  );
};

const big = (t: string, color: string) => (
  <div style={{ fontFamily: F.display, fontSize: 92, lineHeight: 1, color: C.white, textShadow: textGlow(color, 0.6) }}>{t}</div>
);
const small = (t: string) => (
  <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>{t}</div>
);

/** The three limits, each a card; the last one in Whisper's colour because it is Whisper's ground. */
export const Limits: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(351.1)}>The limits</Kicker>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", gap: 40 }}>
        <LimitCard at={r(352.0)} accent={WHISTLE}>
          <Icon name="globe" size={52} color={WHISTLE} />
          {big("7", WHISTLE)}
          {small("LANGUAGES")}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {LANGUAGES.map((l, i) => (
              <Pill key={l} delay={r(352.5) + i * 12} size={24}>
                {l}
              </Pill>
            ))}
          </div>
        </LimitCard>
        <LimitCard at={r(355.4)} accent={WHISTLE}>
          <Icon name="clock" size={52} color={WHISTLE} />
          {big("30 s", WHISTLE)}
          {small("PER PASS")}
        </LimitCard>
        <LimitCard at={r(356.9)} accent={WHISPER}>
          <Icon name="users" size={52} color={WHISPER} />
          <div style={{ fontFamily: F.bold, fontSize: 50, lineHeight: 1.1, color: C.white }}>Meetings & talks</div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: WHISPER, letterSpacing: 1 }}>Whisper base leads</div>
          <div style={{ display: "flex", gap: 12 }}>
            <Pill accent={WHISPER} delay={r(358.0)} size={24}>
              AMI
            </Pill>
            <Pill accent={WHISPER} delay={r(358.4)} size={24}>
              TED-LIUM
            </Pill>
          </div>
        </LimitCard>
      </div>
    </AbsoluteFill>
  );
};

const Watch: React.FC<{ color: string }> = ({ color }) => (
  <svg width={150} height={190} viewBox="0 0 150 190" fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round">
    <path d="M50 10 H100 L104 45 H46 Z" />
    <path d="M46 145 H104 L100 180 H50 Z" />
    <rect x={30} y={45} width={90} height={100} rx={24} />
    <path d="M75 70 V95 L92 105" strokeLinecap="round" />
  </svg>
);

const Robot: React.FC<{ color: string }> = ({ color }) => (
  <svg width={170} height={190} viewBox="0 0 170 190" fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round">
    <path d="M85 12 V36" strokeLinecap="round" />
    <circle cx={85} cy={10} r={6} />
    <rect x={35} y={36} width={100} height={72} rx={18} />
    <circle cx={65} cy={72} r={9} />
    <circle cx={105} cy={72} r={9} />
    <rect x={50} y={118} width={70} height={60} rx={12} />
    <path d="M50 135 H25 M120 135 H145" strokeLinecap="round" />
  </svg>
);

const Mcu: React.FC<{ color: string }> = ({ color }) => (
  <svg width={190} height={190} viewBox="0 0 190 190" fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round">
    <rect x={45} y={45} width={100} height={100} rx={10} />
    <rect x={70} y={70} width={50} height={50} rx={4} />
    {[60, 85, 110, 130].map((v) => (
      <g key={v} strokeLinecap="round">
        <path d={`M${v} 45 V22`} />
        <path d={`M${v} 145 V168`} />
        <path d={`M45 ${v} H22`} />
        <path d={`M145 ${v} H168`} />
      </g>
    ))}
  </svg>
);

/**
 * The close: three small devices that were out of reach, and a line labelled
 * 16.9 MB sweeping across them — each one lights as the line passes it.
 */
export const MovedTheLine: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const devices = [
    { label: "watch", at: 361.7, G: Watch },
    { label: "robot", at: 362.3, G: Robot },
    { label: "microcontroller", at: 362.9, G: Mcu },
  ];
  const slot = 380;
  const rowW = slot * devices.length;
  const sweep = interpolate(frame, [r(363.6), r(365.4)], [-60, rowW + 40], { ...clamp, easing: EASE });
  const lineP = interpolate(frame, [r(363.4), r(363.7)], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: rowW, height: 420 }}>
        <div style={{ display: "flex", height: "100%" }}>
          {devices.map((d, i) => {
            const e = interpolate(frame, [r(d.at), r(d.at) + 12], [0, 1], { ...clamp, easing: EASE });
            const lit = interpolate(sweep, [i * slot + slot / 2 - 20, i * slot + slot / 2 + 20], [0, 1], clamp);
            const color = lit > 0.5 ? WHISTLE : C.gray;
            return (
              <div
                key={d.label}
                style={{
                  width: slot,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 26,
                  opacity: e,
                  translate: `0px ${(1 - e) * 20}px`,
                  filter: lit > 0.5 ? `drop-shadow(0 0 18px ${WHISTLE}88)` : "none",
                }}
              >
                <d.G color={color} />
                <div style={{ fontFamily: F.mono, fontSize: 28, color: lit > 0.5 ? C.white : C.gray }}>{d.label}</div>
              </div>
            );
          })}
        </div>
        {/* The line that moved. */}
        <div
          style={{
            position: "absolute",
            top: -70,
            bottom: -10,
            left: sweep,
            width: 0,
            borderLeft: `3px dashed ${WHISTLE}`,
            opacity: lineP,
            boxShadow: glow(WHISTLE, 0.6),
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -66,
              left: 0,
              translate: "-50% 0px",
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "8px 18px",
              borderRadius: 10,
              background: C.bg,
              border: `1.5px solid ${WHISTLE}`,
              whiteSpace: "nowrap",
            }}
          >
            <FileGlyph w={30} h={38} color={WHISTLE} />
            <span style={{ fontFamily: F.display, fontSize: 40, color: C.white, textShadow: textGlow(WHISTLE, 0.6) }}>
              16.9 MB
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
