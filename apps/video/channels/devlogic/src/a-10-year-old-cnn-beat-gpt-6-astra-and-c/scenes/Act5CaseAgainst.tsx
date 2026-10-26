import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Dial } from "../../shared/Dial";
import { Icon } from "../../shared/Icons";
import { IntervalPlot } from "../../shared/IntervalPlot";
import { Ledger } from "../../shared/Ledger";
import { LineCompare } from "../../shared/LineCompare";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { TallyRows } from "../../shared/TallyRows";
import { C, EASE, F, glow } from "../../shared/theme";
import { BAD, CLAUDE, CNN, GPT, Mark, NAME } from "../components/cast";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const ramp = (frame: number, at: number, over = 14) =>
  interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });

const rise = (p: number, by = 24): React.CSSProperties => ({
  opacity: p,
  translate: `0px ${interpolate(p, [0, 1], [by, 0])}px`,
});

const mono = (size: number, color: string = C.gray): React.CSSProperties => ({
  fontFamily: F.mono,
  fontSize: size,
  letterSpacing: 3,
  textTransform: "uppercase",
  color,
});

const card: React.CSSProperties = {
  background: `linear-gradient(160deg, ${C.panel}EE, ${C.bg}EE)`,
  border: "1px solid rgba(255,255,255,0.10)",
  borderRadius: 22,
  boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
};

const HN = "#FF8A3D";

/** Placeholder comment text: the thread exists, its wording isn't the point. */
const Lines: React.FC<{ n: number; width: number }> = ({ n, width }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    {Array.from({ length: n }, (_, i) => (
      <div key={i} style={{ height: 14, borderRadius: 7, width: i === n - 1 ? width * 0.6 : width, background: "rgba(160,170,178,0.25)" }} />
    ))}
  </div>
);

