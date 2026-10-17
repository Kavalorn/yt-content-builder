import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Slider } from "../../shared/Slider";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { Strike } from "../components/Marks";
import { NeuronGrid } from "../components/NeuronGrid";
import { K } from "../components/palette";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DIR = "yt-video-58";

/** A 2023 result card: maker's mark above the name, the paper, the number. */
const Verdict: React.FC<{
  logo: string;
  maker: string;
  paper: string;
  delay: number;
  children: React.ReactNode;
}> = ({ logo, maker, paper, delay, children }) => (
  <Reveal delay={delay}>
    <div
      style={{
        width: 720,
        height: 560,
        padding: "34px 40px",
        borderRadius: 22,
        background: "rgba(42,50,58,0.92)",
        border: `1px solid ${K.wrong}66`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
      }}
    >
      <Logo dir={DIR} name={logo} size={86} plate delay={delay} />
      <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{maker}</div>
      <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, textAlign: "center" }}>{paper}</div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        {children}
      </div>
    </div>
  </Reveal>
);

/**
 * 2023, when it looked hopeless for language models: Anthropic's one-layer
 * study scoring the typical neuron 0 of 14 (the rater could not even guess),
 * and OpenAI's automated project — started by our researcher — at about
 * 1.7% at its most generous.
 */
export const Grim2023: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const swap = interpolate(frame, [r(1011.4), r(1013.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const showCards = frame >= r(1014.9);

  return (
    <AbsoluteFill>
      {!showCards ? (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
            <div style={{ opacity: 1 - swap * 0.6, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <Icon name="image" size={160} color={C.gray} strokeWidth={1.2} />
              <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>image model</div>
            </div>
            <svg width={200} height={40} style={{ opacity: swap }}>
              <path d="M10 20 L180 20 M164 6 L184 20 L164 34" stroke={C.neon} strokeWidth={4} fill="none" />
            </svg>
            <div style={{ opacity: swap, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <Icon name="chat" size={160} color={C.neon} strokeWidth={1.2} />
              <div style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>language model</div>
            </div>
          </div>
        </AbsoluteFill>
      ) : (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 120, display: "flex", justifyContent: "center" }}>
            <Kicker delay={r(1015.0)} accent={K.wrong}>
              2023
            </Kicker>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 220, display: "flex", justifyContent: "center", gap: 60 }}>
            <Verdict logo="anthropic" maker="Anthropic" paper="Towards Monosemanticity · one-layer model" delay={r(1019.0)}>
              <div style={{ fontFamily: F.bold, fontSize: 130, color: K.wrong, textShadow: textGlow(K.wrong, 0.5) }}>0 / 14</div>
              <div style={{ display: "flex", gap: 8 }}>
                {Array.from({ length: 14 }, (_, i) => (
                  <div key={i} style={{ width: 22, height: 22, borderRadius: 22, border: `2px solid ${C.gray}88` }} />
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 24, color: C.gray, opacity: interpolate(frame, [r(1025.5), r(1026.1)], [0, 1], clamp) }}>
                <Icon name="user" size={32} color={C.gray} />
                rater: no guess
              </div>
            </Verdict>
            <Verdict logo="openai" maker="OpenAI" paper="Language models can explain neurons" delay={r(1027.66)}>
              <div style={{ fontFamily: F.bold, fontSize: 130, color: K.wrong, textShadow: textGlow(K.wrong, 0.5) }}>~1.7%</div>
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>at its most generous</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 16px", borderRadius: 999, border: `1px solid ${C.neon}`, fontFamily: F.mono, fontSize: 22, color: C.white, opacity: interpolate(frame, [r(1030.2), r(1030.8)], [0, 1], clamp) }}>
                <Icon name="user" size={26} color={C.neon} />
                started by our researcher
              </div>
            </Verdict>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/**
 * The modern audit. Qwen3-32B's neuron poles — each neuron counted twice,
 * once per side — as a 100-cell field: 90 with one main job, 7 with two
 * related jobs, the remainder not understood yet. Preliminary, and labelled so.
 */
export const QwenAudit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const g1 = r(1046.6);
  const g2 = r(1052.52);
  const g3 = r(1055.26);

  const legend = (color: string, value: string, label: string, at: number) => (
    <Reveal key={label} delay={at}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div style={{ width: 36, height: 36, borderRadius: 36, border: `3px solid ${color}`, background: `${color}55` }} />
        <div style={{ fontFamily: F.bold, fontSize: 64, color, width: 210 }}>{value}</div>
        <div style={{ fontFamily: F.regular, fontSize: 32, color: C.white }}>{label}</div>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 160, top: 130, display: "flex", alignItems: "center", gap: 26 }}>
        <Logo dir={DIR} name="qwen" size={80} delay={r(1042.14)} />
        <Reveal delay={r(1042.4)}>
          <div style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>Qwen3-32B</div>
        </Reveal>
        <Reveal delay={r(1043.4)}>
          <div style={{ padding: "6px 16px", borderRadius: 8, border: `1px dashed ${C.gray}`, fontFamily: F.mono, fontSize: 22, color: C.gray }}>
            early audit · preliminary
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 160, top: 290 }}>
        <NeuronGrid
          cell={56}
          gap={10}
          delay={r(1043.0)}
          seed="qwen"
          groups={[
            { count: 90, color: C.neon, at: g1 },
            { count: 7, color: C.teal, at: g2 },
            { count: 3, color: C.gray, at: g3 },
          ]}
        />
      </div>

      <div style={{ position: "absolute", left: 1000, top: 300, display: "flex", flexDirection: "column", gap: 40 }}>
        <Reveal delay={r(1047.6)}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: F.mono, fontSize: 24, color: C.gray }}>
            <svg width={70} height={70} viewBox="0 0 70 70">
              <path d="M35 4 A31 31 0 0 1 35 66 Z" fill={`${C.neon}55`} stroke={C.neon} strokeWidth={3} />
              <path d="M35 4 A31 31 0 0 0 35 66 Z" fill={`${K.wrong}44`} stroke={K.wrong} strokeWidth={3} />
            </svg>
            1 neuron = 2 poles, + and −
          </div>
        </Reveal>
        {legend(C.neon, "~90%", "one main job", g1)}
        {legend(C.teal, "~7%", "two related jobs", g2)}
        {legend(C.gray, "2–4%", "not understood yet", g3)}
      </div>
      <div style={{ position: "absolute", left: 1000, top: 880, opacity: interpolate(frame, [r(1047.0), r(1047.6)], [0, 1], clamp), fontFamily: F.mono, fontSize: 22, color: C.gray }}>
        share of neuron poles
      </div>
    </AbsoluteFill>
  );
};

