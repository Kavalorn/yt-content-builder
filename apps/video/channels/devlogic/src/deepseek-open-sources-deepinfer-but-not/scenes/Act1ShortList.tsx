import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Icon, type IconName } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { ModuleBay } from "../../shared/ModuleBay";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Phase } from "../../shared/Scene";
import { StageRail } from "../../shared/StageRail";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, mixHex, useEnter } from "../../shared/theme";
import { EngineIO } from "../components/EngineIO";
import { Mark } from "../components/Mark";
import { PIECES } from "../components/pieces";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The README's own heading for the list, verbatim. */
const REQUIRED = "Required for a complete inference service";
const NOT_INCLUDED = "(not included in this release)";

/**
 * Cold open. DeepSeek's production service as one running machine — engine in
 * the middle, three unnamed bays pulsing into it — and then the engine alone
 * lifts out of the chassis under its name. The bays stay behind, still
 * running: that is the whole film in one move, before a word of it is said.
 */
export const OpenEngine: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 80 }}>
      <ModuleBay
        width={1440}
        height={580}
        label="production service"
        mark={<Mark name="deepseek" size={34} delay={r(0.48)} />}
        core={{ label: "DeepInfer", sub: "inference engine", icon: "cpu" }}
        coreLabelAt={r(4.84)}
        bays={PIECES.map((p, i) => ({ icon: p.icon, side: p.side, at: r(1.3) + i * 7 }))}
        pulseAt={r(1.8)}
        liftAt={r(5.5)}
        liftBy={240}
        liftLabel="open source"
        delay={r(0.1)}
      />
    </AbsoluteFill>
  );
};

/**
 * The list itself, in the README's own words. The heading is a quote; the three
 * rows are written down as they are spoken and struck through as "not
 * included" while their slots stay where they are.
 */