// ── 343.84 · The case against: a home game ────────────────────
export const HomeGame: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const title = ramp(frame, r(344.7), 16);
  const thread = ramp(frame, r(348.5), 16);
  const home = ramp(frame, r(350.6), 12);
  const archive = ramp(frame, r(353.8), 16);
  const inner = ramp(frame, r(355.0), 14);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(357.2)}>
        <div style={{ position: "absolute", top: 90, left: 0, right: 0, textAlign: "center", ...rise(title, 14) }}>
          <div style={{ fontFamily: F.display, fontSize: 72, color: C.white }}>The case against</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 90, marginTop: 80 }}>
          <div style={{ ...card, ...rise(thread, 30), width: 640, padding: "34px 38px", display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ fontFamily: F.bold, fontSize: 34, color: HN }}>Hacker News</div>
              <div style={{ ...mono(18) }}>top comment</div>
            </div>
            <Lines n={3} width={560} />
            <div
              style={{
                alignSelf: "flex-start",
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "10px 22px",
                borderRadius: 999,
                border: `2px solid ${HN}`,
                fontFamily: F.bold,
                fontSize: 34,
                color: C.white,
                ...rise(home, 10),
              }}
            >
              <Icon name="target" size={32} color={HN} />
              home game
            </div>
            <Lines n={2} width={560} />
          </div>
          <div
            style={{
              ...rise(archive, 30),
              width: 700,
              height: 460,
              borderRadius: 40,
              border: `3px solid ${C.teal}`,
              background: `${C.teal}14`,
              boxShadow: glow(C.teal, 0.6),
              padding: "34px 40px",
              display: "flex",
              flexDirection: "column",
              gap: 30,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="server" size={40} color={C.teal} />
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>ISIC Archive</div>
            </div>
            <div style={{ display: "flex", gap: 28, ...rise(inner, 16) }}>
              <div style={{ flex: 1, padding: "26px 24px", borderRadius: 18, background: C.panel, display: "flex", flexDirection: "column", gap: 10 }}>
                <Mark who="cnn" size={44} />
                <div style={{ fontFamily: F.bold, fontSize: 38, color: CNN }}>68,011</div>
                <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>training images</div>
              </div>
              <div style={{ flex: 1, padding: "26px 24px", borderRadius: 18, background: C.panel, display: "flex", flexDirection: "column", gap: 10 }}>
                <Icon name="file" size={44} color={C.white} />
                <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>MILK10k</div>
                <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>where the test came from</div>
              </div>
            </div>
          </div>
        </div>
      </Phase>
      <Phase from={r(357.12)} to={r(366.2)}>
        <QuoteBlock source="Hacker News commenter" delay={r(357.3)} size={62} maxWidth={1500} accent={HN}>
          A benchmaxxed model will always beat an unbenchmaxxed model, but it will be brittle.
        </QuoteBlock>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 366.06 · Asked once, no tools — and the Buenos Aires check ──
export const AskedOnce: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = ramp(frame, r(366.2), 14);
  const ba = ramp(frame, r(371.0), 16);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 90 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        <div style={{ display: "flex", gap: 18, alignItems: "center", ...rise(head, 14) }}>
          <Mark who="gpt" size={46} />
          <Mark who="claude" size={46} />
          <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>How the chatbots were asked</div>
        </div>
        <Ledger
          width={720}
          size={34}
          numbered={false}
          items={[
            { label: "Repeated runs", sub: "asked once", at: r(366.6), state: "missing", missAt: r(367.6) },
            { label: "Tools", sub: "none", at: r(367.4), state: "missing", missAt: r(368.6) },
            { label: "Patient notes", sub: "photos only", at: r(368.2), state: "missing", missAt: r(369.5) },
          ]}
        />
      </div>
      <div style={{ ...card, ...rise(ba, 30), width: 860, padding: "36px 40px", display: "flex", flexDirection: "column", gap: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Mark who="cnn" size={44} />
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{NAME.cnn}</div>
          <div style={{ ...mono(20) }}>AUC · malignant vs benign</div>
        </div>
        <BarCompare
          width={780}
          barHeight={46}
          max={1}
          delays={[r(371.6), r(373.6)]}
          items={[
            { label: "ISIC archive · 8,517 held-back images", value: 0.944, display: "0.944", accent: C.teal },
            { label: "Buenos Aires clinic · 1,286 images, never trained on", value: 0.934, display: "0.934", accent: CNN },
          ]}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 12, opacity: ramp(frame, r(374.4), 12) }}>
          <Icon name="globe" size={30} color={CNN} />
          <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>Hospital Italiano de Buenos Aires</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SKIN = ["#F6D7C3", "#EBC1A3", "#D6A07E", "#B07A55", "#7E5236", "#4A2E1F"];

// ── 378.26 · Lynch's own caveats ──────────────────────────────
export const Caveats: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = ramp(frame, r(378.4), 14);
  const pub = ramp(frame, r(388.5), 16);
  const leak = ramp(frame, r(390.6), 14);
  const helps = ramp(frame, r(392.6), 14);
  const skin = ramp(frame, r(395.4), 16);
  const few = ramp(frame, r(397.2), 14);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(388.5)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 50 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 22, ...rise(head, 14) }}>
            <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>Melanoma, named</div>
            <div style={{ ...mono(22) }}>30 cases · 95% interval</div>
          </div>
          <IntervalPlot
            min={0}
            max={100}
            ticks={[0, 25, 50, 75, 100]}
            unit="%"
            width={1560}
            rowHeight={120}
            labelWidth={420}
            delay={r(380.4)}
            stagger={14}
            rows={[
              { label: NAME.cnn, value: 43, ci: 17, display: "13 / 30", accent: CNN },
              { label: NAME.claude, value: 37, ci: 16, display: "11 / 30", accent: CLAUDE },
              { label: NAME.gpt, value: 27, ci: 15, display: "8 / 30", accent: GPT },
            ]}
          />
        </div>
      </Phase>
      <Phase from={r(388.4)} to={r(399.8)}>
        <div style={{ display: "flex", gap: 60 }}>
          <div style={{ ...card, ...rise(pub, 30), width: 800, padding: "40px 44px", display: "flex", flexDirection: "column", gap: 34 }}>
            <div style={{ ...mono(22) }}>possible contamination</div>
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              <div style={{ padding: "22px 26px", borderRadius: 18, background: C.panel, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>MILK10k</div>
                <div style={{ ...mono(20, C.teal) }}>public · 2025</div>
              </div>
              <svg width={150} height={40} style={{ opacity: leak }}>
                <path d="M 0 20 L 130 20" stroke={C.gray} strokeWidth="3" strokeDasharray="8 8" />
                <path d="M 124 10 L 140 20 L 124 30" stroke={C.gray} strokeWidth="3" fill="none" />
              </svg>
              <div style={{ display: "flex", flexDirection: "column", gap: 14, opacity: leak }}>
                <Mark who="gpt" size={56} />
                <Mark who="claude" size={56} />
              </div>
              <div style={{ fontFamily: F.display, fontSize: 80, color: C.gray, opacity: leak }}>?</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, ...rise(helps, 12) }}>
              <Icon name="eye" size={34} color={C.qwen} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>if anything, in the chatbots' favour</div>
            </div>
          </div>
          <div style={{ ...card, ...rise(skin, 30), width: 760, padding: "40px 44px", display: "flex", flexDirection: "column", gap: 34 }}>
            <div style={{ ...mono(22) }}>model card · skin tones</div>
            <div style={{ display: "flex", gap: 16 }}>
              {SKIN.map((s, i) => {
                const dark = i >= 4;
                return (
                  <div key={s} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 96,
                        height: 150,
                        borderRadius: 16,
                        background: s,
                        opacity: dark ? 1 - 0.6 * few : 1,
                        border: dark ? `3px dashed ${C.qwen}` : "3px solid transparent",
                        boxSizing: "border-box",
                      }}
                    />
                    <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{["I", "II", "III", "IV", "V", "VI"][i]}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, ...rise(few, 12) }}>
              <Icon name="image" size={34} color={C.qwen} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>few training images of darker skin</div>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A study's identity card: year, model, venue, sample. */
