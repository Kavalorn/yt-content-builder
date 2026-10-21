import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { Phase } from "../../shared/Scene";
import { Slider } from "../../shared/Slider";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard, CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { CommitRow } from "../components/CommitRow";
import { DiffusionRow } from "../components/DiffusionRow";
import { DIFF, L2R, NCM } from "../components/palette";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The left-to-right answer used across the act; token three is the one that goes wrong. */
const WRONG = ["Water", " freezes", " above", " zero", " degrees", "."];
const RIGHT = ["Water", " freezes", " at", " zero", " degrees", "."];

const Suggestion: React.FC<{ text: string; tapAt?: number; enterAt: number }> = ({ text, tapAt, enterAt }) => {
  const frame = useCurrentFrame();
  const p = useEnter(enterAt, 8);
  const tap = tapAt === undefined ? 0 : interpolate(frame, [tapAt, tapAt + 3, tapAt + 14], [0, 1, 0.3], clamp);
  return (
    <div
      style={{
        flex: 1,
        textAlign: "center",
        padding: "12px 0",
        borderRadius: 10,
        fontFamily: F.bold,
        fontSize: 24,
        color: tap > 0.05 ? C.bgDeep : C.white,
        background: tap > 0.05 ? `rgba(21, 242, 214, ${tap})` : "transparent",
        opacity: p,
      }}
    >
      {text}
    </div>
  );
};

/** The phone keyboard's suggestion bar is next-token prediction; the chatbot is the same loop with locks. */
export const Commit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const tap1 = r(82.7);
  const tap2 = r(83.9);
  const typed = frame >= tap2 + 3 ? "See you tomorrow morning" : frame >= tap1 + 3 ? "See you tomorrow" : "See you";
  const commitTimes = [r(85.4), r(86.6), r(88.0), r(88.5), r(89.0), r(89.5)];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(85.0)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <PhoneFrame width={430} delay={r(81.0)} lit={0.6}>
            <div style={{ position: "absolute", inset: 0, background: C.bgDeep, display: "flex", flexDirection: "column", padding: "70px 22px 26px" }}>
              <div style={{ alignSelf: "flex-start", background: C.panel, borderRadius: 18, padding: "12px 18px", fontFamily: F.regular, fontSize: 24, color: C.white }}>
                Dinner this week?
              </div>
              <div style={{ flex: 1 }} />
              <div style={{ borderRadius: 22, border: `2px solid ${C.teal}`, padding: "12px 18px", fontFamily: F.regular, fontSize: 24, color: C.white, minHeight: 56 }}>
                {typed}
                <span style={{ color: NCM, opacity: Math.floor(frame / 15) % 2 === 0 ? 1 : 0 }}>|</span>
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 14, borderTop: `1px solid ${C.panel}`, paddingTop: 10 }}>
                {frame < tap1 + 3 ? (
                  <>
                    <Suggestion text="soon" enterAt={r(81.4)} />
                    <Suggestion text="tomorrow" enterAt={r(81.4)} tapAt={tap1} />
                    <Suggestion text="later" enterAt={r(81.4)} />
                  </>
                ) : (
                  <>
                    <Suggestion text="then" enterAt={tap1 + 3} />
                    <Suggestion text="morning" enterAt={tap1 + 3} tapAt={tap2} />
                    <Suggestion text="at" enterAt={tap1 + 3} />
                  </>
                )}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 6, marginTop: 10 }}>
                {new Array(30).fill(0).map((_, i) => (
                  <div key={i} style={{ height: 40, borderRadius: 6, background: C.panel }} />
                ))}
              </div>
            </div>
          </PhoneFrame>
          <div style={{ width: 640 }}>
            <Kicker delay={r(81.6)}>Your keyboard</Kicker>
            <div style={{ fontFamily: F.display, fontSize: 76, lineHeight: 1.05, color: C.white, marginTop: 20, opacity: useEnter(r(81.9), 14) }}>
              pick the next word.
              <br />
              <span style={{ color: NCM, textShadow: textGlow(NCM, 0.6) }}>repeat.</span>
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(85.0)} to={r(95.01) + 10} style={{ justifyContent: "flex-start", paddingTop: 170 }}>
        <Kicker delay={r(85.0)} accent={C.white}>
          Left to right · one trip per token
        </Kicker>
        <CommitRow tokens={WRONG} times={commitTimes} style={{ marginTop: 36 }} />
        <div style={{ marginTop: 44, opacity: useEnter(r(87.7), 14) }}>
          <UnitGrid
            cols={50}
            rows={20}
            cell={13}
            gap={4}
            delay={r(87.9)}
            litOver={r(92.6) - r(87.9)}
            accent={L2R}
            label="1,000-token answer"
            unit="1 pass through the model"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Token three goes wrong after it is locked, and everything after it is chained to it. */
