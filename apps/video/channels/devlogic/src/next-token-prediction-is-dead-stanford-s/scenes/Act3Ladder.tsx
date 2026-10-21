import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { ScaleLadder } from "../../shared/ScaleLadder";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, mixHex, textGlow, useEnter } from "../../shared/theme";
import { DIFF, NCM } from "../components/palette";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const PASSAGE = ["One", "day", ",", "a", "little", "girl", "went", "outside", "to", "play", ".", "It", "was", "very", "cold", "."];
const RUNGS = [1, 2, 4, 8, 16];

const StageChips: React.FC<{ active: 0 | 1; enterAt: number }> = ({ active, enterAt }) => {
  const p = useEnter(enterAt, 12);
  const stages = ["compress", "generate"];
  return (
    <div style={{ display: "flex", gap: 18, opacity: p }}>
      {stages.map((s, i) => {
        const on = i === active;
        return (
          <div
            key={s}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "12px 24px",
              borderRadius: 14,
              border: `2px solid ${on ? NCM : `${C.gray}44`}`,
              background: on ? `${NCM}14` : "transparent",
              boxShadow: on ? glow(NCM, 0.5) : "none",
            }}
          >
            <div style={{ fontFamily: F.display, fontSize: 34, color: on ? NCM : C.gray }}>{i + 1}</div>
            <div style={{ fontFamily: F.bold, fontSize: 30, color: on ? C.white : C.gray }}>{s}</div>
          </div>
        );
      })}
    </div>
  );
};

/** Stage one: the text below, the ladder of codes the compressor makes of it above. */
export const Compressor: SceneComponent = ({ start }) => {
  const r = rel(start);
  const stat = useEnter(r(185.3), 14);

  return (
    <AbsoluteFill style={{ padding: "160px 120px 100px", justifyContent: "flex-start" }}>
      <StageChips active={0} enterAt={r(162.5)} />
      <div style={{ display: "flex", gap: 14, marginTop: 22 }}>
        <Chip delay={r(164.6)} accent={C.teal} size={26}>
          learned compressor · multiscale residual VQ-VAE
        </Chip>
      </div>

      <div
        style={{
          position: "absolute",
          right: 130,
          top: 300,
          textAlign: "right",
          opacity: stat,
          translate: `0px ${(1 - stat) * 18}px`,
        }}
      >
        <div style={{ fontFamily: F.display, fontSize: 132, lineHeight: 1, color: NCM, textShadow: textGlow(NCM, 0.9) }}>99.99%</div>
        <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginTop: 10 }}>tokens rebuilt exactly · OpenWebText</div>
      </div>

      <div style={{ position: "absolute", left: 120, bottom: 110 }}>
        <ScaleLadder
          rungs={RUNGS}
          cell={84}
          width={1400}
          rowGap={14}
          rungAt={[r(167.9), r(173.8), r(174.5), r(175.2), r(178.1)]}
          labels={["whole text", "+ what's missing", "+ what's missing", "+ what's missing", "1 per token"]}
          labelWidth={250}
          tokens={PASSAGE}
          tokensAt={r(164.2)}
          seed="compressor"
        />
      </div>
    </AbsoluteFill>
  );
};

const BigCount: React.FC<{ label: string; value: React.ReactNode; color?: string }> = ({ label, value, color = C.white }) => (
  <div>
    <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>{label}</div>
    <div style={{ fontFamily: F.display, fontSize: 110, lineHeight: 1.05, color, textShadow: color === NCM ? textGlow(NCM, 0.8) : "none" }}>{value}</div>
  </div>
);

const StepPair: React.FC<{ tokens: string; steps: string; name: string; p: number }> = ({ tokens, steps, name, p }) => (
  <div style={{ opacity: p, translate: `0px ${(1 - p) * 16}px`, padding: "20px 26px", borderRadius: 16, background: C.panel, border: `2px solid ${C.teal}66` }}>
    <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{name}</div>
    <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginTop: 6 }}>
      <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>{tokens}</span>
      <span style={{ fontFamily: F.bold, fontSize: 36, color: C.gray }}>→</span>
      <span style={{ fontFamily: F.display, fontSize: 62, color: NCM, textShadow: textGlow(NCM, 0.6) }}>{steps}</span>
    </div>
  </div>
);