const Study: React.FC<{ year: string; model: string; venue: string; sample: string; p: number }> = ({ year, model, venue, sample, p }) => (
  <div style={{ ...card, ...rise(p, 24), padding: "26px 34px", display: "flex", alignItems: "center", gap: 34 }}>
    <div style={{ fontFamily: F.display, fontSize: 56, color: C.teal }}>{year}</div>
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{model}</div>
      <div style={{ ...mono(20) }}>{venue}</div>
    </div>
    <div style={{ marginLeft: 30, fontFamily: F.regular, fontSize: 28, color: C.gray, maxWidth: 520 }}>{sample}</div>
  </div>
);

// ── 399.72 · GPT-4V against dermatologists ────────────────────
export const Gpt4vStudy: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Study
        year="2024"
        model="GPT-4V"
        venue="JAAD International"
        sample="125 biopsy-confirmed photo pairs · 118 patients"
        p={ramp(frame, r(401.8), 16)}
      />
      <LineCompare
        width={1600}
        labelWidth={440}
        barHeight={44}
        delay={r(408.3)}
        sides={[
          { label: "GPT-4V", accent: GPT },
          { label: "Dermatologists", accent: C.white },
        ]}
        lines={[
          { label: "Cancers caught", a: 66.7, b: 87.0, aDisplay: "66.7%", bDisplay: "87.0%", max: 100, at: r(408.5) },
          { label: "Biopsy advised", sub: "malignant lesions", a: 71.4, b: 90.5, aDisplay: "71.4%", bDisplay: "90.5%", max: 100, at: r(413.6) },
        ]}
      />
    </AbsoluteFill>
  );
};

// ── 419.38 · GPT-4o, and two models that can't be turned ──────
export const Gpt4oStudy: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fixed = ramp(frame, r(432.9), 14);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(430.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <Study
            year="2025"
            model="GPT-4o"
            venue="Semmelweis University"
            sample="807 images · melanomas and moles only"
            p={ramp(frame, r(419.6), 16)}
          />
          <TallyRows
            total={100}
            cols={50}
            cell={20}
            gap={4}
            labelWidth={360}
            valueWidth={170}
            rowGap={40}
            rows={[
              { label: "Melanomas caught", sub: "dermoscopy", value: 96.5, display: "96.5%", at: r(423.6), accent: C.neon },
              { label: "Moles flagged", sub: "harmless, called melanoma", value: 46.3, display: "46.3%", at: r(426.4), accent: BAD },
            ]}
          />
        </div>
      </Phase>
      <Phase from={r(430.48)} to={r(435.1)}>
        <div style={{ display: "flex", gap: 200 }}>
          {[
            { model: "GPT-4V", v: 0.18, at: r(430.6) },
            { model: "GPT-4o", v: 0.86, at: r(431.4) },
          ].map((g) => (
            <div key={g.model} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
              <Dial
                mode="gauge"
                size={380}
                value={0.5}
                steps={[{ at: g.at + 4, value: g.v }]}
                turnOver={20}
                minLabel="relaxed"
                maxLabel="nervous"
                label={g.model}
                accent={g.v < 0.5 ? C.teal : BAD}
                delay={g.at}
              />
              <div style={{ display: "flex", alignItems: "center", gap: 12, ...rise(fixed, 10) }}>
                <Icon name="lock" size={30} color={C.gray} />
                <div style={{ ...mono(22) }}>fixed</div>
              </div>
            </div>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
