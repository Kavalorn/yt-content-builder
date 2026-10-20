import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon, type IconName } from "../../shared/Icons";
import { KvCacheRow } from "../../shared/KvCacheRow";
import { ResendLadder } from "../../shared/ResendLadder";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { C, EASE, F, glow, mixHex, useEnter } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { PieceHeader } from "../components/PieceHeader";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const column: React.CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center" };

/** Each prompt token leaves a K and a V; each new token looks back over all of them. */
export const KeysAndValues: SceneComponent = ({ start }) => {
  const r = rel(start);
  const legend = useEnter(r(151.2), 14);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...column, gap: 60 }}>
        <PieceHeader n={1} label="KV cache system" icon="database" at={r(146.12)} />
        <KvCacheRow
          tokens={["Why", "is", "the", "sky", "blue", "?", "Light", "scatters", "in", "the", "air"]}
          prompt={6}
          readAt={r(148.4)}
          readEvery={9}
          emitAt={r(153.6)}
          emitEvery={30}
          memoryLabel="KV cache · kept, not re-read"
          memoryAt={r(157.2)}
          width={1640}
          delay={r(147.6)}
        />
        <div style={{ display: "flex", gap: 40, opacity: legend, fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>
          <span>
            <span style={{ color: C.white }}>K</span> keys
          </span>
          <span>
            <span style={{ color: C.white }}>V</span> values
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** One of the three jobs the missing layer does, sitting on its dashed boundary. */
const Job: React.FC<{ icon: IconName; title: string; sub: string; at: number; style: React.CSSProperties }> = ({
  icon,
  title,
  sub,
  at,
  style,
}) => {
  const e = useEnter(at, 14);
  return (
    <div
      style={{
        position: "absolute",
        width: 360,
        padding: "18px 24px",
        borderRadius: 16,
        background: C.bg,
        border: `2px solid ${C.danger}aa`,
        boxShadow: glow(C.danger, 0.35),
        display: "flex",
        alignItems: "center",
        gap: 18,
        opacity: e,
        translate: `-50% calc(-50% + ${(1 - e) * 14}px)`,
        ...style,
      }}
    >
      <Icon name={icon} size={44} color={C.danger} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1 }}>{title}</div>
        <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>{sub}</div>
      </div>
    </div>
  );
};

/**
 * Inside one run the cache lives on the GPU, and that part ships. Around it,
 * a dashed boundary: the cache system, which decides what to keep, where it
 * goes when the GPU fills, and how it is found again. No storage tiers are
 * drawn — the README does not say what DeepSeek's looks like.
 */