export const BadCall: SceneComponent = ({ start }) => {
  const r = rel(start);
  const quote = useEnter(r(98.7), 16);

  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 170 }}>
      <CommitRow tokens={WRONG} times={[-60, -55, -50, -45, -40, -35]} bad={{ index: 2, at: r(95.5) }} numbered />
      <div style={{ width: 1500, marginTop: 70, opacity: quote, translate: `0px ${(1 - quote) * 18}px`, display: "flex", gap: 30 }}>
        <div style={{ fontFamily: F.display, fontSize: 160, lineHeight: 0.8, color: NCM, textShadow: textGlow(NCM, 0.6) }}>“</div>
        <div>
          <div style={{ fontFamily: F.bold, fontSize: 50, lineHeight: 1.3, color: C.white }}>
            The AR baselines struggle with left-to-right generation, which{" "}
            <span style={{ color: NCM }}>commits to individual tokens without revising earlier decisions.</span>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginTop: 26 }}>— NCM paper, Section 4.4</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The other camp: every slot redrawn on every pass, settling in no particular order. */
export const Diffusion: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 170 }}>
      <Kicker delay={r(105.5)} accent={DIFF}>
        Diffusion language models
      </Kicker>
      <DiffusionRow
        tokens={RIGHT}
        passAt={r(107.8)}
        passEvery={3}
        passes={128}
        revealAt={[r(109.6), r(113.4), r(112.6), r(111.4), r(110.6), r(108.8)]}
        style={{ marginTop: 40 }}
      />
      <div style={{ display: "flex", gap: 40, marginTop: 70 }}>
        <FeatureCard
          delay={r(115.5)}
          accent={DIFF}
          width={560}
          icon={<Icon name="server" size={40} color={DIFF} />}
          title="In production"
          value="Mercury"
          sub="Inception Labs"
        />
        <FeatureCard
          delay={r(117.6)}
          accent={DIFF}
          width={560}
          icon={<Icon name="server" size={40} color={DIFF} />}
          title="In production"
          value="DiffusionGemma"
          sub="diffusion LM, served"
        />
      </div>
    </AbsoluteFill>
  );
};

const CatchChip: React.FC<{ n: number; label: string; enterAt: number; from: number; to: number }> = ({ n, label, enterAt, from, to }) => {
  const frame = useCurrentFrame();
  const p = useEnter(enterAt, 12);
  const on = frame >= from && frame < to;
  const past = frame >= to;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "14px 26px",
        borderRadius: 14,
        border: `2px solid ${on ? DIFF : `${C.gray}44`}`,
        background: on ? `${DIFF}18` : "transparent",
        boxShadow: on ? glow(DIFF, 0.5) : "none",
        opacity: p * (past ? 0.55 : 1),
        translate: `0px ${(1 - p) * 12}px`,
      }}
    >
      <div style={{ fontFamily: F.display, fontSize: 40, color: on ? DIFF : C.gray }}>{n}</div>
      <div style={{ fontFamily: F.bold, fontSize: 30, color: on ? C.white : C.gray }}>{label}</div>
    </div>
  );
};