/** Stage two: the generator writes the ladder top down, one whole rung per step. */
export const Generator: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fillAt = r(190.4);
  const every = 30;
  const step = Math.max(0, Math.min(RUNGS.length, Math.floor((frame - fillAt) / every) + 1));
  const bump = interpolate(frame, [fillAt + (step - 1) * every, fillAt + (step - 1) * every + 10], [0, 1], { ...clamp, easing: EASE });
  const eq = useEnter(r(196.8), 14);
  const owt = useEnter(r(200.9), 14);
  const xsum = useEnter(r(204.9), 14);

  return (
    <AbsoluteFill style={{ padding: "160px 120px 100px", justifyContent: "flex-start" }}>
      <StageChips active={1} enterAt={0} />
      <div style={{ display: "flex", gap: 14, marginTop: 22 }}>
        <Chip delay={r(189.5)} accent={C.teal} size={26}>
          transformer · every code on a rung at once
        </Chip>
      </div>

      <div style={{ position: "absolute", left: 120, bottom: 110 }}>
        <ScaleLadder rungs={RUNGS} cell={64} width={1120} rowGap={14} fillAt={fillAt} fillEvery={every} tokens={PASSAGE} tokensAt={0} seed="compressor" />
      </div>

      <div style={{ position: "absolute", right: 120, top: 300, width: 480, height: 560 }}>
        <Phase from={0} to={r(200.76)} style={{ alignItems: "flex-start", justifyContent: "flex-start", gap: 30 }}>
          <div style={{ display: "flex", gap: 60 }}>
            <BigCount label="STEPS" value={<span style={{ opacity: 0.4 + 0.6 * bump }}>{step}</span>} color={NCM} />
            <BigCount label="TOKENS" value="16" />
          </div>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 40,
              color: C.white,
              opacity: eq,
              padding: "14px 22px",
              borderRadius: 14,
              border: `2px solid ${NCM}`,
              boxShadow: glow(NCM, 0.5 * eq),
            }}
          >
            steps = rungs
          </div>
        </Phase>
        <Phase from={r(200.76)} to={r(207.52) + 10} style={{ alignItems: "stretch", justifyContent: "flex-start", gap: 26 }}>
          <StepPair name="OpenWebText document" tokens="1,024" steps="32 steps" p={owt} />
          <StepPair name="XSum news summary" tokens="48" steps="8 steps" p={xsum} />
        </Phase>
      </div>
    </AbsoluteFill>
  );
};

/** A tiny procedural picture — a sun on a horizon — sampled at one resolution. */
const PixelImage: React.FC<{ n: number; size: number; at: number }> = ({ n, size, at }) => {
  const p = useEnter(at, 12);
  const px = size / n;
  const value = (x: number, y: number) => {
    const sun = Math.max(0, 1 - Math.hypot(x - 0.5, y - 0.42) / 0.26);
    const ground = y > 0.68 ? 0.35 + 0.3 * (y - 0.68) : 0;
    return Math.min(1, sun * 1.4 + ground);
  };
  return (
    <div style={{ opacity: p, translate: `0px ${(1 - p) * 14}px` }}>
      <div style={{ position: "relative", width: size, height: size, borderRadius: 8, overflow: "hidden", border: `2px solid ${C.teal}88` }}>
        {new Array(n * n).fill(0).map((_, i) => {
          const cx = (i % n) + 0.5;
          const cy = Math.floor(i / n) + 0.5;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (i % n) * px,
                top: Math.floor(i / n) * px,
                width: px + 0.5,
                height: px + 0.5,
                background: mixHex(C.bgDeep, NCM, value(cx / n, cy / n)),
              }}
            />
          );
        })}
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, textAlign: "center", marginTop: 10 }}>
        {n}×{n}
      </div>
    </div>
  );
};