export const CacheLayer: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const gpu = useEnter(r(162.0), 16);
  const ring = useEnter(r(166.2), 18);
  const cols = 10;
  const rows = 4;
  const W = 1400;
  const H = 700;

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative", width: W, height: H }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 40,
            border: `3px dashed ${C.danger}aa`,
            background: "repeating-linear-gradient(135deg, transparent 0 18px, rgba(255,107,107,0.04) 18px 20px)",
            opacity: ring,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 44,
            bottom: 34,
            display: "flex",
            alignItems: "center",
            gap: 16,
            opacity: ring,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>KV cache system</span>
          <span
            style={{
              padding: "4px 14px",
              borderRadius: 8,
              border: `1px solid ${C.danger}`,
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.danger,
            }}
          >
            not included
          </span>
        </div>

        <div
          style={{
            position: "absolute",
            left: W / 2 - 300,
            top: H / 2 - 170,
            width: 600,
            height: 340,
            borderRadius: 24,
            background: `linear-gradient(180deg, ${C.neon}1e, rgba(26,30,35,0.95))`,
            border: `2px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.8),
            padding: "26px 34px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
            opacity: gpu,
            translate: `0px ${(1 - gpu) * 18}px`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Icon name="gpu" size={40} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: C.gray }}>
              GPU memory · one run
            </span>
            <Icon name="check" size={34} color={C.neon} strokeWidth={2.4} style={{ marginLeft: "auto" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 8 }}>
            {Array.from({ length: cols * rows }).map((_, i) => {
              const a = r(162.6) + i * 1.2;
              const on = interpolate(frame, [a, a + 6], [0, 1], clamp);
              return (
                <div
                  key={i}
                  style={{
                    height: 40,
                    borderRadius: 6,
                    background: mixHex(C.panel, i % 2 === 0 ? C.teal : "#0C6E69", on),
                    border: `1px solid ${C.neon}33`,
                    fontFamily: F.mono,
                    fontSize: 16,
                    color: C.white,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: 0.4 + on * 0.6,
                  }}
                >
                  {on > 0.5 ? (i % 2 === 0 ? "K" : "V") : ""}
                </div>
              );
            })}
          </div>
        </div>

        <Job icon="database" title="Keep" sub="after the request ends" at={r(170.6)} style={{ left: 0, top: H / 2 }} />
        <Job icon="layers" title="Place" sub="when GPU memory runs out" at={r(172.6)} style={{ left: W / 2, top: 0 }} />
        <Job icon="target" title="Find" sub="when the prefix comes back" at={r(175.2)} style={{ left: W, top: H / 2 }} />
      </div>
    </AbsoluteFill>
  );
};

/** The same context, resent on every turn of an agent session, billed every time. */
export const Resent: SceneComponent = ({ start }) => {
  const r = rel(start);
  const money = useEnter(r(184.0), 14);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...column, gap: 46 }}>
        <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
          <Chip delay={r(178.2)} size={30}>
            system prompt
          </Chip>
          <Chip delay={r(179.5)} size={30}>
            chat history
          </Chip>
          <div style={{ position: "relative" }}>
            <Chip delay={r(180.8)} size={30} solid>
              codebase
            </Chip>
            <div
              style={{
                position: "absolute",
                right: -26,
                top: -26,
                width: 50,
                height: 50,
                borderRadius: 25,
                background: C.bg,
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.8),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: money,
                scale: `${0.6 + money * 0.4}`,
              }}
            >
              <Icon name="dollar" size={30} color={C.neon} strokeWidth={2} />
            </div>
          </div>
        </div>
        <ResendLadder
          blocks={[
            { label: "system prompt", size: 2, accent: C.teal },
            { label: "codebase", size: 7, accent: C.neon },
          ]}
          history={{ label: "chat history", per: 1, accent: C.gray }}
          fresh={{ label: "new turn", size: 1, accent: C.white }}
          steps={8}
          stepAt={r(181.6)}
          stepEvery={20}
          stepLabel="turn"
          meterLabel="billed"
          width={1600}
          height={600}
          delay={r(178.4)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** One row of six turns: the repeated part either skipped (cached) or paid again. */
const TurnRow: React.FC<{
  label: string;
  icon: IconName;
  cached: boolean;
  at: number;
  every: number;
  bracketAt?: number;
}> = ({ label, icon, cached, at, every, bracketAt }) => {
  const frame = useCurrentFrame();
  const turns = 6;
  const rep = (i: number) => 120 + i * 14;
  const fresh = 30;
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const shown = (i: number) => interpolate(frame, [at + 8 + i * every, at + 16 + i * every], [0, 1], { ...clamp, easing: EASE });
  const fullMax = Array.from({ length: turns }).reduce<number>((s, _, i) => s + rep(i) + fresh, 0);
  const billed = Array.from({ length: turns }).reduce<number>(
    (s, _, i) => s + shown(i) * ((cached && i > 0 ? rep(i) * 0.05 : rep(i)) + fresh),
    0,
  );
  const brk = bracketAt === undefined ? 0 : interpolate(frame, [bracketAt, bracketAt + 14], [0, 1], { ...clamp, easing: EASE });
  const color = cached ? C.neon : C.danger;
  const plotH = 260;

  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 40, opacity: e }}>
      <div style={{ width: 340, height: plotH, display: "flex", alignItems: "center", gap: 18 }}>
        <Icon name={icon} size={46} color={color} strokeWidth={2.2} />
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1.1 }}>{label}</span>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 26, height: plotH }}>
        {Array.from({ length: turns }).map((_, i) => {
          const s = shown(i);
          const skip = cached && i > 0;
          return (
            <div key={i} style={{ position: "relative", width: 104, display: "flex", flexDirection: "column", gap: 4, opacity: s, translate: `0px ${(1 - s) * 16}px` }}>
              <div style={{ height: fresh, borderRadius: 6, background: C.neon, boxShadow: glow(C.neon, 0.4) }} />
              <div
                style={{
                  height: rep(i),
                  borderRadius: 6,
                  border: skip ? `2px dashed ${C.teal}` : `2px solid ${color}aa`,
                  background: skip
                    ? "repeating-linear-gradient(135deg, transparent 0 10px, rgba(15,138,131,0.18) 10px 12px)"
                    : `${color}3a`,
                }}
              />
              {i === turns - 1 && bracketAt !== undefined ? (
                <div
                  style={{
                    position: "absolute",
                    left: 118,
                    bottom: 0,
                    height: rep(i),
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    opacity: brk,
                  }}
                >
                  <div
                    style={{
                      width: 14,
                      height: "100%",
                      borderTop: `2px solid ${C.white}`,
                      borderRight: `2px solid ${C.white}`,
                      borderBottom: `2px solid ${C.white}`,
                      borderRadius: "0 8px 8px 0",
                    }}
                  />
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.white, letterSpacing: 2, whiteSpace: "nowrap" }}>
                    repeated
                  </span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div style={{ marginLeft: 150, width: 300, display: "flex", flexDirection: "column", gap: 12, height: plotH, justifyContent: "flex-end" }}>
        <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>billed</span>
        <div style={{ height: 34, borderRadius: 8, background: "rgba(42,50,58,0.7)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${(billed / fullMax) * 100}%`, background: color, boxShadow: glow(color, 0.6) }} />
        </div>
      </div>
    </div>
  );
};