/** One mono card holding a fragment of text, with the "pr" inside it lit on `litAt`. */
const Fragment: React.FC<{
  before: string;
  after?: string;
  label: string;
  delay: number;
  litAt: number;
  size?: number;
  font?: string;
}> = ({ before, after, label, delay, litAt, size = 54, font = F.mono }) => {
  const frame = useCurrentFrame();
  const lit = interpolate(frame, [litAt, litAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <Reveal delay={delay}>
      <div
        style={{
          width: 470,
          height: 300,
          borderRadius: 20,
          background: "rgba(26,30,35,0.94)",
          border: `2px solid ${mixHex("#2E3740", C.neon, lit)}`,
          boxShadow: lit > 0.5 ? glow(C.neon, lit * 0.6) : "none",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 22,
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>{label}</div>
        <div style={{ fontFamily: font, fontSize: size, color: C.white, opacity: 1 - lit * 0.75 }}>{before}</div>
        {after ? (
          <div style={{ fontFamily: F.mono, fontSize: 54, color: C.white, opacity: lit, marginTop: -6 }}>
            {after.split("pr").map((part, i, arr) => (
              <React.Fragment key={i}>
                {part}
                {i < arr.length - 1 ? <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>pr</span> : null}
              </React.Fragment>
            ))}
          </div>
        ) : null}
      </div>
    </Reveal>
  );
};

/**
 * The "random" PR neuron: letters, an encoded web address and a Bengali
 * fragment that look unrelated — until the address is decoded and the
 * Bengali read aloud, and every card turns out to say "pr".
 */
export const PrNeuron: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const random = interpolate(frame, [r(1066.0), r(1066.5), r(1066.82)], [0, 1, 0], clamp);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(1058.2)}>one neuron fires on</Kicker>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", justifyContent: "center", gap: 40 }}>
        <Fragment label="letters" before="pr" after="pr" delay={r(1060.7)} litAt={r(1066.82)} size={90} />
        <Fragment label="encoded address" before="/%70%72oject" after="/project" delay={r(1062.4)} litAt={r(1067.2)} size={48} />
        <Fragment label="Bengali" before="প্রথম" after="pr…" delay={r(1064.4)} litAt={r(1069.4)} size={80} font="'Nirmala UI', 'Noto Sans Bengali', sans-serif" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 720, display: "flex", justifyContent: "center", fontFamily: F.bold, fontSize: 120, color: C.gray, opacity: random }}>
        ?
      </div>
    </AbsoluteFill>
  );
};