/** Image generators already go coarse to fine; text has no low resolution, so NCM learns one. */
export const Borrowed: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const textSide = useEnter(r(213.7), 14);
  const broken = interpolate(frame, [r(214.8), r(215.3)], [0, 1], clamp);
  const learned = useEnter(r(216.3), 14);
  const quote = useEnter(r(218.9), 16);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(218.36)} style={{ padding: "160px 120px 110px", justifyContent: "flex-start", alignItems: "stretch" }}>
        <Kicker delay={r(207.7)}>Image generators · coarse to fine</Kicker>
        <div style={{ display: "flex", gap: 30, marginTop: 34, alignItems: "flex-end" }}>
          {[1, 2, 4, 8, 16].map((n, k) => (
            <PixelImage key={n} n={n} size={180} at={r(208.6) + k * 24} />
          ))}
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 22 }}>
          <Chip delay={r(210.6)} accent={C.teal} size={26}>
            next-scale prediction · VAR
          </Chip>
        </div>

        <div style={{ display: "flex", gap: 70, marginTop: 56, opacity: textSide, translate: `0px ${(1 - textSide) * 16}px`, alignItems: "flex-start" }}>
          <div>
            <Kicker delay={r(213.7)} accent={C.white}>
              Text at half resolution?
            </Kicker>
            <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white, marginTop: 20 }}>The scarf started to move!</div>
            <div style={{ fontFamily: F.bold, fontSize: 50, color: C.danger, marginTop: 10, opacity: broken }}>
              The ▒▒ started ▒▒ move ▒
            </div>
          </div>
          <div style={{ opacity: learned, marginTop: 10 }}>
            <Chip delay={r(216.3)} accent={NCM} solid size={28}>
              learned levels
            </Chip>
            <ScaleLadder rungs={[1, 2, 4, 8]} cell={34} width={400} rowGap={8} fillAt={r(216.5)} fillEvery={6} codes={false} seed="borrowed" style={{ marginTop: 22 }} />
          </div>
        </div>
      </Phase>

      <Phase from={r(218.36)} to={r(222.6) + 10} style={{ padding: "160px 120px 110px" }}>
        <ScaleLadder rungs={[1, 2, 4, 8, 16, 32]} cell={40} width={1300} rowGap={10} focus={[0, 1]} focusAt={r(218.6)} bracket={{ from: 0, to: 1, label: "concept", at: r(218.6) }} codes={false} seed="concept" />
        <div style={{ width: 1500, marginTop: 56, opacity: quote, translate: `0px ${(1 - quote) * 16}px` }}>
          <div style={{ fontFamily: F.bold, fontSize: 44, lineHeight: 1.32, color: C.white }}>
            “The term <span style={{ color: NCM }}>concept</span> here refers to the information carried by the{" "}
            <span style={{ color: NCM }}>coarse levels</span> of the hierarchy.”
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginTop: 20 }}>— NCM paper, Section 3</div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const STORY_RUNGS = [3, 4, 5, 7, 9, 11, 13, 16, 19, 22, 26, 30];

const PlotBeat: React.FC<{ children: React.ReactNode; on: number }> = ({ children, on }) => (
  <span style={{ color: on > 0 ? mixHex(C.white, NCM, on) : C.white, textDecoration: on > 0.5 ? `underline ${NCM} 3px` : "none", textUnderlineOffset: 8 }}>{children}</span>
);
const Swap: React.FC<{ children: React.ReactNode; on: number }> = ({ children, on }) => (
  <span style={{ color: on > 0 ? mixHex(C.white, DIFF, on) : C.white }}>{children}</span>
);

