import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ClaimCard } from "../../shared/ClaimCard";
import { CollisionEvent, type EventParticle } from "../../shared/CollisionEvent";
import { Icon, type IconName } from "../../shared/Icons";
import { ModelBadge } from "../../shared/ModelBadge";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { EventWall } from "../components/EventWall";
import { JET_ONLY, MUON_ONLY, ODD_ONE, SIMPLE } from "../components/events";
import { TruthList } from "../components/TruthList";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Mark: React.FC<{ ok: boolean; text: string; at: number }> = ({ ok, text, at }) => {
  const e = useEnter(at, 12);
  const color = ok ? C.neon : C.danger;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: e, translate: `0px ${(1 - e) * 10}px` }}>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          border: `2px solid ${color}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: glow(color, 0.6),
        }}
      >
        <Icon name={ok ? "check" : "cross"} size={30} color={color} strokeWidth={2.6} />
      </div>
      <span style={{ fontFamily: F.bold, fontSize: 38, color: ok ? C.white : C.gray }}>{text}</span>
    </div>
  );
};

/**
 * The two requirements as columns and the two sources as rows. Real data
 * passes the first and fails the second; simulation lands last and passes
 * both — which is the whole reason it is in the film.
 */
export const HowToPretrain: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const lit = interpolate(frame, [r(154.8), r(155.4)], [0, 1], clamp);
  const realRow = useEnter(r(149.0), 14);
  const simRow = useEnter(r(154.7), 14);
  const cols = "360px 440px 440px";
  const head = (icon: IconName, text: string, at: number) => {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: interpolate(frame, [at, at + 12], [0, 1], clamp) }}>
        <Icon name={icon} size={34} color={C.gray} />
        <Mono size={24} color={C.gray} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
          {text}
        </Mono>
      </div>
    );
  };
  const row: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: cols,
    alignItems: "center",
    padding: "34px 40px",
    borderRadius: 22,
  };

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 26 }}>
      <div style={{ position: "absolute", top: 170, left: 140 }}>
        <Kicker delay={r(145.3)}>Pretraining data</Kicker>
      </div>
      <div style={{ ...row, paddingTop: 0, paddingBottom: 0 }}>
        <div />
        {head("database", "scale", r(148.6))}
        {head("check", "answers known", r(151.6))}
      </div>
      <div style={{ ...row, background: `${C.panel}aa`, border: `1px solid ${C.panel}`, opacity: realRow }}>
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Real data</div>
        <Mark ok text="1 EB" at={r(149.6)} />
        <Mark ok={false} text="none" at={r(152.6)} />
      </div>
      <div
        style={{
          ...row,
          background: `linear-gradient(160deg, ${C.neon}1c, ${C.bgDeep}ee)`,
          border: `2px solid ${lit > 0 ? C.neon : C.panel}`,
          boxShadow: glow(C.neon, lit),
          opacity: simRow,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white, textShadow: textGlow(C.neon, lit * 0.6) }}>Simulation</div>
        <Mark ok text="billions" at={r(155.0)} />
        <Mark ok text="every one" at={r(155.4)} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Generation in its real order: the list is written first, the detector
 * response is computed from it, and then the truth is lifted off the picture
 * — leaving signals on one side, their cause on the other, tied as a pair.
 */
export const Backwards: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const arrow = interpolate(frame, [r(166.7), r(167.3)], [0, 1], { ...clamp, easing: EASE });
  const truth = interpolate(frame, [r(170.6), r(171.6)], [1, 0], clamp);
  const pair = interpolate(frame, [r(172.2), r(173.0)], [0, 1], { ...clamp, easing: EASE });
  const sigLabel = useEnter(r(172.6), 12);
  const keyLabel = useEnter(r(174.6), 12);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 170, left: 140 }}>
        <Kicker delay={r(157.2)}>Simulated collision · truth first</Kicker>
      </div>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 40 }}>
        <div style={{ position: "relative" }}>
          <TruthList particles={SIMPLE} title="truth" delay={r(160.4)} at={r(160.8)} every={14} width={500} />
          <div style={{ position: "absolute", top: -56, left: 0, opacity: keyLabel }}>
            <Mono size={24} color={C.neon} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
              answer key
            </Mono>
          </div>
        </div>
        <div style={{ width: 220, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: arrow * (1 - pair * 0.6) }}>
          <Mono size={20} color={C.neon} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
            detector sim
          </Mono>
          <svg width={200} height={30} style={{ overflow: "visible" }}>
            <line x1={0} y1={15} x2={180 * arrow} y2={15} stroke={C.neon} strokeWidth={4} strokeLinecap="round" />
            <polygon points={`${180 * arrow + 18},15 ${180 * arrow},4 ${180 * arrow},26`} fill={C.neon} />
          </svg>
        </div>
        <div style={{ position: "relative" }}>
          <CollisionEvent particles={SIMPLE} size={580} truth={truth} drawAt={r(167.4)} drawOver={42} seed={5} delay={r(166.8)} />
          <div style={{ position: "absolute", top: -26, left: 0, width: "100%", textAlign: "center", opacity: sigLabel }}>
            <Mono size={24} color={C.white} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
              signals
            </Mono>
          </div>
        </div>
        {/* The pair bracket */}
        <svg width={1380} height={90} style={{ position: "absolute", left: 0, bottom: -100, overflow: "visible", opacity: pair }}>
          <path
            d="M10,0 L10,40 L1370,40 L1370,0"
            fill="none"
            stroke={C.neon}
            strokeWidth={3}
            strokeDasharray={1500}
            strokeDashoffset={1500 * (1 - pair)}
            style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }}
          />
          <line x1={690} y1={40} x2={690} y2={64} stroke={C.neon} strokeWidth={3} />
        </svg>
        <div style={{ position: "absolute", left: 0, width: 1380, bottom: -150, textAlign: "center", opacity: pair }}>
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>one pair</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The pair, named for what it is to a model: one training example. The
 * labelling cost is a zero on screen, and the order of events — label first,
 * signal second — is drawn as a two-point timeline.
 */
export const TrainingExample: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const card = useEnter(r(178.5), 16);
  const hand = useEnter(r(180.6), 12);
  const order = interpolate(frame, [r(182.9), r(183.9)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 50,
          padding: "50px 60px 40px",
          borderRadius: 28,
          border: `2px solid ${C.neon}`,
          background: `linear-gradient(160deg, ${C.panel}ee, ${C.bgDeep}ee)`,
          boxShadow: glow(C.neon, 1),
          opacity: card,
          translate: `0px ${(1 - card) * 20}px`,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -22,
            left: 50,
            padding: "6px 18px",
            borderRadius: 8,
            background: C.neon,
            color: C.bg,
            fontFamily: F.mono,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 3,
          }}
        >
          TRAINING EXAMPLE
        </div>
        <CollisionEvent particles={SIMPLE} size={420} truth={0} drawAt={-60} seed={5} />
        <Mono size={44} color={C.neon}>
          +
        </Mono>
        <TruthList particles={SIMPLE} title="label" rowHeight={56} width={440} at={0} every={0} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: hand }}>
          <Icon name="user" size={40} color={C.gray} />
          <Mono size={26} color={C.gray}>
            hand labels
          </Mono>
          <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>0</span>
        </div>
        <div style={{ position: "relative", width: 560, height: 70, opacity: order > 0 ? 1 : 0 }}>
          <svg width={560} height={70} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <line x1={20} y1={24} x2={20 + 520 * order} y2={24} stroke={`${C.gray}88`} strokeWidth={2} />
            <circle cx={20} cy={24} r={10} fill={C.neon} style={{ filter: `drop-shadow(0 0 8px ${C.neon})` }} />
            <circle cx={540} cy={24} r={10} fill={C.white} opacity={interpolate(order, [0.85, 1], [0, 1], clamp)} />
          </svg>
          <div style={{ position: "absolute", left: 0, top: 44 }}>
            <Mono size={22} color={C.neon}>
              label
            </Mono>
          </div>
          <div style={{ position: "absolute", right: 0, top: 44, opacity: interpolate(order, [0.85, 1], [0, 1], clamp) }}>
            <Mono size={22} color={C.white}>
              signal
            </Mono>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const STEPS = ["×1", "×1,000", "×1,000,000", "billions"];

/**
 * The single example multiplied: an order-of-magnitude counter steps up while
 * the wall fills, every tile ticked as carrying its own answer. Then the wall
 * steps back behind the mapping a model is left to learn from it.
 */
export const Billions: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stepAts = [r(185.25), r(185.8), r(186.3), r(187.0)];
  const step = stepAts.filter((a) => frame >= a).length - 1;
  const counter = useEnter(r(185.2), 8);
  const back = interpolate(frame, [r(191.4), r(192.1)], [1, 0.22], clamp);
  const map = useEnter(r(191.6), 16);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ opacity: back, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 92,
            color: step === 3 ? C.neon : C.white,
            textShadow: step === 3 ? textGlow(C.neon, 1) : "none",
            opacity: counter,
            height: 100,
            lineHeight: "100px",
          }}
        >
          {STEPS[Math.max(0, step)]}
        </div>
        <EventWall cols={9} rows={4} tile={150} gap={14} at={r(185.4)} every={0.5} keyAt={r(187.6)} seed={300} />
      </div>
      <div
        style={{
          position: "absolute",
          display: "flex",
          alignItems: "center",
          gap: 50,
          padding: "50px 70px",
          borderRadius: 30,
          background: `${C.bgDeep}ee`,
          border: `1px solid ${C.neon}55`,
          opacity: map,
          translate: `0px ${(1 - map) * 20}px`,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <CollisionEvent particles={SIMPLE} size={240} truth={0} drawAt={-60} seed={5} />
          <Mono size={22} color={C.white}>
            signals
          </Mono>
        </div>
        <svg width={120} height={20}>
          <line x1={0} y1={10} x2={104} y2={10} stroke={C.neon} strokeWidth={3} />
          <polygon points="120,10 104,2 104,18" fill={C.neon} />
        </svg>
        <ModelBadge name="mapping" sub="learned" delay={r(191.6)} orbSize={170} nameSize={36} />
        <svg width={120} height={20}>
          <line x1={0} y1={10} x2={104} y2={10} stroke={C.neon} strokeWidth={3} />
          <polygon points="120,10 104,2 104,18" fill={C.neon} />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {["μ", "e", "γ", "jet"].map((s) => (
              <div
                key={s}
                style={{
                  padding: "6px 22px",
                  borderRadius: 10,
                  border: `1px solid ${C.neon}88`,
                  background: `${C.neon}14`,
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.white,
                  textAlign: "center",
                }}
              >
                {s}
              </div>
            ))}
          </div>
          <Mono size={22} color={C.neon}>
            particles
          </Mono>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ReadCard: React.FC<{ particles: EventParticle[]; at: number; tag: string; odd?: boolean; seed: number }> = ({
  particles,
  at,
  tag,
  odd = false,
  seed,
}) => {
  const frame = useCurrentFrame();
  const e = useEnter(at, 12);
  const read = interpolate(frame, [at + 22, at + 34], [0, 1], clamp);
  const color = odd ? C.qwen : C.neon;
  return (
    <div
      style={{
        position: "relative",
        width: 520,
        padding: "30px 30px 26px",
        borderRadius: 26,
        background: `linear-gradient(160deg, ${C.panel}ee, ${C.bgDeep}ee)`,
        border: `2px solid ${read > 0.5 ? color : `${C.teal}55`}`,
        boxShadow: read > 0.5 ? glow(color, 0.9) : "0 20px 50px rgba(0,0,0,0.45)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 20,
        opacity: e,
        translate: `0px ${(1 - e) * 18}px`,
      }}
    >
      <CollisionEvent particles={particles} size={440} truth={read} drawAt={at + 2} drawOver={20} seed={seed} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "8px 26px",
          borderRadius: 999,
          background: odd ? "transparent" : color,
          border: `2px solid ${color}`,
          color: odd ? color : C.bg,
          fontFamily: F.bold,
          fontSize: 38,
          opacity: read,
          translate: `0px ${(1 - read) * 10}px`,
        }}
      >
        {odd ? <Icon name="alert" size={30} color={color} strokeWidth={2.2} /> : null}
        {tag}
      </div>
    </div>
  );
};

/** Three readings of three shapes: a muon, a jet, and one with no name. */
export const ReadsPatterns: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 40 }}>
      <ReadCard particles={MUON_ONLY} at={r(195.2)} tag="muon" seed={21} />
      <ReadCard particles={JET_ONLY} at={r(197.25)} tag="jet" seed={22} />
      <ReadCard particles={ODD_ONE} at={r(199.0)} tag="no match" odd seed={23} />
    </AbsoluteFill>
  );
};

const KeyRow: React.FC<{ label: string; known: boolean; at: number; seed: number }> = ({ label, known, at, seed }) => {
  const frame = useCurrentFrame();
  const e = useEnter(at, 14);
  const color = known ? C.neon : C.gray;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: e, translate: `0px ${(1 - e) * 16}px` }}>
      <div style={{ width: 250, fontFamily: F.bold, fontSize: 42, color: known ? C.white : C.gray }}>{label}</div>
      <div style={{ display: "flex", gap: 14 }}>
        {Array.from({ length: 10 }, (_, i) => {
          const tick = interpolate(frame, [at + 20 + i * 3, at + 28 + i * 3], [0, 1], clamp);
          return (
            <div
              key={i}
              style={{
                position: "relative",
                width: 118,
                height: 118,
                borderRadius: 14,
                background: `${C.bgDeep}cc`,
                border: `1px solid ${known && tick > 0.5 ? `${C.neon}aa` : `${C.teal}33`}`,
                overflow: "hidden",
              }}
            >
              <CollisionEvent seed={seed + i * 13} count={5} size={118} truth={known ? 1 : 0} drawAt={-60} detector={0.6} />
              <div
                style={{
                  position: "absolute",
                  right: 6,
                  bottom: 6,
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  background: known ? C.neon : `${C.bgDeep}ee`,
                  border: known ? "none" : `1px solid ${C.gray}88`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.bold,
                  fontSize: 20,
                  color,
                  opacity: tick,
                }}
              >
                {known ? <Icon name="check" size={18} color={C.bg} strokeWidth={3.2} /> : "?"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * What the announcement leaves out, stamped as such — then the one thing it
 * does not need to spell out: rows of real events with blank keys against
 * rows of simulated ones with a key on every tile.
 */
export const DataIsTheTrick: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(205.5)}>
        <ClaimCard
          source="CERN × Mistral announcement"
          headline="Training recipe"
          lines={["architecture —", "objective —"]}
          status="rumor"
          statusLabel="not published"
          statusAt={r(203.9)}
          delay={r(202.8)}
          width={1100}
        />
      </Phase>
      <Phase from={r(205.4)} to={r(213.27) + 12} style={{ flexDirection: "column", gap: 50 }}>
        <div style={{ width: 1680 }}>
          <Kicker delay={r(205.6)}>Answer key</Kicker>
        </div>
        <KeyRow label="Real" known={false} at={r(207.5)} seed={500} />
        <KeyRow label="Simulated" known at={r(209.4)} seed={700} />
      </Phase>
    </AbsoluteFill>
  );
};

/** Rule 14: the one like-and-subscribe beat, clicks on the spoken words. */
export const LikeSubscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(213.4)} likeAt={r(216.55)} pressAt={r(217.0)} />
    </AbsoluteFill>
  );
};