/** A service that recognises the prefix against one that pays for it again. */
export const PayAgain: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 70 }}>
        <TurnRow label="Recognises the prefix" icon="check" cached at={r(190.1)} every={8} />
        <TurnRow label="Doesn't" icon="cross" cached={false} at={r(194.2)} every={8} bracketAt={r(196.8)} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * DeepSeek's own cache system as a blank blueprint: required, not included,
 * not described. Then the blank gets a new owner.
 */
export const YoursToBuild: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const e = useEnter(r(200.6), 16);
  const unknown = interpolate(frame, [r(201.6), r(202.2), r(206.4), r(206.9)], [0, 1, 1, 0], clamp);
  const yours = useEnter(r(206.9), 16);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...column, gap: 50 }}>
        <div
          style={{
            position: "relative",
            width: 1160,
            height: 500,
            borderRadius: 26,
            border: `3px dashed ${mixHex(C.gray, C.neon, yours)}`,
            boxShadow: yours > 0 ? glow(C.neon, yours * 0.8) : undefined,
            backgroundImage: `linear-gradient(${C.teal}22 1px, transparent 1px), linear-gradient(90deg, ${C.teal}22 1px, transparent 1px)`,
            backgroundSize: "40px 40px",
            opacity: e,
            translate: `0px ${(1 - e) * 18}px`,
          }}
        >
          <div style={{ position: "absolute", left: 36, top: 30, display: "flex", alignItems: "center", gap: 16 }}>
            <Mark name="deepseek" size={46} delay={r(200.6)} />
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>DeepSeek's KV cache system</span>
          </div>
          <div style={{ position: "absolute", inset: 0, ...column, justifyContent: "center", gap: 14, opacity: unknown }}>
            <div style={{ fontFamily: F.display, fontSize: 200, color: `${C.gray}aa`, lineHeight: 1 }}>?</div>
            <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
              design not described
            </div>
          </div>
          <div style={{ position: "absolute", inset: 0, ...column, justifyContent: "center", gap: 20, opacity: yours }}>
            <Icon name="user" size={120} color={C.neon} strokeWidth={1.4} />
            <div style={{ fontFamily: F.bold, fontSize: 64, color: C.white, textShadow: `0 0 24px ${C.neon}66` }}>yours to build</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 24 }}>
          <Status at={r(204.2)} icon="check" label="required" color={C.neon} />
          <Status at={r(205.3)} icon="cross" label="not included" color={C.danger} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Status: React.FC<{ at: number; icon: IconName; label: string; color: string }> = ({ at, icon, label, color }) => {
  const e = useEnter(at, 12);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "12px 28px",
        borderRadius: 999,
        border: `2px solid ${color}`,
        boxShadow: glow(color, 0.5),
        fontFamily: F.mono,
        fontSize: 26,
        letterSpacing: 3,
        textTransform: "uppercase",
        color,
        opacity: e,
        translate: `0px ${(1 - e) * 12}px`,
      }}
    >
      <Icon name={icon} size={30} color={color} strokeWidth={2.4} />
      {label}
    </div>
  );
};

/** The film's one like-and-subscribe beat: Like on "like", Subscribe on "subscribe". */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <SubscribeCard delay={r(210.5)} likeAt={r(213.0)} pressAt={r(213.5)} />
    </AbsoluteFill>
  );
};
