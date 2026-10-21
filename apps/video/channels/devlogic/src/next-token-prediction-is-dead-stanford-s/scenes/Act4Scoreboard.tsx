import React from "react";
import { AbsoluteFill } from "remotion";
import { AreaCompare } from "../../shared/AreaCompare";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Phase } from "../../shared/Scene";
import { Scorecard } from "../../shared/Scorecard";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, F, glow, textGlow, useEnter } from "../../shared/theme";
import { DIFF, L2R, NCM } from "../components/palette";
import { PassStrip } from "../components/PassStrip";
import { rel, type SceneComponent } from "../timeline";

const page: React.CSSProperties = { padding: "160px 120px 100px", justifyContent: "flex-start" };

/** The one like-and-subscribe beat: like on "like", subscribe on "subscribe". */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(253.0)} likeAt={r(255.95)} pressAt={r(256.45)} />
    </AbsoluteFill>
  );
};

/** Who NCM is up against: generators of the same size or bigger, from the diffusion camp. */
export const Rivals: SceneComponent = ({ start }) => {
  const r = rel(start);
  const camp = useEnter(r(265.0), 14);
  return (
    <AbsoluteFill style={{ ...page, alignItems: "center" }}>
      <Kicker delay={r(257.5)}>The scoreboard · generator size</Kicker>
      <AreaCompare
        maxSide={380}
        gap={90}
        style={{ marginTop: 50 }}
        items={[
          { label: "NCM", value: 97, display: "97M", accent: NCM, at: r(259.6) },
          { label: "DUO", value: 139, display: "139M", accent: DIFF, at: r(262.2) },
          { label: "MDLM", value: 139, display: "139M", accent: DIFF, at: r(262.6) },
        ]}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 56, opacity: camp, translate: `0px ${(1 - camp) * 14}px` }}>
        <Chip accent={DIFF} size={30} delay={r(265.0)}>
          diffusion
        </Chip>
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>meant to replace →</div>
        <Chip accent={L2R} size={30} delay={r(266.6)}>
          next-token prediction
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** LM1B: 12 steps against 128, the better perplexity, real-text diversity, 21× wall-clock. */
export const OneBillionWord: SceneComponent = ({ start }) => {
  const r = rel(start);
  const entropy = useEnter(r(280.0), 14);
  const speed = useEnter(r(284.4), 14);

  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(270.1)}>One Billion Word · steps to a sample</Kicker>
      <PassStrip
        scale={128}
        style={{ marginTop: 34 }}
        rows={[
          { label: "NCM", passes: 12, color: NCM, at: r(270.7) },
          { label: "DUO", sub: "strongest diffusion", passes: 128, color: DIFF, at: r(273.5) },
        ]}
      />

      <div style={{ display: "flex", gap: 70, marginTop: 64, alignItems: "flex-start" }}>
        <div style={{ width: 980 }}>
          <Kicker delay={r(277.3)} accent={C.white}>
            Gen. perplexity · GPT-2 large judge · lower is better
          </Kicker>
          <BarCompare
            width={980}
            barHeight={44}
            max={120}
            delays={[r(277.6), r(278.0), r(278.4), r(278.8)]}
            style={{ marginTop: 26 }}
            items={[
              { label: "NCM", value: 93.05, display: "93.05", accent: NCM },
              { label: "DUO", value: 97.3, display: "97.30", accent: DIFF },
              { label: "MDLM", value: 115.45, display: "115.45", accent: DIFF },
              { label: "Real text", value: 53.51, display: "53.51", accent: C.white },
            ]}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 34, flex: 1 }}>
          <div style={{ opacity: entropy, translate: `0px ${(1 - entropy) * 14}px`, padding: "22px 28px", borderRadius: 16, background: C.panel, border: `2px solid ${C.teal}66` }}>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>WORD DIVERSITY · ENTROPY</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 10 }}>
              <span style={{ fontFamily: F.display, fontSize: 64, color: NCM, textShadow: textGlow(NCM, 0.5) }}>4.31</span>
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>=</span>
              <span style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>4.31</span>
            </div>
            <div style={{ display: "flex", gap: 90, fontFamily: F.mono, fontSize: 20, color: C.gray }}>
              <span>NCM</span>
              <span>real text</span>
            </div>
          </div>
          <div style={{ opacity: speed, translate: `0px ${(1 - speed) * 14}px` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 24, color: C.gray }}>
              <Icon name="gpu" size={30} color={C.gray} /> one H100 · 1,024 samples
            </div>
            <div style={{ fontFamily: F.display, fontSize: 120, lineHeight: 1.05, color: NCM, textShadow: textGlow(NCM, 1), marginTop: 8 }}>21×</div>
            <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>faster than DUO</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const JUDGES: { name: string; logo?: string }[] = [
  { name: "Mistral-7B", logo: "mistralai" },
  { name: "Llama-3.1-8B" },
  { name: "Gemma-2-9B" },
  { name: "Qwen-3-14B", logo: "qwen" },
];

