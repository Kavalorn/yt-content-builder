import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BulletList } from "../../shared/BulletList";
import { Chip } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { RefineText } from "../../shared/RefineText";
import { ScaleLadder } from "../../shared/ScaleLadder";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { DeadQuestion } from "../components/DeadQuestion";
import { DRAFTS, L2R, NCM } from "../components/palette";
import { TypedLine } from "../components/TypedLine";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const page: React.CSSProperties = { padding: "160px 120px 100px", justifyContent: "flex-start" };

const AXIS_W = 1600;
const ax = (v: number) => ((Math.log10(v) - 7) / 5) * AXIS_W;

const Pin: React.FC<{ v: number; label: string; sub?: string; at: number; color: string; below?: boolean; tag?: React.ReactNode }> = ({ v, label, sub, at, color, below = false, tag }) => {
  const p = useEnter(at, 12);
  return (
    <div style={{ position: "absolute", left: ax(v), top: below ? 150 : 0, height: 150, opacity: p }}>
      <div style={{ position: "absolute", left: -1, top: below ? -50 : 40, width: 3, height: 110, background: color, boxShadow: glow(color, 0.4) }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          translate: `-50% ${(1 - p) * (below ? -10 : 10)}px`,
          top: below ? 70 : -40,
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        <div style={{ fontFamily: F.display, fontSize: 52, color, textShadow: color === NCM ? textGlow(NCM, 0.6) : "none" }}>{label}</div>
        {sub ? <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{sub}</div> : null}
        {tag}
      </div>
    </div>
  );
};

/** The question again, the strike withdrawn — then how small these models are on a log axis. */
export const Scale: SceneComponent = ({ start }) => {
  const r = rel(start);
  const axis = useEnter(r(419.0), 16);
  const fog = useEnter(r(428.5), 16);
  const band = useEnter(r(419.4), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(418.85)}>
        <DeadQuestion enterAt={r(412.0)} strikeAt={r(412.0)} markAt={r(412.6)} unstrikeAt={r(415.6)} size={110} />
      </Phase>

      <Phase from={r(418.85)} to={r(431.49) + 10} style={page}>
        <Kicker delay={r(419.0)}>Generator size · log scale</Kicker>
        <div style={{ position: "relative", width: AXIS_W, height: 300, marginTop: 130, marginLeft: 40 }}>
          <div
            style={{
              position: "absolute",
              left: ax(1e11),
              width: ax(1e12) - ax(1e11) + 40,
              top: 40,
              height: 220,
              borderRadius: 16,
              background: `repeating-linear-gradient(135deg, ${C.white}14 0px, ${C.white}14 10px, transparent 10px, transparent 22px)`,
              border: `2px dashed ${C.white}55`,
              opacity: fog,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              paddingBottom: 18,
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, textAlign: "center" }}>frontier chat models</div>
          </div>
          <div style={{ position: "absolute", left: 0, top: 148, width: AXIS_W, height: 4, background: C.teal, scale: `${axis} 1`, transformOrigin: "left center" }} />
          {["10M", "100M", "1B", "10B", "100B", "1T"].map((t, i) => (
            <div key={t} style={{ position: "absolute", left: (i / 5) * AXIS_W, top: 140, opacity: axis }}>
              <div style={{ width: 2, height: 20, background: C.teal, marginLeft: -1 }} />
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, translate: "-50% 0px", marginTop: 8, whiteSpace: "nowrap" }}>{t}</div>
            </div>
          ))}
          <div
            style={{
              position: "absolute",
              left: ax(88e6),
              width: ax(120e6) - ax(88e6),
              top: 130,
              height: 40,
              borderRadius: 8,
              background: `${NCM}55`,
              border: `2px solid ${NCM}`,
              opacity: band,
            }}
          />
          <Pin v={100e6} label="~100M" sub="main generators" at={r(419.4)} color={NCM} />
          <Pin v={25e6} label="25M" sub="Sudoku" at={r(420.4)} color={C.gray} below />
          <Pin v={317e6} label="317M" at={r(422.6)} color={C.teal} below />
          <Pin
            v={725e6}
            label="725M"
            sub="largest tried"
            at={r(423.2)}
            color={C.white}
            tag={
              <div style={{ marginTop: 8 }}>
                <Chip delay={r(425.6)} accent={C.qwen} size={22}>
                  preliminary
                </Chip>
              </div>
            }
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** WMT14 De→En: the plain left-to-right baseline still leads; NCM ties it only with twelve candidates. */
export const Translation: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(431.6)}>WMT14 German → English · BLEU</Kicker>
      <BarCompare
        width={1680}
        barHeight={60}
        max={26}
        delays={[r(432.6), r(433.8), r(434.6), r(437.0)]}
        style={{ marginTop: 50 }}
        items={[
          { label: "Left-to-right · 64 calls", value: 25.2, display: "25.2", accent: L2R },
          { label: "NCM · 11 calls", value: 22.6, display: "22.6", accent: NCM },
          { label: "NCM + guidance · 22 calls", value: 23.9, display: "23.9", accent: NCM },
          { label: "NCM + 12 candidates · 132 calls", value: 25.2, display: "25.2", accent: NCM },
        ]}
      />
      <div style={{ marginTop: 40 }}>
        <Chip delay={r(438.2)} accent={C.white} size={30}>
          tie · at 2× the calls
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** The limits, one per sentence, each with its own small picture on the right. */
export const Caveats: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const james = interpolate(frame, [r(451.6), r(452.1)], [0, 1], { ...clamp, easing: EASE });
  const quote = useEnter(r(455.2), 16);
  const icon = (name: "layers" | "file" | "cpu" | "sparkle") => <Icon name={name} size={36} color={C.danger} />;

  return (
    <AbsoluteFill style={{ ...page, flexDirection: "row", gap: 70 }}>
      <div style={{ width: 720 }}>
        <Kicker delay={r(440.2)} accent={C.danger}>
          The fine print
        </Kicker>
        <BulletList
          size={36}
          gap={34}
          accent={C.danger}
          delays={[r(440.4), r(445.0), r(449.4), r(455.1)]}
          style={{ marginTop: 34 }}
          items={[
            { text: "Fixed ladder depth", icon: icon("layers") },
            { text: "Compressor swaps names & numbers", icon: icon("file") },
            { text: "Generator slips too", icon: icon("cpu") },
            { text: "Glitches at coarse → fine handovers", icon: icon("sparkle") },
          ]}
        />
      </div>

      <div style={{ position: "relative", flex: 1 }}>
        <Phase from={0} to={r(444.87)} style={{ alignItems: "flex-start", justifyContent: "flex-start" }}>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginBottom: 20, opacity: useEnter(r(441.0), 12) }}>+ 3 tokens → still every rung</div>
          <ScaleLadder rungs={[1, 2, 3, 4, 6, 8, 11, 14, 18, 23, 29, 36]} width={760} cell={18} rungHeight={22} gap={3} rowGap={7} fillAt={r(441.2)} fillEvery={5} codes={false} seed="fixed" />
        </Phase>

        <Phase from={r(444.87)} to={r(449.33)} style={{ alignItems: "flex-start", justifyContent: "flex-start" }}>
          <div style={{ fontFamily: F.display, fontSize: 130, lineHeight: 1, color: C.white }}>≈ 0.01%</div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginTop: 12 }}>of tokens rebuilt wrong · OpenWebText</div>
          <div style={{ display: "flex", gap: 16, marginTop: 30 }}>
            <Chip delay={r(446.4)} accent={C.danger} size={30}>
              names
            </Chip>
            <Chip delay={r(446.9)} accent={C.danger} size={30}>
              numbers
            </Chip>
          </div>
        </Phase>

        <Phase from={r(449.33)} to={r(454.97)} style={{ alignItems: "flex-start", justifyContent: "flex-start" }}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>XSUM · REFERENCE</div>
          <div style={{ fontFamily: F.regular, fontSize: 32, lineHeight: 1.4, color: C.gray, marginTop: 10 }}>
            Leicester City striker <span style={{ color: C.white, fontFamily: F.bold }}>Gary</span> Taylor-Fletcher has joined Sheffield Wednesday on an initial
            month-long loan.
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, marginTop: 34 }}>GENERATED</div>
          <div style={{ fontFamily: F.regular, fontSize: 32, lineHeight: 1.4, color: C.white, marginTop: 10 }}>
            Sheffield Wednesday have signed Leicester striker{" "}
            <span
              style={{
                fontFamily: F.bold,
                color: james > 0 ? C.danger : C.white,
                background: `${C.danger}${james > 0 ? "26" : "00"}`,
                borderRadius: 6,
                padding: "0 6px",
                boxShadow: james > 0 ? glow(C.danger, 0.5 * james) : "none",
              }}
            >
              James
            </span>{" "}
            Taylor-Fletcher on loan until the end of the season.
          </div>
        </Phase>

        <Phase from={r(454.97)} to={r(460.17) + 10} style={{ alignItems: "flex-start", justifyContent: "flex-start" }}>
          <div style={{ opacity: quote, translate: `0px ${(1 - quote) * 16}px` }}>
            <div style={{ fontFamily: F.bold, fontSize: 46, lineHeight: 1.32, color: C.white }}>
              “Generations are generally fluent but exhibit occasional <span style={{ color: C.danger }}>artifacts at coarse-level transitions</span>.”
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginTop: 22 }}>— NCM paper, Limitations</div>
          </div>
        </Phase>
      </div>
    </AbsoluteFill>
  );
};

