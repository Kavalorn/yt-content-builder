import type React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DepthSelect } from "../../shared/DepthSelect";
import { Icon } from "../../shared/Icons";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CrossKV } from "../components/CrossKV";
import { WHISTLE } from "../components/palette";
import { Pill } from "../components/Pill";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EMPTY = '""';

const Arrow: React.FC<{ opacity?: number; color?: string }> = ({ opacity = 1, color = C.gray }) => (
  <svg width={60} height={30} viewBox="0 0 60 30" style={{ opacity, flexShrink: 0 }}>
    <path d="M2 15 H50 M38 4 L54 15 L38 26" stroke={color} strokeWidth={3} fill="none" />
  </svg>
);

/**
 * The cache that makes the decoder cheap: every layer's view of the audio
 * filled in one sweep the moment the clip arrives, then read — never
 * refilled — while the decode-step counter runs.
 */
export const ComputeOnce: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(140.9)}>Cross-attention, computed once</Kicker>
      <div style={{ height: 60 }} />
      <CrossKV
        delay={r(140.9)}
        rowsAt={r(144.3)}
        gates={[0.9, 0.55, 0.75, 0.35, 0.65, 0.95, 0.45, 0.8]}
        fillAt={r(151.0)}
        doneAt={r(156.8)}
        decodeAt={r(160.1)}
        every={7}
      />
    </AbsoluteFill>
  );
};

const BEAMS = [0, 1, 2, 3, 4];

/**
 * Five candidate transcripts against one audio cache. The naive cost — one
 * audio pass per beam — is drawn at the end of every lane and struck on the
 * line that says it is not paid; what each beam actually carries is a short
 * text cache, which keeps growing.
 */