/** Freeze the top three of twelve rungs, regenerate the rest: names change, the plot holds. */
export const StoryProbe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cardA = useEnter(r(227.8), 16);
  const cardB = useEnter(r(237.5), 16);
  const swapped = interpolate(frame, [r(243.5), r(244.2)], [0, 1], clamp);
  const plot = interpolate(frame, [r(245.1), r(245.8)], [0, 1], clamp);
  const perturb = interpolate(frame, [r(246.7), r(247.3)], [0, 1], clamp);
  const bracketLabel = frame < r(232.36) ? "concept?" : frame < r(250.82) ? "frozen" : "the plot";

  const card: React.CSSProperties = {
    width: 820,
    minHeight: 380,
    padding: "24px 30px 64px",
    borderRadius: 18,
    background: C.panel,
    position: "relative",
  };

  return (
    <AbsoluteFill style={{ padding: "150px 100px 100px", justifyContent: "flex-start" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ width: 520 }}>
          <Kicker delay={r(224.9)}>Probe · TinyStories</Kicker>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 26 }}>
            <Chip delay={r(232.5)} accent={NCM} size={28}>
              top 3 of 12 levels fixed
            </Chip>
            <Chip delay={r(234.0)} accent={DIFF} size={28}>
              9 levels resampled
            </Chip>
            <Chip delay={r(246.3)} accent={C.danger} size={28}>
              2 top codes swapped
            </Chip>
          </div>
        </div>
        <ScaleLadder
          rungs={STORY_RUNGS}
          cell={14}
          width={500}
          rungHeight={22}
          gap={3}
          rowGap={7}
          fillAt={r(222.8)}
          fillEvery={2}
          frozen={3}
          frozenAt={r(232.5)}
          regenAt={r(234.0)}
          regenEvery={8}
          swap={{ rung: 0, cells: [0, 2], at: r(246.3) }}
          bracket={{ from: 0, to: 2, label: bracketLabel, at: r(222.9), color: frame >= r(246.3) && frame < r(250.82) ? C.danger : NCM }}
          codes={false}
          seed="story"
          style={{ marginRight: 120 }}
        />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 40 }}>
        <div style={{ ...card, border: `2px solid ${C.teal}88`, opacity: cardA, translate: `0px ${(1 - cardA) * 18}px` }}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>ORIGINAL</div>
          <div style={{ fontFamily: F.regular, fontSize: 31, lineHeight: 1.45, color: C.white, marginTop: 12 }}>
            One day, <Swap on={swapped}>a little girl</Swap> went outside to play. It was very <PlotBeat on={plot}>cold</PlotBeat>, and{" "}
            <Swap on={swapped}>she</Swap> started to <PlotBeat on={plot}>shiver</PlotBeat>… She opened <Swap on={swapped}>the box and saw many wraps</Swap> inside…{" "}
            <Swap on={swapped}>The wraps in the box</Swap> <PlotBeat on={plot}>started to move!</PlotBeat>
          </div>
        </div>

        <div style={{ ...card, border: `2px solid ${perturb > 0.5 ? C.danger : DIFF}88`, opacity: cardB, translate: `0px ${(1 - cardB) * 18}px` }}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: perturb > 0.5 ? C.danger : DIFF, letterSpacing: 2 }}>
            {perturb > 0.5 ? "TOP CODES SWAPPED" : "TOP 3 KEPT · REST REGENERATED"}
          </div>
          <div style={{ position: "relative", marginTop: 12 }}>
            <div style={{ fontFamily: F.regular, fontSize: 31, lineHeight: 1.45, color: C.white, opacity: 1 - perturb }}>
              One day, <Swap on={swapped}>a girl named Sue</Swap> went outside to play. It was a <PlotBeat on={plot}>cold</PlotBeat>, and{" "}
              <Swap on={swapped}>Sue</Swap> started to <PlotBeat on={plot}>shiver</PlotBeat>… she put <Swap on={swapped}>her scarf and wrapped it around her neck</Swap>…{" "}
              <Swap on={swapped}>The scarf</Swap> <PlotBeat on={plot}>started to move!</PlotBeat>
            </div>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", gap: 22, paddingTop: 14, opacity: perturb }}>
              {[92, 78, 88, 64].map((w, i) => (
                <div key={i} style={{ width: `${w}%`, height: 16, borderRadius: 8, background: `${C.danger}55` }} />
              ))}
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.danger, marginTop: 6 }}>characters · objects · events changed</div>
            </div>
          </div>
          <div style={{ position: "absolute", right: 22, bottom: 18, display: "flex", gap: 12, opacity: 1 - perturb }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, opacity: swapped, fontFamily: F.bold, fontSize: 24, color: DIFF }}>
              names, objects changed
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, opacity: plot, fontFamily: F.bold, fontSize: 24, color: NCM }}>
              <Icon name="check" size={26} color={NCM} /> plot held
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