/** The authors' own next steps: a ladder that adapts to the text, and one model trained end to end. */
export const ToDo: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(460.3)}>Future work · named by the authors</Kicker>
      <div style={{ display: "flex", gap: 60, marginTop: 50 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          <FeatureCard
            delay={r(461.6)}
            accent={NCM}
            width={800}
            icon={<Icon name="sliders" size={44} color={NCM} />}
            title="Adaptive ladder"
            sub="fewer rungs for easy text"
          />
          <div style={{ display: "flex", gap: 70, alignItems: "flex-end", paddingLeft: 30 }}>
            <div>
              <ScaleLadder rungs={[1, 3, 6]} cell={26} width={300} rowGap={8} fillAt={r(462.6)} fillEvery={5} codes={false} seed="easy" />
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 12 }}>easy text</div>
            </div>
            <div>
              <ScaleLadder rungs={[1, 2, 3, 5, 7, 10]} cell={26} width={300} rowGap={8} fillAt={r(463.2)} fillEvery={5} codes={false} seed="hard" />
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 12 }}>hard text</div>
            </div>
          </div>
        </div>
        <FeatureCard
          delay={r(464.6)}
          accent={NCM}
          width={800}
          icon={<Icon name="link" size={44} color={NCM} />}
          title="End to end"
          sub="compressor and generator trained together"
        />
      </div>
    </AbsoluteFill>
  );
};

