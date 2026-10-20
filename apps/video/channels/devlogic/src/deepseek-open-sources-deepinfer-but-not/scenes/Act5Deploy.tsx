import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Chip } from "../../shared/Chip";
import { Icon, type IconName } from "../../shared/Icons";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { ToggleRow } from "../../shared/ToggleRow";
import { Highlight, Kicker } from "../../shared/Type";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";
import { Mark, type MarkName } from "../components/Mark";
import { PIECES } from "../components/pieces";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const column: React.CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center" };

/** Two roads out of the same engine; the offline one is taken first. */
export const TwoRoads: SceneComponent = ({ start }) => {
  const r = rel(start);
  const ready = useEnter(r(299.0), 14);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...column, gap: 40 }}>
        <BranchFork
          trunk={{ label: "Deploy DeepInfer", sub: "same engine" }}
          branches={[
            { label: "Offline", sub: "no live traffic" },
            { label: "Live service", sub: "users hitting it now" },
          ]}
          active={0}
          activeAt={r(292.4)}
          width={1500}
          height={440}
          delay={r(289.3)}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Chip delay={r(293.4)} size={28}>
            batch jobs
          </Chip>
          <Chip delay={r(294.4)} size={28}>
            evaluations
          </Chip>
          <Chip delay={r(295.3)} size={28}>
            data generation
          </Chip>
          <Chip delay={r(296.6)} size={28}>
            reproducibility research
          </Chip>
          <div
            style={{
              marginLeft: 20,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 24px",
              borderRadius: 999,
              background: C.neon,
              color: C.bgDeep,
              fontFamily: F.bold,
              fontSize: 26,
              letterSpacing: 2,
              textTransform: "uppercase",
              boxShadow: glow(C.neon, 1),
              opacity: ready,
              translate: `0px ${(1 - ready) * 12}px`,
            }}
          >
            <Icon name="check" size={28} color={C.bgDeep} strokeWidth={2.8} />
            close to ready
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** One requirement row: a mark or an icon, the thing, a qualifier. */
const Need: React.FC<{
  at: number;
  mark?: MarkName;
  icon?: IconName;
  label: string;
  sub?: string;
  tag?: string;
}> = ({ at, mark, icon, label, sub, tag }) => {
  const e = useEnter(at, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 22,
        height: 84,
        padding: "0 26px",
        borderRadius: 16,
        background: "rgba(42,50,58,0.6)",
        border: `1px solid ${tag ? C.danger : C.panel}`,
        opacity: e,
        translate: `${(1 - e) * -20}px 0px`,
      }}
    >
      <div style={{ width: 56, display: "flex", justifyContent: "center" }}>
        {mark ? <Mark name={mark} size={48} delay={at} /> : icon ? <Icon name={icon} size={44} color={C.neon} /> : null}
      </div>
      <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{label}</span>
      {sub ? <span style={{ fontFamily: F.mono, fontSize: 19, color: C.gray }}>{sub}</span> : null}
      {tag ? (
        <span
          style={{
            marginLeft: "auto",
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
          {tag}
        </span>
      ) : null}
    </div>
  );
};

const Heading: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const e = useEnter(at, 12);
  return (
    <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: C.gray, opacity: e, marginBottom: 6 }}>
      {children}
    </div>
  );
};

/** What the offline road needs, and what it gives back. */
export const OfflineKit: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", gap: 80, alignItems: "flex-start" }}>
        <div style={{ width: 860, display: "flex", flexDirection: "column", gap: 14 }}>
          <Heading at={r(301.0)}>You need</Heading>
          <Need at={r(301.4)} mark="linux" label="Linux" />
          <Need at={r(302.4)} mark="python" label="Python 3.12" />
          <Need at={r(303.6)} mark="nvidia" label="CUDA 13" sub="NVIDIA" />
          <Need at={r(304.4)} icon="cpu" label="CANN 9.2" sub="Ascend" />
          <Need at={r(305.0)} icon="code" label="GCC 13+" />
          <Need at={r(306.6)} icon="gpu" label="SM100 or Ascend 950" tag="rare" />
        </div>
        <div style={{ width: 760, display: "flex", flexDirection: "column", gap: 14 }}>
          <Heading at={r(311.3)}>You get</Heading>
          <Need at={r(311.5)} mark="deepseek" label="1 model" sub="DeepSeek V4.1 Flash" />
          <ToggleRow
            label="Batch-invariant inference"
            icon="repeat"
            on={false}
            flipAt={r(313.6)}
            onColor={C.neon}
            width={760}
            delay={r(312.6)}
          />
          <ToggleRow
            label="Deterministic sampling"
            icon="sliders"
            on={false}
            flipAt={r(314.4)}
            onColor={C.neon}
            width={760}
            delay={r(313.0)}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** One of the three systems a live service needs, as a block still to be built. */