const Judge: React.FC<{ name: string; logo?: string; at: number }> = ({ name, logo, at }) => {
  const p = useEnter(at, 12);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, width: 300, opacity: p, translate: `0px ${(1 - p) * 14}px` }}>
      <div style={{ height: 76, display: "flex", alignItems: "center" }}>
        {logo ? (
          <Logo name={logo} dir="yt-video-66" size={72} delay={at} />
        ) : (
          <div style={{ width: 72, height: 72, borderRadius: 36, border: `2px solid ${C.gray}66`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="cpu" size={38} color={C.gray} />
          </div>
        )}
      </div>
      <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{name}</div>
    </div>
  );
};

/** Four other judges agree on the ranking; then what it cost to train. */
export const Judges: SceneComponent = ({ start }) => {
  const r = rel(start);
  const fewer = useEnter(r(295.0), 14);

  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(287.3)}>Swap the judge</Kicker>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 30 }}>
        {JUDGES.map((j, i) => (
          <Judge key={j.name} name={j.name} logo={j.logo} at={r(287.6) + i * 9} />
        ))}
      </div>

      <div style={{ position: "relative", flex: 1, marginTop: 44 }}>
        <Phase from={0} to={r(292.49)} style={{ justifyContent: "flex-start", alignItems: "flex-start" }}>
          <Kicker delay={r(289.4)} accent={C.white}>
            Average gen. perplexity across the four · lower is better
          </Kicker>
          <BarCompare
            width={1680}
            barHeight={40}
            max={130}
            delays={[r(289.6), r(289.9), r(290.2), r(290.5), r(290.8)]}
            style={{ marginTop: 24 }}
            items={[
              { label: "NCM", value: 83.24, display: "83.24", accent: NCM },
              { label: "DUO", value: 92.52, display: "92.52", accent: DIFF },
              { label: "FLM", value: 104.59, display: "104.59", accent: DIFF },
              { label: "MDLM", value: 114.31, display: "114.31", accent: DIFF },
              { label: "CANDI", value: 125.54, display: "125.54", accent: DIFF },
            ]}
          />
        </Phase>
        <Phase from={r(292.49)} to={r(298.75) + 10} style={{ justifyContent: "flex-start", alignItems: "flex-start" }}>
          <Kicker delay={r(292.6)} accent={C.white}>
            Training tokens · One Billion Word
          </Kicker>
          <div style={{ display: "flex", alignItems: "center", gap: 70, marginTop: 30 }}>
            <BarCompare
              width={1160}
              barHeight={64}
              max={66}
              delays={[r(293.4), r(294.2)]}
              items={[
                { label: "NCM · compressor included", value: 13.36, display: "13.4B", accent: NCM },
                { label: "Diffusion baselines", value: 66, display: "66B", accent: DIFF },
              ]}
            />
            <div style={{ opacity: fewer, translate: `0px ${(1 - fewer) * 14}px` }}>
              <div style={{ fontFamily: F.display, fontSize: 120, lineHeight: 1, color: NCM, textShadow: textGlow(NCM, 0.9) }}>4.9×</div>
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, marginTop: 8 }}>fewer tokens</div>
            </div>
          </div>
        </Phase>
      </div>
    </AbsoluteFill>
  );
};