/** What did get shown, one card per sentence. */
export const Shown: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const at = [r(470.0), r(472.8), r(475.9)];
  const active = at.filter((t) => frame >= t).length - 1;

  return (
    <AbsoluteFill style={page}>
      <Kicker delay={r(468.1)}>What the paper did show</Kicker>
      <div style={{ display: "flex", gap: 40, marginTop: 60 }}>
        <FeatureCard
          delay={at[0]}
          active={active === 0}
          accent={NCM}
          width={533}
          height={420}
          icon={<Icon name="layers" size={44} color={NCM} />}
          title="Plan, then sharpen"
          value="11 steps"
          sub="a whole sentence, every position at once"
        />
        <FeatureCard
          delay={at[1]}
          active={active === 1}
          accent={NCM}
          width={533}
          height={420}
          icon={<Icon name="bolt" size={44} color={NCM} />}
          title="Fewer steps, better text"
          value="12 vs 128"
          sub="NCM vs DUO · One Billion Word"
        />
        <FeatureCard
          delay={at[2]}
          active={active === 2}
          accent={NCM}
          width={533}
          height={420}
          icon={<Icon name="target" size={44} color={NCM} />}
          title="Allowed to revise"
          value="86% vs 1%"
          sub="hard Sudoku · same size"
        />
      </div>
    </AbsoluteFill>
  );
};

/** Bookend: one line still typed left to right, one sentence sharpening as a whole — both alive. */
export const Close: SceneComponent = ({ start }) => {
  const r = rel(start);
  const top = useEnter(r(482.0), 14);
  const bottom = useEnter(r(484.0), 14);

  return (
    <AbsoluteFill style={{ ...page, paddingTop: 190 }}>
      <div style={{ opacity: top, translate: `0px ${(1 - top) * 14}px` }}>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: L2R, letterSpacing: 3 }}>ONE TOKEN AT A TIME</div>
        <TypedLine text={DRAFTS.s11} typeAt={r(482.3)} cps={16} size={46} style={{ marginTop: 16 }} />
      </div>
      <div style={{ height: 2, background: `${C.teal}55`, margin: "56px 0" }} />
      <div style={{ opacity: bottom, translate: `0px ${(1 - bottom) * 14}px` }}>
        <div style={{ fontFamily: F.mono, fontSize: 24, color: NCM, letterSpacing: 3 }}>WHOLE, THEN SHARPENED</div>
        <RefineText
          size={46}
          blur={3}
          reference={DRAFTS.s11}
          style={{ marginTop: 16 }}
          drafts={[
            { text: DRAFTS.s1, at: r(484.1) },
            { text: DRAFTS.s3, at: r(484.9) },
            { text: DRAFTS.s6, at: r(485.6) },
            { text: DRAFTS.s8, at: r(486.2) },
            { text: DRAFTS.s11, at: r(486.8) },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};
