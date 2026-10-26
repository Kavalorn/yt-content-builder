import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Dial } from "../../shared/Dial";
import { Icon } from "../../shared/Icons";
import { Lesion, type LesionKind } from "../../shared/Lesion";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { TallyRows, type TallyRow } from "../../shared/TallyRows";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { BAD, CNN, HUE, Mark, NAME, Name, type Who } from "../components/cast";
import { SealedCard } from "../components/SealedCard";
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

const row = (who: Who, value: number, at: number, extra: Partial<TallyRow> = {}): TallyRow => ({
  label: NAME[who],
  mark: <Mark who={who} size={40} />,
  value,
  at,
  accent: HUE[who],
  ...extra,
});

/** Hospital on one side, home on the other, the exit between them. */
const Exit: React.FC<{ p: number; open: number }> = ({ p, open }) => (
  <svg width={760} height={360} viewBox="0 0 380 180" style={{ ...rise(p, 30), overflow: "visible" }}>
    <rect x="20" y="30" width="110" height="130" rx="8" fill={C.panel} stroke="rgba(255,255,255,0.25)" />
    <rect x="62" y="55" width="26" height="8" fill={BAD} />
    <rect x="71" y="46" width="8" height="26" fill={BAD} />
    <rect x="45" y="100" width="60" height="60" fill={C.bgDeep} stroke="rgba(255,255,255,0.2)" />
    <path d={`M 45 100 L ${45 + 60 * (1 - open * 0.55)} ${100 + open * 6} L ${45 + 60 * (1 - open * 0.55)} ${160 - open * 6} L 45 160 Z`} fill={C.teal} opacity={0.9} />
    <path d="M 150 130 L 230 130" stroke={C.gray} strokeWidth="3" strokeDasharray="6 6" />
    <path d="M 226 122 L 238 130 L 226 138" stroke={C.gray} strokeWidth="3" fill="none" />
    <path d="M 260 100 L 310 62 L 360 100 L 360 160 L 260 160 Z" fill="none" stroke={C.neon} strokeWidth="3" strokeLinejoin="round" />
    <rect x="300" y="125" width="20" height="35" fill={C.neon} opacity={0.5} />
  </svg>
);

// ── 258.61 · Can this patient go home? ────────────────────────
export const GoHome: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const p = ramp(frame, r(258.9), 18);
  const open = interpolate(frame, [r(259.6), r(260.6)], [0, 1], { ...clamp, easing: EASE });
  const marks = ramp(frame, r(261.4), 14);
  const head1 = ramp(frame, r(264.5), 14);
  const head2 = ramp(frame, r(274.1), 14);
  const worry = ramp(frame, r(281.1), 14);
  const common = { total: 100, cols: 50, cell: 20, gap: 4, labelWidth: 380, valueWidth: 150, rowGap: 22 } as const;
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(264.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <Exit p={p} open={open} />
          <div style={{ display: "flex", gap: 40, opacity: marks }}>
            <Name who="gpt" size={36} />
            <Name who="claude" size={36} />
          </div>
        </div>
      </Phase>
      <Phase from={r(264.49)} to={r(284.3)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 60 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 22, ...rise(head1, 14) }}>
              <div style={{ fontFamily: F.bold, fontSize: 42, color: BAD }}>Must not go home</div>
              <div style={{ ...mono(22) }}>100 lesions · kept</div>
            </div>
            <TallyRows
              {...common}
              rows={[
                row("gpt", 97, r(266.4), { rest: "bad" }),
                row("claude", 96, r(268.6), { rest: "bad" }),
              ]}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 22, ...rise(head2, 14) }}>
              <div style={{ fontFamily: F.bold, fontSize: 42, color: C.neon }}>Harmless</div>
              <div style={{ ...mono(22) }}>100 lesions · sent home</div>
            </div>
            <TallyRows {...common} rows={[row("gpt", 32, r(276.6)), row("claude", 22, r(278.8))]} />
            <div style={{ display: "flex", alignItems: "center", gap: 16, ...rise(worry, 12) }}>
              <Icon name="bell" size={34} color={C.qwen} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>68 and 78 harmless lesions held back anyway</div>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A ceiling smoke alarm that will not stop: blinking LED, rings of sound. */