/** A small mountain range: what "the model wants to go hiking" looks like. */
const Mountains: React.FC<{ t: number }> = ({ t }) => (
  <svg width={260} height={150} viewBox="0 0 260 150" style={{ opacity: t }}>
    <path d="M10 140 L90 30 L130 85 L170 45 L250 140 Z" fill={`${C.neon}22`} stroke={C.neon} strokeWidth={4} strokeLinejoin="round" />
    <path d="M70 58 L90 30 L108 55" fill="none" stroke={C.white} strokeWidth={4} strokeLinejoin="round" />
    <path d="M40 140 Q90 110 120 128 T200 116" fill="none" stroke={C.white} strokeWidth={3} strokeDasharray="6 8" />
  </svg>
);

/**
 * The "polysemantic comma neuron" relabelled: a Colorado neuron. Its commas
 * light where it keeps a running summary, its real evidence lines up under it
 * (a 303 number, "fourteener", links to other Colorado neurons), and turning
 * it up sends the model toward the mountains.
 */
export const Colorado: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const commas = interpolate(frame, [r(1082.34), r(1082.9)], [0, 1], clamp);
  const hike = interpolate(frame, [r(1080.6), r(1081.4)], [0, 1], { ...clamp, easing: EASE });
  const words = ["Denver", "Boulder", "Aspen", "and the Rockies"];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 160, top: 150, display: "flex", alignItems: "center", gap: 30 }}>
        <Reveal delay={r(1071.8)}>
          <div style={{ position: "relative", padding: "12px 26px", borderRadius: 12, border: `2px solid ${K.wrong}`, fontFamily: F.bold, fontSize: 36, color: K.wrong }}>
            polysemantic comma neuron
            <Strike at={r(1074.42)} thickness={5} />
          </div>
        </Reveal>
        <Reveal delay={r(1074.8)}>
          <div style={{ padding: "12px 30px", borderRadius: 12, border: `2px solid ${C.neon}`, background: `${C.neon}18`, fontFamily: F.bold, fontSize: 44, color: C.neon, textShadow: textGlow(C.neon, 0.5) }}>
            Colorado
          </div>
        </Reveal>
      </div>

      <div style={{ position: "absolute", left: 160, top: 330 }}>
        <Reveal delay={r(1072.4)}>
          <div style={{ fontFamily: F.mono, fontSize: 52, color: C.white }}>
            {words.map((w, i) => (
              <span key={w}>
                {w}
                {i < words.length - 1 ? (
                  <span
                    style={{
                      color: mixHex(K.wrong, C.neon, commas),
                      textShadow: textGlow(commas > 0.5 ? C.neon : K.wrong, 0.8),
                      fontWeight: 700,
                    }}
                  >
                    ,{" "}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        </Reveal>
        <div style={{ marginTop: 14, fontFamily: F.mono, fontSize: 22, color: C.gray, opacity: commas }}>commas · running summary of the place</div>
      </div>

      <div style={{ position: "absolute", left: 160, top: 520, display: "flex", gap: 22 }}>
        {[
          { t: "303 phone numbers", icon: "phone" as const, at: r(1076.42) },
          { t: "“fourteener”", icon: "chat" as const, at: r(1077.2) },
          { t: "→ other Colorado neurons", icon: "link" as const, at: r(1077.9) },
        ].map((x) => (
          <Reveal key={x.t} delay={x.at}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 22px", borderRadius: 14, border: `1px solid ${C.teal}`, background: "rgba(26,30,35,0.9)", fontFamily: F.mono, fontSize: 28, color: C.white }}>
              <Icon name={x.icon} size={34} color={C.neon} />
              {x.t}
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ position: "absolute", left: 160, top: 720, display: "flex", alignItems: "center", gap: 70 }}>
        <Reveal delay={r(1079.52)}>
          <Slider label="Colorado neuron" fromValue={1} toValue={8} min={0} max={10} moveAt={r(1079.8)} moveDuration={24} width={640} decimals={0} />
        </Reveal>
        <Mountains t={hike} />
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, opacity: hike }}>hiking</div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The explanations were made able to lose: an agent reads only the written
 * explanation, writes new examples and near misses, and the neuron decides.
 * New examples fire about 76% of the time; near misses about 11%.
 */
export const CanLose: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bar = (at: number) => interpolate(frame, [at, at + 24], [0, 1], { ...clamp, easing: EASE });
  const hit = bar(r(1099.62));
  const miss = bar(r(1103.0));

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(1099.3)}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}>
          <Reveal delay={r(1085.8)}>
            <div style={{ padding: "10px 26px", borderRadius: 999, border: `2px dashed ${C.gray}`, fontFamily: F.mono, fontSize: 30, color: C.gray }}>
              explain anything?
            </div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", alignItems: "center", gap: 50 }}>
          <Reveal delay={r(1091.4)}>
            <div style={{ width: 360, padding: "26px 30px", borderRadius: 16, background: "rgba(42,50,58,0.92)", border: `1px solid ${C.teal}` }}>
              <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2 }}>WRITTEN EXPLANATION</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}>
                {[92, 80, 64].map((w) => (
                  <div key={w} style={{ height: 9, width: `${w}%`, borderRadius: 5, background: "#4A5560" }} />
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={r(1092.4)}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <Icon name="sparkle" size={110} color={C.neon} strokeWidth={1.3} />
              <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>AI agent</div>
            </div>
          </Reveal>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <Reveal delay={r(1094.6)}>
              <div style={{ padding: "18px 28px", borderRadius: 14, border: `2px solid ${C.neon}`, background: `${C.neon}14`, fontFamily: F.bold, fontSize: 36, color: C.white }}>
                new examples · should fire
              </div>
            </Reveal>
            <Reveal delay={r(1096.8)}>
              <div style={{ padding: "18px 28px", borderRadius: 14, border: `2px solid ${C.gray}`, fontFamily: F.bold, fontSize: 36, color: C.gray }}>
                near misses · shouldn&apos;t
              </div>
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={r(1099.3)} to={r(1112.93) + 10}>
        <div style={{ position: "absolute", left: 220, top: 230, width: 1480 }}>
          {[
            { label: "new examples", v: 0.76, t: hit, color: C.neon, text: "76%" },
            { label: "near misses", v: 0.11, t: miss, color: C.gray, text: "11%" },
          ].map((row) => (
            <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 30, height: 150 }}>
              <div style={{ width: 300, fontFamily: F.bold, fontSize: 40, color: C.white }}>{row.label}</div>
              <div style={{ flex: 1, height: 64, borderRadius: 12, background: "#20272E", overflow: "hidden" }}>
                <div style={{ width: `${row.v * row.t * 100}%`, height: "100%", background: row.color, boxShadow: glow(row.color, 0.5) }} />
              </div>
              <div style={{ width: 170, fontFamily: F.bold, fontSize: 64, color: row.color, opacity: row.t }}>{row.text}</div>
            </div>
          ))}
          <div style={{ marginTop: 20, fontFamily: F.mono, fontSize: 24, color: C.gray, opacity: miss }}>
            183 neurons · explanation won 164 · tied 15 · lost 4
          </div>
        </div>
        <div style={{ position: "absolute", left: 220, top: 760, display: "flex", alignItems: "center", gap: 40 }}>
          <Reveal delay={r(1105.6)}>
            <div style={{ padding: "8px 20px", borderRadius: 8, border: `2px dashed ${K.animal}`, fontFamily: F.mono, fontSize: 26, color: K.animal, rotate: "-2deg" }}>
              preliminary · one team
            </div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", right: 220, top: 740, display: "flex", alignItems: "center", gap: 26, opacity: interpolate(frame, [r(1110.0), r(1110.6)], [0, 1], clamp) }}>
          <div style={{ fontFamily: F.bold, fontSize: 64, color: K.wrong, opacity: 0.6 }}>0 / 14</div>
          <svg width={160} height={40}>
            <path d="M10 20 L140 20 M124 6 L144 20 L124 34" stroke={C.neon} strokeWidth={4} fill="none" />
          </svg>
          <div style={{ fontFamily: F.bold, fontSize: 64, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>76%</div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