const BuildBlock: React.FC<{ slotAt: number; at: number; icon: IconName; label: string; sub?: string }> = ({
  slotAt,
  at,
  icon,
  label,
  sub,
}) => {
  const slot = useEnter(slotAt, 14);
  const e = useEnter(at, 16);
  return (
    <div
      style={{
        position: "relative",
        width: 470,
        height: 330,
        borderRadius: 24,
        border: `3px dashed ${e > 0.5 ? C.danger : `${C.gray}88`}`,
        background: "repeating-linear-gradient(135deg, transparent 0 18px, rgba(255,107,107,0.06) 18px 20px)",
        boxShadow: e > 0 ? glow(C.danger, e * 0.5) : undefined,
        opacity: slot,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        padding: 30,
        textAlign: "center",
      }}
    >
      <div style={{ ...column, gap: 18, opacity: e, translate: `0px ${(1 - e) * 16}px` }}>
        <Icon name={icon} size={76} color={C.danger} strokeWidth={1.6} />
        <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white, lineHeight: 1.1 }}>{label}</div>
        {sub ? <div style={{ fontFamily: F.mono, fontSize: 21, color: C.gray }}>{sub}</div> : null}
      </div>
      <div
        style={{
          position: "absolute",
          top: -18,
          padding: "4px 16px",
          borderRadius: 8,
          background: C.bg,
          border: `1px solid ${C.danger}`,
          fontFamily: F.mono,
          fontSize: 17,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: C.danger,
          opacity: e,
        }}
      >
        you build it
      </div>
    </div>
  );
};

/** An option card in the "build or keep something else" choice. */
const Option: React.FC<{ at: number; icon: IconName; label: string }> = ({ at, icon, label }) => {
  const e = useEnter(at, 16);
  return (
    <div
      style={{
        width: 620,
        height: 240,
        borderRadius: 24,
        border: `2px solid ${C.neon}99`,
        background: `linear-gradient(180deg, ${C.neon}18, rgba(42,50,58,0.85))`,
        boxShadow: glow(C.neon, 0.6),
        display: "flex",
        alignItems: "center",
        gap: 30,
        padding: "0 44px",
        opacity: e,
        translate: `0px ${(1 - e) * 20}px`,
      }}
    >
      <Icon name={icon} size={80} color={C.neon} strokeWidth={1.5} />
      <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white, lineHeight: 1.1 }}>{label}</span>
    </div>
  );
};

/** The live road: three distributed systems, none of them a weekend; then the two ways out. */
export const ThreeSystems: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const weekend = useEnter(r(327.9), 14);
  const strike = interpolate(frame, [r(328.5), r(329.0)], [0, 1], { ...clamp, easing: EASE });
  const subs = ["", "+ KV transfer between pools", "across replicas"];
  const times = [321.0, 321.86, 325.5];
  const labels = ["Cache layer", "Prefill / decode split", "Router"];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(329.5)}>
        <div style={{ ...column, gap: 54 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark name="deepseek" size={50} delay={r(316.4)} />
            <Kicker delay={r(316.6)}>A live service, DeepSeek-style</Kicker>
          </div>
          <div style={{ display: "flex", gap: 44 }}>
            {PIECES.map((p, i) => (
              <BuildBlock
                key={p.label}
                slotAt={r(318.6) + i * 5}
                at={r(times[i])}
                icon={p.icon}
                label={labels[i]}
                sub={subs[i] || undefined}
              />
            ))}
          </div>
          <div style={{ position: "relative", display: "flex", gap: 12, opacity: weekend }}>
            {["Sat", "Sun"].map((d) => (
              <div
                key={d}
                style={{
                  width: 120,
                  height: 84,
                  borderRadius: 12,
                  border: `2px solid ${C.gray}88`,
                  background: "rgba(42,50,58,0.7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: 28,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: C.gray,
                }}
              >
                {d}
              </div>
            ))}
            <div
              style={{
                position: "absolute",
                left: -16,
                right: -16,
                top: "50%",
                height: 5,
                borderRadius: 3,
                background: C.danger,
                rotate: "-12deg",
                transformOrigin: "left center",
                scale: `${strike} 1`,
              }}
            />
          </div>
        </div>
      </Phase>

      <Phase from={r(329.3)} to={r(336.08)}>
        <div style={{ ...column, gap: 60 }}>
          <div style={{ display: "flex", gap: 18 }}>
            {PIECES.map((p, i) => (
              <div
                key={p.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 20px",
                  borderRadius: 12,
                  border: `2px dashed ${C.danger}`,
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.white,
                  opacity: interpolate(frame, [r(329.6) + i * 4, r(329.6) + i * 4 + 12], [0, 1], clamp),
                }}
              >
                <Icon name={p.icon} size={28} color={C.danger} />
                {labels[i]}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <Option at={r(332.4)} icon="code" label="Write it yourself" />
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 30,
                letterSpacing: 4,
                color: C.gray,
                textTransform: "uppercase",
                opacity: interpolate(frame, [r(333.6), r(334.0)], [0, 1], clamp),
              }}
            >
              or
            </span>
            <Option at={r(334.2)} icon="server" label="Keep running something else" />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The README's own line, back on screen: nothing here is hidden. */
export const InTheReadme: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...column, gap: 46 }}>
        <Mark name="deepseek" size={80} delay={r(336.1)} />
        <QuoteBlock source="DeepInfer README" delay={r(336.4)} size={64} maxWidth={1500}>
          Required for a complete inference service <Highlight delay={r(337.6)}>(not included in this release)</Highlight>
        </QuoteBlock>
      </div>
    </AbsoluteFill>
  );
};