export const FiveBeams: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const blockP = interpolate(frame, [r(162.4), r(162.9)], [0, 1], { ...clamp, easing: EASE });
  const ghostP = interpolate(frame, [r(167.3), r(167.9)], [0, 1], { ...clamp, easing: EASE });
  const strike = interpolate(frame, [r(170.6), r(171.2)], [0, 1], { ...clamp, easing: EASE });
  const lit = interpolate(frame, [r(171.4), r(172.0)], [0, 1], { ...clamp, easing: EASE });
  const laneH = 86;
  const laneGap = 18;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(162.4)}>Beam search · 5 candidates</Kicker>
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        {/* The one audio cache */}
        <div
          style={{
            width: 250,
            height: BEAMS.length * laneH + (BEAMS.length - 1) * laneGap,
            borderRadius: 16,
            border: `2px solid ${WHISTLE}`,
            background: `repeating-linear-gradient(90deg, ${WHISTLE}44 0px, ${WHISTLE}44 3px, ${WHISTLE}18 3px, ${WHISTLE}18 6px)`,
            boxShadow: glow(WHISTLE, 0.4),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            opacity: blockP,
            translate: `${(1 - blockP) * -20}px 0px`,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white, background: `${C.bg}cc`, padding: "4px 14px", borderRadius: 8 }}>
            audio K/V
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: WHISTLE, background: `${C.bg}cc`, padding: "4px 12px", borderRadius: 6 }}>
            ×1
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: laneGap }}>
          {BEAMS.map((i) => {
            const at = r(162.7) + i * 4;
            const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
            const grow = interpolate(frame, [at + 10, r(175.2)], [0.18, 0.55 + ((i * 37) % 30) / 100], clamp);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", height: laneH, opacity: p }}>
                <div style={{ width: 90, height: 3, background: `${WHISTLE}99`, transformOrigin: "left center", scale: `${p} 1` }} />
                <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, width: 110, textAlign: "center" }}>
                  beam {i + 1}
                </div>
                {/* Text cache: short, and allowed to grow. */}
                <div
                  style={{
                    position: "relative",
                    width: 520,
                    height: laneH - 26,
                    borderRadius: 10,
                    border: `1.5px solid ${C.gray}33`,
                    background: `${C.bgDeep}aa`,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${grow * 100}%`,
                      borderRadius: 10,
                      background: `linear-gradient(90deg, ${C.white}${lit > 0.5 ? "40" : "22"}, ${C.white}10)`,
                      border: `1.5px solid ${lit > 0.5 ? C.white : `${C.gray}66`}`,
                      boxShadow: lit > 0.5 ? glow(C.white, 0.15 * lit) : "none",
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: 16,
                      fontFamily: F.mono,
                      fontSize: 20,
                      color: C.white,
                      boxSizing: "border-box",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                    }}
                  >
                    text cache
                  </div>
                </div>
                {/* What it would cost without the shared cache. */}
                <div
                  style={{
                    position: "relative",
                    marginLeft: 40,
                    width: 230,
                    height: laneH - 26,
                    borderRadius: 10,
                    border: `2px dashed ${C.danger}`,
                    background: `${C.danger}14`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: C.danger,
                    opacity: ghostP * (1 - strike * 0.7),
                    translate: `${(1 - ghostP) * 20}px 0px`,
                  }}
                >
                  audio pass
                  <div
                    style={{
                      position: "absolute",
                      left: -8,
                      right: -8,
                      top: "50%",
                      height: 4,
                      background: C.danger,
                      transformOrigin: "left center",
                      scale: `${strike} 1`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", gap: 30 }}>
        <Pill icon="cross" accent={C.danger} delay={r(167.9)} size={30}>
          5 × audio
        </Pill>
        <Pill icon="check" delay={r(171.4)} size={30} solid>
          5 short text caches
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The decoder as a ladder of trained exits. The pointer climbs every rung
 * (each one is a model in its own right), settles where a load-time flag
 * would put it, and then hops around while the encoder column — locked —
 * never changes.
 */
export const DepthLadder: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(175.4)}>Decoder depth, chosen at load</Kicker>
      <div style={{ height: 120 }} />
      <DepthSelect
        delay={r(175.4)}
        fixed={{ label: "Encoder", sub: "always 8 blocks", blocks: 8, accent: C.teal }}
        select={{ label: "Decoder", sub: "every depth trained", blocks: 8, min: 2, accent: WHISTLE }}
        exitsAt={r(177.6)}
        steps={[
          { at: r(178.4), depth: 2 },
          { at: r(178.9), depth: 3 },
          { at: r(179.4), depth: 4 },
          { at: r(179.9), depth: 5 },
          { at: r(180.4), depth: 6 },
          { at: r(180.9), depth: 7 },
          { at: r(181.4), depth: 8 },
          { at: r(182.6), depth: 4 },
          { at: r(186.4), depth: 2 },
          { at: r(187.4), depth: 6 },
        ]}
        lockAt={r(184.5)}
        lockLabel="never cut"
        blockWidth={320}
        blockHeight={46}
        columnGap={260}
      />
      <div style={{ height: 50 }} />
      <Pill icon="sliders" delay={r(182.6)} size={30}>
        1 flag at load
      </Pill>
    </AbsoluteFill>
  );
};

/**
 * A loudness gate in front of the decoder: a near-flat clip, a meter that
 * stays under its threshold, a beam search that is skipped, and two empty
 * fields where a transcript and a language would have been.
 */
export const Silence: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const meterP = interpolate(frame, [r(189.9), r(190.4)], [0, 1], { ...clamp, easing: EASE });
  const level =
    interpolate(frame, [r(190.4), r(192.0)], [0, 0.16], { ...clamp, easing: EASE }) +
    (frame > r(192.0) ? Math.sin(frame * 0.7) * 0.012 : 0);
  const below = interpolate(frame, [r(194.6), r(195.0)], [0, 1], clamp);
  const skip = interpolate(frame, [r(196.8), r(197.3)], [0, 1], { ...clamp, easing: EASE });
  const outP = interpolate(frame, [r(195.2), r(195.7)], [0, 1], { ...clamp, easing: EASE });
  const langP = interpolate(frame, [r(196.0), r(196.5)], [0, 1], { ...clamp, easing: EASE });
  const fakeP = interpolate(frame, [r(200.6), r(201.0)], [0, 1], { ...clamp, easing: EASE });
  const fakeStrike = interpolate(frame, [r(201.2), r(201.7)], [0, 1], { ...clamp, easing: EASE });
  const threshold = 0.38;
  const meterH = 380;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(188.7)}>Silence gate</Kicker>
      <div style={{ height: 70 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        {/* The clip: a room with nobody talking. */}
        <div
          style={{
            width: 300,
            padding: "30px 20px",
            borderRadius: 16,
            border: `1.5px solid ${C.gray}44`,
            background: `${C.panel}aa`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            opacity: interpolate(frame, [r(188.8), r(189.3)], [0, 1], clamp),
          }}
        >
          <Waveform width={250} height={80} bars={24} color={C.gray} seed="room" amplitude={0.07} />
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>clip</div>
        </div>

        <Arrow opacity={meterP} />

        {/* Loudness meter with the threshold drawn on it. */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: meterP }}>
          <div
            style={{
              position: "relative",
              width: 90,
              height: meterH,
              borderRadius: 12,
              border: `1.5px solid ${C.gray}55`,
              background: `${C.bgDeep}cc`,
              overflow: "visible",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 8,
                right: 8,
                bottom: 8,
                height: (meterH - 16) * Math.max(0, level),
                borderRadius: 8,
                background: below > 0.5 ? C.gray : C.teal,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: -16,
                right: -16,
                bottom: meterH * threshold,
                height: 3,
                background: WHISTLE,
                boxShadow: glow(WHISTLE, 0.6),
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 110,
                bottom: meterH * threshold - 14,
                fontFamily: F.mono,
                fontSize: 22,
                color: WHISTLE,
                whiteSpace: "nowrap",
              }}
            >
              threshold
            </div>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: below > 0.5 ? C.white : C.gray }}>
            {below > 0.5 ? "below" : "loudness"}
          </div>
        </div>

        <div style={{ width: 100 }} />
        <Arrow opacity={meterP * (1 - skip * 0.7)} />

        {/* The search that never runs. */}
        <div
          style={{
            position: "relative",
            width: 260,
            padding: "34px 0",
            borderRadius: 14,
            border: `1.5px ${skip > 0.5 ? "dashed" : "solid"} ${skip > 0.5 ? `${C.gray}66` : C.teal}`,
            background: `${C.panel}${skip > 0.5 ? "44" : "cc"}`,
            textAlign: "center",
            opacity: interpolate(frame, [r(189.2), r(189.7)], [0, 1], clamp) * (1 - skip * 0.45),
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 32, color: skip > 0.5 ? C.gray : C.white }}>Beam search</div>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: -22,
              translate: "-50% 0px",
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 2,
              color: C.bg,
              background: C.gray,
              padding: "4px 12px",
              borderRadius: 6,
              opacity: skip,
              whiteSpace: "nowrap",
            }}
          >
            SKIPPED
          </div>
        </div>

        <Arrow opacity={outP} color={WHISTLE} />

        {/* Output: two empty fields, and the invented text that is not there. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              width: 400,
              padding: "26px 30px",
              borderRadius: 16,
              border: `1.5px solid ${WHISTLE}88`,
              background: `${C.bg}ee`,
              boxShadow: glow(WHISTLE, 0.25),
              display: "flex",
              flexDirection: "column",
              gap: 18,
              fontFamily: F.mono,
              fontSize: 30,
              opacity: outP,
              translate: `${(1 - outP) * -16}px 0px`,
            }}
          >
            <div>
              <span style={{ color: C.gray }}>transcript </span>
              <span style={{ color: WHISTLE, textShadow: textGlow(WHISTLE, 0.5) }}>{EMPTY}</span>
            </div>
            <div style={{ opacity: langP }}>
              <span style={{ color: C.gray }}>language&nbsp;&nbsp; </span>
              <span style={{ color: WHISTLE, textShadow: textGlow(WHISTLE, 0.5) }}>{EMPTY}</span>
            </div>
          </div>
          <div
            style={{
              position: "relative",
              alignSelf: "flex-start",
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "12px 24px",
              borderRadius: 999,
              border: `1.5px dashed ${C.danger}aa`,
              fontFamily: F.bold,
              fontSize: 28,
              color: C.danger,
              opacity: fakeP * (1 - fakeStrike * 0.4),
            }}
          >
            <Icon name="chat" size={30} color={C.danger} />
            hallucinated text
            <div
              style={{
                position: "absolute",
                left: -10,
                right: -10,
                top: "50%",
                height: 4,
                background: C.danger,
                transformOrigin: "left center",
                scale: `${fakeStrike} 1`,
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The one subscribe beat in the film. The reason is spoken; the card only
 * carries the gesture. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(203.3)} pressAt={r(207.4)} />
    </AbsoluteFill>
  );
};