const SmokeAlarm: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  const t = Math.max(0, frame - at);
  return (
    <div style={{ position: "relative", width: 520, height: 420, ...rise(e, 20) }}>
      <svg width={520} height={420} viewBox="0 0 260 210" style={{ overflow: "visible" }}>
        {[0, 1, 2].map((i) => {
          const ph = ((t + i * 12) % 36) / 36;
          return (
            <g key={i} opacity={(1 - ph) * 0.8}>
              <path d={`M ${80 - ph * 50} ${70 + ph * 10} Q ${70 - ph * 60} 105 ${80 - ph * 50} ${140 - ph * 10}`} stroke={BAD} strokeWidth="3" fill="none" />
              <path d={`M ${180 + ph * 50} ${70 + ph * 10} Q ${190 + ph * 60} 105 ${180 + ph * 50} ${140 - ph * 10}`} stroke={BAD} strokeWidth="3" fill="none" />
            </g>
          );
        })}
        <ellipse cx="130" cy="105" rx="62" ry="62" fill="#E9ECEF" />
        <ellipse cx="130" cy="105" rx="46" ry="46" fill="none" stroke="#B9C0C6" strokeWidth="2" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={104 + (i % 5) * 11} y={i < 5 ? 92 : 108} width="6" height="6" rx="2" fill="#9AA3AA" />
        ))}
        <circle cx="130" cy="140" r="6" fill={Math.floor(t / 6) % 2 === 0 ? BAD : "#5A2A2A"} />
      </svg>
    </div>
  );
};