/** A box in the lineage loop. */
const Node: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  at: number;
  strong?: boolean;
  children: React.ReactNode;
}> = ({ x, y, w, h, at, strong = false, children }) => {
  const e = useEnter(at, 14);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 18,
        border: `2px solid ${strong ? C.neon : `${C.teal}cc`}`,
        background: strong ? `linear-gradient(180deg, ${C.neon}26, rgba(26,30,35,0.95))` : "rgba(42,50,58,0.8)",
        boxShadow: strong ? glow(C.neon, 0.9) : undefined,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
      }}
    >
      {children}
    </div>
  );
};

const nodeText = (size: number): React.CSSProperties => ({ fontFamily: F.bold, fontSize: size, color: C.white, lineHeight: 1 });
const nodeSub: React.CSSProperties = { fontFamily: F.mono, fontSize: 17, letterSpacing: 2, color: C.gray, textTransform: "uppercase" };

/**
 * Open source fed it, and it feeds open source back: vLLM (the base) and two
 * inspirations wired into DeepInfer, then an Apache 2.0 arc from DeepInfer
 * back over the top into the same open-source group.
 */
export const Lineage: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const W = 1600;
  const H = 700;
  const src = [
    { y: 150, at: r(343.6) },
    { y: 330, at: r(345.9) },
    { y: 510, at: r(347.1) },
  ];
  const srcX = 80;
  const srcW = 440;
  const srcH = 120;
  const di = { x: 1000, y: 300, w: 480, h: 180 };
  const group = useEnter(r(349.4), 16);
  const arcAt = r(350.6);
  const arc = interpolate(frame, [arcAt, arcAt + 30], [0, 1], { ...clamp, easing: EASE });
  const arcPath = `M ${di.x + di.w / 2} ${di.y} C ${di.x + di.w / 2} ${-40}, ${srcX + srcW / 2} ${-40}, ${srcX + srcW / 2} ${src[0].y - 34}`;
  const arcLen = 1500;

  const wire = (i: number) => {
    const y1 = src[i].y + srcH / 2;
    const y2 = di.y + di.h / 2;
    const x1 = srcX + srcW;
    const x2 = di.x;
    return `M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`;
  };

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "relative", width: W, height: H }}>
        <div
          style={{
            position: "absolute",
            left: srcX - 30,
            top: src[0].y - 34,
            width: srcW + 60,
            height: src[2].y + srcH - src[0].y + 64,
            borderRadius: 26,
            border: `2px dashed ${C.neon}88`,
            opacity: group,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: srcX,
            top: src[2].y + srcH + 44,
            ...nodeSub,
            fontSize: 22,
            color: C.neon,
            opacity: group,
          }}
        >
          open source
        </div>

        <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {src.map((s, i) => {
            const p = interpolate(frame, [s.at + 6, s.at + 24], [0, 1], { ...clamp, easing: EASE });
            return (
              <path
                key={i}
                d={wire(i)}
                fill="none"
                stroke={i === 0 ? C.neon : C.teal}
                strokeWidth={i === 0 ? 7 : 3}
                strokeDasharray={i === 0 ? undefined : "10 10"}
                opacity={p * 0.85}
                style={{ filter: i === 0 ? `drop-shadow(0 0 8px ${C.neon}88)` : undefined }}
              />
            );
          })}
          <path
            d={arcPath}
            fill="none"
            stroke={C.neon}
            strokeWidth={5}
            strokeDasharray={arcLen}
            strokeDashoffset={arcLen * (1 - arc)}
            opacity={arc > 0 ? 0.9 : 0}
            style={{ filter: `drop-shadow(0 0 8px ${C.neon}88)` }}
          />
          <polygon
            points={`${srcX + srcW / 2 - 14},${src[0].y - 54} ${srcX + srcW / 2 + 14},${src[0].y - 54} ${srcX + srcW / 2},${src[0].y - 34}`}
            fill={C.neon}
            opacity={interpolate(arc, [0.85, 1], [0, 1], clamp)}
          />
        </svg>

        <Node x={srcX} y={src[0].y} w={srcW} h={srcH} at={src[0].at} strong>
          <Mark name="vllm" size={60} delay={src[0].at} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={nodeText(44)}>vLLM</span>
            <span style={nodeSub}>original base</span>
          </div>
        </Node>
        <Node x={srcX} y={src[1].y} w={srcW} h={srcH} at={src[1].at}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
            <span style={nodeText(40)}>SGLang</span>
            <span style={nodeSub}>inspiration</span>
          </div>
        </Node>
        <Node x={srcX} y={src[2].y} w={srcW} h={srcH} at={src[2].at}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
            <span style={nodeText(40)}>TensorRT-LLM</span>
            <span style={nodeSub}>inspiration</span>
          </div>
        </Node>

        <Node x={di.x} y={di.y} w={di.w} h={di.h} at={r(342.3)} strong>
          <Mark name="deepseek" size={70} delay={r(342.3)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span style={nodeText(52)}>DeepInfer</span>
            <span style={nodeSub}>built on them</span>
          </div>
        </Node>

        <div
          style={{
            position: "absolute",
            left: (di.x + di.w / 2 + srcX + srcW / 2) / 2,
            top: 20,
            translate: "-50% 0px",
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "8px 22px",
            borderRadius: 999,
            background: C.bg,
            border: `2px solid ${C.neon}`,
            opacity: interpolate(arc, [0.4, 0.8], [0, 1], clamp),
          }}
        >
          <Mark name="apache" size={40} delay={arcAt + 10} />
          <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 2, color: C.white }}>Apache 2.0</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A garage drawn in code: roof, walls, a car inside, and a door that rolls down. */