/** OpenWebText: far ahead on speed and training cost, honestly behind DUO on perplexity. */
export const OpenWebText: SceneComponent = ({ start }) => {
  const r = rel(start);
  const verdict = useEnter(r(312.3), 12);

  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(298.9)}>OpenWebText · 1,024-token documents</Kicker>
      <PassStrip
        scale={1024}
        over={84}
        style={{ marginTop: 34 }}
        rows={[
          { label: "NCM", passes: 32, color: NCM, at: r(304.0) },
          { label: "DUO", sub: "all 1,024 steps", passes: 1024, color: DIFF, at: r(306.4), display: "1,024 steps" },
        ]}
      />
      <div style={{ display: "flex", alignItems: "flex-start", gap: 50, marginTop: 56 }}>
        <Scorecard
          width={1260}
          rowHeight={74}
          size={32}
          delay={r(305.0)}
          columns={[
            { label: "NCM", accent: NCM },
            { label: "DUO", accent: DIFF },
          ]}
          rows={[
            { label: "Wall-clock", a: "10× faster", b: "1×", verdict: "win", at: r(305.2) },
            { label: "Gen. perplexity", sub: "lower is better", a: "83.12", b: "77.69", verdict: "loss", at: r(309.0), verdictAt: r(310.6) },
            { label: "Training tokens", a: "127B", b: "500B+", verdict: "win", at: r(314.5), verdictAt: r(317.6) },
          ]}
        />
        <div
          style={{
            marginTop: 70,
            padding: "18px 28px",
            borderRadius: 16,
            border: `2px solid ${C.white}`,
            fontFamily: F.bold,
            fontSize: 36,
            color: C.white,
            opacity: verdict,
            translate: `0px ${(1 - verdict) * 12}px`,
            boxShadow: glow(C.white, 0.3 * verdict),
            whiteSpace: "nowrap",
          }}
        >
          competitive
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** XSum: 8 steps, the best ROUGE-L, 31× the speed of the best diffusion summarizer. */
export const XSum: SceneComponent = ({ start }) => {
  const r = rel(start);
  const speed = useEnter(r(332.8), 14);

  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(320.5)}>XSum · news summarization</Kicker>
      <PassStrip
        scale={128}
        style={{ marginTop: 30 }}
        rows={[
          { label: "NCM", passes: 8, color: NCM, at: r(322.2) },
          { label: "AURORA-LM", sub: "best diffusion", passes: 128, color: DIFF, at: r(326.6) },
          { label: "Left-to-right", passes: 64, color: L2R, at: r(330.0) },
        ]}
      />
      <div style={{ display: "flex", gap: 70, marginTop: 56, alignItems: "flex-start" }}>
        <div style={{ width: 1100 }}>
          <Kicker delay={r(323.2)} accent={C.white}>
            ROUGE-L · higher is better
          </Kicker>
          <BarCompare
            width={1100}
            barHeight={40}
            max={30}
            delays={[r(323.6), r(325.8), r(326.8), r(330.2)]}
            style={{ marginTop: 22 }}
            items={[
              { label: "NCM", value: 28.0, display: "28.0", accent: NCM },
              { label: "AURORA-LM", value: 26.6, display: "26.6", accent: DIFF },
              { label: "ELF", value: 26.4, display: "26.4", accent: DIFF },
              { label: "Left-to-right", value: 24.4, display: "24.4", accent: L2R },
            ]}
          />
        </div>
        <div style={{ opacity: speed, translate: `0px ${(1 - speed) * 14}px`, marginTop: 40 }}>
          <div style={{ fontFamily: F.display, fontSize: 140, lineHeight: 1, color: NCM, textShadow: textGlow(NCM, 1) }}>31×</div>
          <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, marginTop: 10 }}>faster than AURORA-LM</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