export const ShortList: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = interpolate(frame, [r(12.6), r(13.6)], [0, 1], { ...clamp, easing: EASE });
  const sub = interpolate(frame, [r(15.0), r(15.8)], [0, 1], { ...clamp, easing: EASE });
  const count = interpolate(frame, [r(17.56), r(18.1)], [0, 1], { ...clamp, easing: EASE });
  const author = useEnter(r(11.08), 14);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <AppWindow title="DeepInfer · README.md" width={1580} height={840} delay={r(9.8)}>
        <div style={{ padding: "40px 70px", display: "flex", flexDirection: "column", gap: 30 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark name="deepseek" size={46} delay={r(11.08)} />
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 24,
                letterSpacing: 2,
                color: C.gray,
                opacity: author,
              }}
            >
              DeepSeek · DeepInfer
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "flex-start", gap: 30 }}>
            <div style={{ flex: 1, opacity: head, translate: `0px ${(1 - head) * 14}px` }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
                <span style={{ fontFamily: F.mono, fontSize: 40, color: C.teal }}>##</span>
                <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white, lineHeight: 1.1 }}>{REQUIRED}</span>
              </div>
              <div
                style={{
                  marginTop: 12,
                  marginLeft: 66,
                  fontFamily: F.mono,
                  fontSize: 32,
                  color: C.danger,
                  opacity: sub,
                }}
              >
                {NOT_INCLUDED}
              </div>
            </div>
            <div
              style={{
                width: 108,
                height: 108,
                borderRadius: 54,
                border: `3px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.9),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 62,
                color: C.neon,
                opacity: count,
                translate: `0px ${(1 - count) * 16}px`,
              }}
            >
              3
            </div>
          </div>

          <div style={{ height: 1, background: `${C.gray}33`, opacity: head }} />

          <Ledger
            width={1420}
            size={40}
            items={[
              { label: "A KV cache system", at: r(18.62), state: "missing", missAt: r(19.7) },
              { label: "VE / Prefill / Decode disaggregation", at: r(20.4), state: "missing", missAt: r(22.6) },
              {
                label: "Load balancing across replicas",
                sub: "data-parallel · prefill and decode",
                at: r(23.66),
                state: "missing",
                missAt: r(25.9),
              },
            ]}
          />
        </div>
      </AppWindow>
    </AbsoluteFill>
  );
};

const SourceCard: React.FC<{
  icon?: IconName;
  mark?: React.ReactNode;
  label: string;
  sub: string;
  at: number;
  struckAt?: number;
  lit?: boolean;
}> = ({ icon, mark, label, sub, at, struckAt, lit = false }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const s =
    struckAt === undefined ? 0 : interpolate(frame, [struckAt, struckAt + 12], [0, 1], { ...clamp, easing: EASE });
  const color = lit ? C.neon : C.gray;
  return (
    <div
      style={{
        position: "relative",
        width: 600,
        height: 150,
        borderRadius: 20,
        padding: "0 34px",
        display: "flex",
        alignItems: "center",
        gap: 28,
        background: lit ? `linear-gradient(90deg, ${C.neon}22, rgba(42,50,58,0.8))` : "rgba(42,50,58,0.55)",
        border: `2px solid ${lit ? C.neon : `${C.gray}55`}`,
        boxShadow: lit ? glow(C.neon, 0.9) : undefined,
        opacity: e * (1 - s * 0.6),
        translate: `${(1 - e) * -30}px 0px`,
      }}
    >
      {mark ?? (icon ? <Icon name={icon} size={60} color={color} /> : null)}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, lineHeight: 1 }}>{label}</div>
        <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2 }}>{sub}</div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 20,
          right: 20,
          top: "50%",
          height: 4,
          borderRadius: 2,
          background: C.danger,
          transformOrigin: "left center",
          scale: `${s} 1`,
        }}
      />
    </div>
  );
};

/** Feature rows as the README lists them above the "not included" block. */
const FEATURES = [
  "DeepSeek V4.1 Flash",
  "NVIDIA SM100 · Huawei Ascend 950",
  "FlashMLA · DeepGEMM · DeepEP",
  "Speculative decoding",
  "Batch-invariant, deterministic",
  "Structured outputs",
];

/**
 * Who wrote the list. Two plausible authors are dealt and struck; the third is
 * DeepSeek, wired to its own README, where the "not included" block sits a few
 * lines under the feature list — and stays lit when the features dim.
 */
export const WhoSaysIt: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const feats = interpolate(frame, [r(37.54), r(38.2)], [1, 0.3], { ...clamp, easing: EASE });
  const block = interpolate(frame, [r(35.7), r(36.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 70 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        <Kicker delay={r(27.3)}>Who wrote the list</Kicker>
        <SourceCard icon="user" label="A critic" sub="outside opinion" at={r(28.96)} struckAt={r(29.7)} />
        <SourceCard icon="eye" label="A competitor" sub="reading the code" at={r(29.98)} struckAt={r(31.7)} />
        <SourceCard
          mark={<Mark name="deepseek" size={64} delay={r(32.6)} />}
          label="DeepSeek"
          sub="its own README"
          at={r(32.6)}
          lit
        />
      </div>

      <AppWindow title="DeepInfer · README.md" width={880} height={800} delay={r(33.3)}>
        <div style={{ padding: "34px 44px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ opacity: feats, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontFamily: F.mono, fontSize: 28, color: C.teal }}>## Features</div>
            {FEATURES.map((f, i) => (
              <Row key={f} at={r(34.0) + i * 4}>
                <Icon name="check" size={28} color={C.neon} strokeWidth={2.4} />
                <span style={{ fontFamily: F.regular, fontSize: 28, color: C.white }}>{f}</span>
              </Row>
            ))}
          </div>
          <div
            style={{
              marginTop: 18,
              padding: "22px 26px",
              borderRadius: 14,
              border: `2px solid ${C.danger}`,
              background: `${C.danger}14`,
              boxShadow: glow(C.danger, 0.5),
              display: "flex",
              flexDirection: "column",
              gap: 14,
              opacity: block,
              translate: `0px ${(1 - block) * 16}px`,
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, lineHeight: 1.15 }}>
              {REQUIRED} <span style={{ fontFamily: F.mono, fontSize: 24, color: C.danger }}>{NOT_INCLUDED}</span>
            </div>
            {PIECES.map((p) => (
              <div key={p.label} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <Icon name="cross" size={24} color={C.danger} strokeWidth={2.4} />
                <span style={{ fontFamily: F.regular, fontSize: 26, color: C.white }}>{p.label}</span>
              </div>
            ))}
          </div>
        </div>
      </AppWindow>
    </AbsoluteFill>
  );
};

const Row: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const e = useEnter(at, 12);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        opacity: e,
        translate: `${(1 - e) * 14}px 0px`,
      }}
    >
      {children}
    </div>
  );
};

/**
 * What the three pieces are for, and what is left without them. The full
 * service under a crowd that hits it at once; the bays empty, the crowd goes
 * dark, and the engine is what remains — prompts in, answers out.
 */
export const OfflineOnly: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const crowd = 34;
  const gone = interpolate(frame, [r(45.6), r(46.6)], [0, 1], { ...clamp, easing: EASE });
  const offlineTag = useEnter(r(47.6), 14);

  return (
    <>
      <Phase from={0} to={r(50.5)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          <div style={{ display: "flex", gap: 10, height: 64, alignItems: "flex-end" }}>
            {Array.from({ length: crowd }).map((_, i) => {
              const at = r(41.6) + i * 1.2;
              const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
              const bob = Math.sin((frame + i * 7) / 6) * 3 * (1 - gone);
              return (
                <div key={i} style={{ opacity: e * (1 - gone * 0.75), translate: `0px ${(1 - e) * 16 + bob}px` }}>
                  <PersonGlyph size={38} color={mixHex(C.neon, C.gray, gone)} fill={0.25} />
                </div>
              );
            })}
          </div>
          <ModuleBay
            width={1440}
            height={620}
            label="inference service"
            core={{ label: "DeepInfer", sub: "engine", icon: "cpu" }}
            coreContent={
              <div
                style={{
                  marginTop: 6,
                  padding: "8px 20px",
                  borderRadius: 999,
                  border: `2px solid ${C.neon}`,
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 2,
                  color: C.neon,
                  textTransform: "uppercase",
                  opacity: offlineTag,
                }}
              >
                offline inference
              </div>
            }
            bays={PIECES.map((p, i) => ({
              label: p.label,
              sub: p.sub,
              icon: p.icon,
              side: p.side,
              at: r(39.4) + i * 6,
              emptyAt: r(45.6) + i * 6,
            }))}
            pulseAt={r(39.5)}
            delay={r(39.2)}
          />
        </div>
      </Phase>

      <Phase from={r(50.2)} to={r(54.28)}>
        <EngineIO label="DeepInfer" sub="engine" tag="offline inference" tagAt={r(50.3)} flowAt={r(50.6)} delay={r(50.2)} />
      </Phase>
    </>
  );
};

/** One slab of the "whole stack": released (solid) or held back (dashed). */
const Slab: React.FC<{ label: string; icon: IconName; at: number; held: boolean }> = ({ label, icon, at, held }) => {
  const e = useEnter(at, 14);
  const color = held ? C.gray : C.neon;
  return (
    <div
      style={{
        width: 1080,
        height: 112,
        borderRadius: 16,
        display: "flex",
        alignItems: "center",
        gap: 26,
        padding: "0 36px",
        border: held ? `2px dashed ${C.gray}88` : `2px solid ${C.neon}`,
        background: held
          ? "repeating-linear-gradient(135deg, transparent 0 16px, rgba(160,170,178,0.07) 16px 18px)"
          : `linear-gradient(90deg, ${C.neon}2a, rgba(42,50,58,0.85))`,
        boxShadow: held ? undefined : glow(C.neon, 1),
        opacity: e,
        translate: `0px ${(1 - e) * 18}px`,
      }}
    >
      <Icon name={icon} size={50} color={color} />
      <span style={{ fontFamily: F.bold, fontSize: 40, color: held ? C.gray : C.white }}>{label}</span>
      <span
        style={{
          marginLeft: "auto",
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: held ? C.danger : C.neon,
        }}
      >
        {held ? "not released" : "open source"}
      </span>
    </div>
  );
};

/**
 * The framing. The stack DeepSeek runs, top to bottom, with only the bottom
 * slab released; then the three questions the rest of the film answers, on a
 * rail, each lit as it is asked.
 */
export const NotTheStack: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <>
      <Phase from={0} to={r(60.2)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 18 }}>
            <Mark name="deepseek" size={52} delay={r(54.4)} />
            <Kicker delay={r(54.6)}>The whole stack</Kicker>
          </div>
          {[...PIECES]
            .reverse()
            .map((p, i) => (
              <Slab key={p.label} label={p.label} icon={p.icon} at={r(55.4) + (2 - i) * 5} held />
            ))}
          <Slab label="DeepInfer engine" icon="cpu" at={r(54.9)} held={false} />
        </div>
      </Phase>

      <Phase from={r(59.9)} to={r(68.19)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 80 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark name="deepseek" size={52} delay={r(60.1)} />
            <Kicker delay={r(60.3)}>The real story</Kicker>
          </div>
          <StageRail
            width={1500}
            size={34}
            stages={[
              { label: "In the box", sub: "what ships" },
              { label: "Missing", sub: "three pieces", accent: C.danger },
              { label: "The gap", sub: "the work to serve it" },
            ]}
            delays={[r(61.7), r(62.8), r(63.9)]}
            active={2}
            activeAt={r(64.4)}
            delay={r(60.6)}
          />
        </div>
      </Phase>
    </>
  );
};