const Garage: React.FC<{ at: number; closeAt: number }> = ({ at, closeAt }) => {
  const frame = useCurrentFrame();
  const e = useEnter(at, 16);
  const door = interpolate(frame, [closeAt, closeAt + 34], [0, 1], { ...clamp, easing: EASE });
  const W = 760;
  const H = 560;
  const openingX = 90;
  const openingY = 220;
  const openingW = W - 180;
  const openingH = H - openingY - 20;
  return (
    <div style={{ position: "relative", width: W, height: H, opacity: e }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <polygon points={`20,190 ${W / 2},40 ${W - 20},190`} fill={C.bg} stroke={C.teal} strokeWidth={4} />
        <rect x={40} y={190} width={W - 80} height={H - 190} fill="rgba(42,50,58,0.8)" stroke={C.teal} strokeWidth={4} />
        <rect x={openingX} y={openingY} width={openingW} height={openingH} fill={C.bgDeep} />
        {/* The car, full width of the bay: body, cabin, wheels. */}
        <g stroke={C.neon} strokeWidth={4} fill="none" opacity={0.85} style={{ filter: `drop-shadow(0 0 10px ${C.neon}66)` }}>
          <path
            d={`M ${openingX + 50} ${H - 90} L ${openingX + 50} ${H - 150} Q ${openingX + 60} ${H - 170} ${openingX + 110} ${H - 172} L ${openingX + 170} ${H - 230} Q ${openingX + 190} ${H - 245} ${openingX + 230} ${H - 245} L ${openingX + 360} ${H - 245} Q ${openingX + 395} ${H - 245} ${openingX + 420} ${H - 220} L ${openingX + 470} ${H - 172} Q ${openingX + 525} ${H - 168} ${openingX + 530} ${H - 140} L ${openingX + 530} ${H - 90} Z`}
          />
          <circle cx={openingX + 145} cy={H - 88} r={36} fill={C.bgDeep} />
          <circle cx={openingX + 435} cy={H - 88} r={36} fill={C.bgDeep} />
          <line x1={openingX + 290} y1={H - 240} x2={openingX + 290} y2={H - 172} />
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          left: openingX,
          top: openingY,
          width: openingW,
          height: openingH,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            translate: `0px ${(door - 1) * 100}%`,
            background: `repeating-linear-gradient(180deg, ${C.panel} 0 34px, #232A31 34px 40px)`,
            borderBottom: `4px solid ${C.teal}`,
          }}
        />
      </div>
    </div>
  );
};