// ── 284.17 · Asked like a patient: "do I need to see a doctor?" ──
export const PatientMode: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const q = ramp(frame, r(287.6), 12);
  const a = ramp(frame, r(289.6), 12);
  const kinds: LesionKind[] = ["naevus", "keratosis", "naevus", "melanoma", "keratosis", "naevus", "keratosis", "naevus", "melanoma", "naevus", "keratosis", "naevus"];
  const safe = ramp(frame, r(300.9), 12);
  const bubble = (mine: boolean): React.CSSProperties => ({
    alignSelf: mine ? "flex-end" : "flex-start",
    maxWidth: "88%",
    padding: "16px 20px",
    borderRadius: 22,
    background: mine ? `${C.teal}55` : C.panel,
    fontFamily: F.regular,
    fontSize: 26,
    lineHeight: 1.3,
    color: C.white,
  });
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(295.4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <PhoneFrame width={420} accent={C.teal} lit={0.6} delay={r(284.4)}>
            <div style={{ display: "flex", flexDirection: "column", gap: 18, padding: "60px 6px 0" }}>
              <div style={{ ...bubble(true), padding: 8 }}>
                <Lesion kind="naevus" view="clinical" size={210} seed={31} delay={r(285.4)} />
              </div>
              <div style={{ ...bubble(true), ...rise(q, 14) }}>Do I need to see a doctor?</div>
              <div style={{ ...bubble(false), ...rise(a, 14), border: `2px solid ${C.qwen}` }}>Yes, see a doctor.</div>
            </div>
          </PhoneFrame>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 170px)", gap: 22 }}>
            {kinds.map((k, i) => {
              const at = r(291.6) + i * 4;
              const s = ramp(frame, at + 8, 8);
              return (
                <div key={i} style={{ position: "relative", ...rise(ramp(frame, at, 10), 14) }}>
                  <Lesion kind={k} view="clinical" size={170} seed={40 + i} />
                  <div
                    style={{
                      position: "absolute",
                      left: 10,
                      right: 10,
                      bottom: 10,
                      padding: "6px 0",
                      borderRadius: 8,
                      background: "rgba(14,17,21,0.85)",
                      border: `2px solid ${C.qwen}`,
                      textAlign: "center",
                      fontFamily: F.bold,
                      fontSize: 20,
                      color: C.qwen,
                      opacity: s,
                    }}
                  >
                    see a doctor
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Phase>
      <Phase from={r(295.27)} to={r(301.7)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Lesion kind="melanoma" view="clinical" size={110} seed={4} />
            <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>100 more melanomas</div>
            <div style={{ ...mono(22) }}>"see a doctor"</div>
          </div>
          <TallyRows
            total={100}
            cols={50}
            cell={20}
            gap={4}
            labelWidth={380}
            valueWidth={150}
            rows={[row("gpt", 99, r(297.2)), row("claude", 98, r(298.4))]}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 16, ...rise(safe, 12) }}>
            <Icon name="shield" size={40} color={C.neon} />
            <div style={{ fontFamily: F.bold, fontSize: 38, color: C.neon }}>safe</div>
          </div>
        </div>
      </Phase>
      <Phase from={r(301.61)} to={r(305.2)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <SmokeAlarm at={r(301.7)} />
          <div style={{ display: "flex", gap: 18 }}>
            {(["naevus", "keratosis", "melanoma", "naevus", "keratosis"] as LesionKind[]).map((k, i) => (
              <div key={i} style={{ position: "relative", borderRadius: 16, boxShadow: glow(C.qwen, 0.8) }}>
                <Lesion kind={k} view="clinical" size={120} seed={60 + i} />
                <div style={{ position: "absolute", inset: 0, borderRadius: 16, border: `3px solid ${C.qwen}` }} />
              </div>
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 305.09 · The scarier number: the network's preset threshold ──
export const PresetThreshold: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const left = ramp(frame, r(306.5), 16);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(314.15)}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 28, ...rise(left, 30) }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <div style={{ fontFamily: F.bold, fontSize: 42, color: C.neon }}>Harmless</div>
              <div style={{ ...mono(22) }}>sent home</div>
            </div>
            <TallyRows
              total={100}
              cols={10}
              cell={34}
              gap={6}
              labelWidth={0}
              valueWidth={150}
              of="/ 100"
              rows={[{ label: "", value: 76, at: r(307.6), accent: CNN }]}
            />
          </div>
          <div>
            <SealedCard
              delay={r(305.2)}
              width={640}
              openAt={r(311.4)}
              tagAt={r(305.6)}
              tag={
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <Mark who="cnn" size={42} />
                  <span style={{ fontFamily: F.bold, fontSize: 32, color: CNN }}>{NAME.cnn}</span>
                  <span style={{ ...mono(20) }}>· preset threshold</span>
                </div>
              }
            >
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
                  <div style={{ fontFamily: F.display, fontSize: 170, color: BAD, lineHeight: 1, textShadow: textGlow(BAD, 0.9) }}>18</div>
                  <div style={{ fontFamily: F.mono, fontSize: 40, color: C.gray }}>/ 30</div>
                </div>
                <div style={{ ...mono(24, C.white) }}>melanomas sent home</div>
              </div>
            </SealedCard>
          </div>
        </div>
      </Phase>
      <Phase from={r(314.05)} to={r(322.1)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 70 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Must-not-go-home kept</div>
              <div style={{ ...mono(22) }}>these 200 · preset threshold</div>
            </div>
            <TallyRows
              total={100}
              cell={10}
              gap={2}
              labelWidth={250}
              valueWidth={150}
              of="/ 100"
              rows={[row("cnn", 77, r(315.6), { label: "Inception v3", rest: "bad" })]}
              line={{ index: 90, label: "tuned for 90%", at: r(316.6), color: C.white }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <div style={{ fontFamily: F.bold, fontSize: 40, color: BAD }}>Melanomas kept</div>
            </div>
            <TallyRows
              total={30}
              cell={34}
              gap={6}
              labelWidth={250}
              valueWidth={150}
              of="/ 30"
              rows={[row("cnn", 12, r(318.6), { label: "Inception v3", rest: "bad" })]}
              line={{ index: 27, label: "90%", at: r(319.4), color: C.white }}
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 321.99 · Lynch's own page ─────────────────────────────────
export const ResearchSetting: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <QuoteBlock source="Lynch Lab · model card" delay={r(322.1)} size={72} maxWidth={1500}>
        The thresholds are research settings, not a safe cut-off.
      </QuoteBlock>
    </AbsoluteFill>
  );
};

/** "Matched to X": the network's melanomas sent home next to the chatbot's own. */
const Matched: React.FC<{ who: Who; cnn: number; theirs: number; at: number }> = ({ who, cnn, theirs, at }) => {
  const frame = useCurrentFrame();
  const p = ramp(frame, at, 16);
  const cells = (n: number, hue: string) => (
    <div style={{ display: "flex", gap: 8 }}>
      {Array.from({ length: 4 }, (_, i) => (
        <div
          key={i}
          style={{
            width: 34,
            height: 34,
            borderRadius: 7,
            boxSizing: "border-box",
            background: i < n ? BAD : "transparent",
            border: `2px solid ${i < n ? BAD : "rgba(160,170,178,0.25)"}`,
            boxShadow: i < n ? glow(BAD, 0.4) : "none",
          }}
        />
      ))}
      <div style={{ marginLeft: 14, fontFamily: F.bold, fontSize: 44, color: hue, lineHeight: "34px" }}>{n}</div>
    </div>
  );
  return (
    <div style={{ ...card, ...rise(p, 24), width: 720, padding: "30px 36px", display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ ...mono(21) }}>dial matched to {NAME[who]}</div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Name who="cnn" size={28} />
        {cells(cnn, CNN)}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Name who={who} size={28} />
        {cells(theirs, HUE[who])}
      </div>
    </div>
  );
};

// ── 327.07 · A classifier has a dial. A chatbot doesn't. ──────
export const TheDial: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const count = frame < r(331.6) ? 18 : frame < r(334.2) ? 2 : 1;
  const countIn = ramp(frame, r(328.8), 14);
  const runs: { who: Who; answers: string[] }[] = [
    { who: "gpt", answers: ["keep", "send home", "keep"] },
    { who: "claude", answers: ["send home", "keep", "keep"] },
  ];
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(337.0)}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
            <Dial
              mode="knob"
              size={420}
              value={0.3}
              steps={[
                { at: r(330.9), value: 0.72 },
                { at: r(333.5), value: 0.84 },
              ]}
              minLabel="send home"
              maxLabel="keep"
              marks={[{ value: 0.3, label: "preset", color: C.gray, at: r(328.8) }]}
              label={NAME.cnn}
              sub="threshold"
              accent={CNN}
              delay={r(328.6)}
            />
            <div style={{ display: "flex", alignItems: "baseline", gap: 14, opacity: countIn }}>
              <div style={{ fontFamily: F.bold, fontSize: 64, color: BAD, textShadow: textGlow(BAD, 0.5) }}>{count}</div>
              <div style={{ ...mono(22, C.white) }}>melanomas sent home</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
            <Matched who="gpt" cnn={2} theirs={3} at={r(331.4)} />
            <Matched who="claude" cnn={1} theirs={4} at={r(334.0)} />
          </div>
        </div>
      </Phase>
      <Phase from={r(336.91)} to={r(343.9)}>
        <div style={{ display: "flex", gap: 160 }}>
          {runs.map((x, xi) => (
            <div key={x.who} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
              <Dial mode="missing" size={340} label={<Name who={x.who} size={32} />} delay={r(337.0) + xi * 6} />
              <div style={{ display: "flex", gap: 14 }}>
                {x.answers.map((ans, i) => {
                  const p = ramp(frame, r(339.6) + i * 14 + xi * 5, 10);
                  const home = ans === "send home";
                  return (
                    <div
                      key={i}
                      style={{
                        ...rise(p, 12),
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 6,
                        padding: "12px 18px",
                        borderRadius: 14,
                        border: `2px solid ${home ? BAD : C.teal}`,
                        background: `${C.panel}CC`,
                      }}
                    >
                      <div style={{ ...mono(17) }}>run {i + 1}</div>
                      <div style={{ fontFamily: F.bold, fontSize: 26, color: home ? BAD : C.white, whiteSpace: "nowrap" }}>{ans}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