/** The paper's three catches, one rail on top, one picture per catch. */
export const Catches: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const c1 = r(122.47);
  const c2 = r(127.81);
  const c3 = r(142.53);
  const end = r(152.27) + 20;

  const slotW = 170;
  const gapW = 16;
  const rowW = RIGHT.length * slotW + (RIGHT.length - 1) * gapW;
  const cx = (i: number) => i * (slotW + gapW) + slotW / 2;
  const arcs = interpolate(frame, [r(129.4), r(131.4)], [0, 1], { ...clamp, easing: EASE });
  const blocks = interpolate(frame, [r(136.6), r(137.3)], [0, 1], { ...clamp, easing: EASE });
  const cacheBad = useEnter(r(133.3), 12);
  const blockFill = (k: number) => interpolate(frame, [r(137.6) + k * 38, r(137.6) + k * 38 + 34], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 160 }}>
      <div style={{ display: "flex", gap: 24 }}>
        <CatchChip n={1} label="Fewer passes" enterAt={r(120.4)} from={c1} to={c2} />
        <CatchChip n={2} label="No KV cache" enterAt={r(120.6)} from={c2} to={c3} />
        <CatchChip n={3} label="Training bill" enterAt={r(120.8)} from={c3} to={end} />
      </div>

      <Phase from={c1} to={c2 + 6} style={{ paddingTop: 190 }}>
        <Slider label="refinement passes" fromValue={128} toValue={8} min={0} max={128} decimals={0} delay={c1} moveAt={r(123.6)} moveDuration={45} accent={DIFF} width={1100} />
        <DiffusionRow
          tokens={RIGHT}
          revealAt={RIGHT.map(() => -10)}
          passes={1}
          counter={false}
          corrupt={{ at: r(125.0), tokens: [null, " water", " the", null, " degrees", " the"] }}
          style={{ marginTop: 60 }}
        />
      </Phase>

      <Phase from={c2} to={c3 + 6} style={{ paddingTop: 150 }}>
        <div style={{ position: "relative", width: rowW, height: 300 }}>
          <svg width={rowW} height={200} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {RIGHT.flatMap((_, i) =>
              RIGHT.map((__, j) => {
                if (j <= i) return null;
                const h = 30 + (j - i) * 28;
                const sameBlock = Math.floor(i / 2) === Math.floor(j / 2);
                return (
                  <path
                    key={`${i}-${j}`}
                    d={`M${cx(i)},190 Q${(cx(i) + cx(j)) / 2},${190 - h * 2} ${cx(j)},190`}
                    fill="none"
                    stroke={DIFF}
                    strokeWidth={2.5}
                    strokeOpacity={0.75 * arcs * (sameBlock ? 1 : 1 - 0.8 * blocks)}
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={1 - arcs}
                  />
                );
              }),
            )}
          </svg>
          <div style={{ position: "absolute", left: 0, top: 200, display: "flex", gap: gapW }}>
            {RIGHT.map((t, i) => (
              <div
                key={i}
                style={{
                  width: slotW,
                  height: 90,
                  borderRadius: 14,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: 40,
                  color: C.white,
                  background: C.panel,
                  border: `2px solid ${DIFF}aa`,
                  boxShadow: arcs > 0 && blocks < 1 ? glow(DIFF, 0.5) : "none",
                }}
              >
                {t.trim()}
              </div>
            ))}
          </div>
          {[0, 1, 2].map((k) => (
            <div
              key={k}
              style={{
                position: "absolute",
                left: k * 2 * (slotW + gapW) - 8,
                top: 192,
                width: 2 * slotW + gapW + 16,
                height: 106,
                borderRadius: 18,
                border: `3px solid ${C.white}`,
                opacity: blocks * 0.8,
              }}
            >
              <div style={{ position: "absolute", left: 10, right: 10, bottom: -26, height: 10, borderRadius: 5, background: `${C.gray}33` }}>
                <div style={{ height: 10, borderRadius: 5, background: DIFF, width: `${blockFill(k) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 40, marginTop: 60, alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "16px 28px",
              borderRadius: 14,
              border: `2px solid ${blocks > 0.5 ? C.teal : C.danger}`,
              background: `${blocks > 0.5 ? C.teal : C.danger}18`,
              opacity: cacheBad,
            }}
          >
            <Icon name={blocks > 0.5 ? "check" : "cross"} size={36} color={blocks > 0.5 ? NCM : C.danger} />
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>KV cache</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: blocks }}>
            <Icon name="clock" size={36} color={DIFF} />
            <div style={{ fontFamily: F.mono, fontSize: 30, color: DIFF }}>block 1 → block 2 → block 3</div>
          </div>
        </div>
      </Phase>

      <Phase from={c3} to={end} style={{ paddingTop: 170 }}>
        <div style={{ display: "flex", gap: 18 }}>
          <Chip delay={r(144.4)} accent={DIFF} size={30}>
            DUO
          </Chip>
          <Chip delay={r(144.8)} accent={DIFF} size={30}>
            MDLM
          </Chip>
          <Chip delay={r(146.4)} accent={C.teal} size={30}>
            OpenWebText
          </Chip>
        </div>
        <div style={{ display: "flex", gap: 160, marginTop: 60 }}>
          <StatCard delay={r(147.6)} accent={DIFF} size={150} value="1M" label="training steps" />
          <StatCard
            delay={r(149.4)}
            accent={DIFF}
            size={150}
            value={<CountUp to={500} delay={r(149.4)} duration={30} suffix="B+" />}
            label="tokens processed"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** One camp too slow, the other redrawing too much — then the question NCM actually changes. */
export const TwoCamps: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const slot = useEnter(r(157.0), 14);
  const strike = interpolate(frame, [r(159.4), r(159.8)], [0, 1], { ...clamp, easing: EASE });
  const concept = useEnter(r(160.0), 14);
  const four = RIGHT.slice(0, 4);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(156.77)}>
        <SplitCompare
          left={
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
              <Kicker delay={4} accent={C.white}>
                Left-to-right
              </Kicker>
              <CommitRow tokens={four} times={[10, 32, 54, 76]} size={32} slot={110} />
              <Chip delay={r(153.4)} accent={L2R} size={28}>
                1 token per pass
              </Chip>
            </div>
          }
          right={
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
              <Kicker delay={8} accent={DIFF}>
                Diffusion
              </Kicker>
              <DiffusionRow tokens={four} revealAt={[70, 50, 90, 30]} passAt={10} passEvery={3} passes={128} counter={false} size={32} slot={110} />
              <Chip delay={r(155.0)} accent={DIFF} size={28}>
                every token, every pass
              </Chip>
            </div>
          }
        />
      </Phase>

      <Phase from={r(156.77)} to={r(161.98) + 10}>
        <Chip delay={r(156.9)} accent={NCM} solid size={32}>
          NCM
        </Chip>
        <div
          style={{
            marginTop: 40,
            width: 760,
            height: 260,
            borderRadius: 26,
            border: `3px dashed ${concept > 0.5 ? NCM : C.gray}`,
            background: concept > 0.5 ? `${NCM}12` : C.panel,
            boxShadow: concept > 0.5 ? glow(NCM, concept) : "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 50,
            opacity: slot,
          }}
        >
          <div style={{ position: "relative", fontFamily: F.mono, fontSize: 70, color: C.gray, opacity: 1 - 0.5 * concept }}>
            token
            <div
              style={{
                position: "absolute",
                left: -10,
                right: -10,
                top: "52%",
                height: 6,
                background: C.danger,
                scale: `${strike} 1`,
                transformOrigin: "left center",
              }}
            />
          </div>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 96,
              color: NCM,
              textShadow: textGlow(NCM, 0.9),
              opacity: concept,
              translate: `0px ${(1 - concept) * 16}px`,
            }}
          >
            concept
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