/**
 * Close. The README's "not included in this release" with no next release
 * drawn after it; then the engine out in the open and the car behind a door
 * that rolls shut on the last line.
 */
export const TheGarage: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const now = useEnter(r(353.1), 16);
  const next = useEnter(r(356.5), 16);
  const engine = useEnter(r(358.4), 16);
  const given = useEnter(r(359.4), 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(358.3)}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div
            style={{
              width: 640,
              padding: "36px 40px",
              borderRadius: 24,
              border: `2px solid ${C.neon}88`,
              background: "rgba(42,50,58,0.6)",
              display: "flex",
              flexDirection: "column",
              gap: 18,
              opacity: now,
              translate: `0px ${(1 - now) * 16}px`,
            }}
          >
            <div style={{ ...nodeSub, fontSize: 22 }}>this release</div>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="check" size={36} color={C.neon} strokeWidth={2.6} />
              <span style={nodeText(40)}>DeepInfer engine</span>
            </div>
            {PIECES.map((p, i) => (
              <div
                key={p.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  opacity: interpolate(frame, [r(353.6) + i * 5, r(353.6) + i * 5 + 12], [0, 1], clamp),
                }}
              >
                <Icon name="cross" size={32} color={C.danger} strokeWidth={2.6} />
                <span style={{ fontFamily: F.regular, fontSize: 32, color: C.gray }}>{p.label}</span>
              </div>
            ))}
          </div>
          <svg width={260} height={40} style={{ opacity: next }}>
            <line x1={0} y1={20} x2={230} y2={20} stroke={C.gray} strokeWidth={4} strokeDasharray="12 12" />
            <polygon points="230,6 258,20 230,34" fill={C.gray} />
          </svg>
          <div
            style={{
              width: 420,
              height: 360,
              borderRadius: 24,
              border: `3px dashed ${C.gray}88`,
              ...column,
              justifyContent: "center",
              gap: 12,
              opacity: next,
              translate: `0px ${(1 - next) * 16}px`,
            }}
          >
            <div style={{ fontFamily: F.display, fontSize: 180, color: `${C.gray}aa`, lineHeight: 1 }}>?</div>
            <div style={{ ...nodeSub, fontSize: 22 }}>next release</div>
          </div>
        </div>
      </Phase>

      <Phase from={r(358.1)} to={r(362.22) + 30}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 120 }}>
          <div style={{ ...column, gap: 24, opacity: engine, translate: `0px ${(1 - engine) * 18}px` }}>
            <Mark name="deepseek" size={64} delay={r(358.4)} />
            <div
              style={{
                position: "relative",
                width: 480,
                height: 300,
                borderRadius: 24,
                border: `2px solid ${C.neon}`,
                background: `linear-gradient(180deg, ${C.neon}30, rgba(26,30,35,0.95))`,
                boxShadow: glow(C.neon, 1.3),
                ...column,
                justifyContent: "center",
                gap: 14,
              }}
            >
              <Icon name="cpu" size={80} color={C.neon} />
              <span style={nodeText(52)}>DeepInfer</span>
              <span style={nodeSub}>the engine</span>
              <div
                style={{
                  position: "absolute",
                  top: -24,
                  padding: "8px 22px",
                  borderRadius: 999,
                  background: C.neon,
                  color: C.bgDeep,
                  fontFamily: F.bold,
                  fontSize: 22,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  opacity: given,
                  boxShadow: glow(C.neon, 1),
                }}
              >
                open source
              </div>
            </div>
          </div>
          <Garage at={r(358.6)} closeAt={r(360.9)} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
