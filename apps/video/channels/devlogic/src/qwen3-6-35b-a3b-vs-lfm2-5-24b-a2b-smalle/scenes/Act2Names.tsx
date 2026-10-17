import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { MagnitudeScale } from "../../shared/MagnitudeScale";
import { ModelName } from "../../shared/ModelName";
import { MoeDepth, MoeLayer } from "../../shared/MoeRouting";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Chip } from "../../shared/Chip";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { LFM, LfmMark, QWEN, QwenMark } from "../components/models";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ── 68.64 · Read the name like a spec sheet ─────────────────────
export const DecodeName: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
        <Kicker delay={r(69.3)}>decode the name</Kicker>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 40 }}>
          <LfmMark size={104} delay={r(69.4)} />
          <ModelName
            size={118}
            accent={LFM}
            delay={r(69.4)}
            parts={[
              { text: "LFM2.5-" },
              { text: "24B", caption: "24B total", sub: "parameters", at: r(73.9) },
              { text: "-" },
              { text: "A2B", caption: "2B active", sub: "per token", at: r(75.0) },
            ]}
          />
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 30, marginTop: 10 }}>
          <QwenMark size={74} delay={r(78.4)} />
          <ModelName
            size={80}
            accent={QWEN}
            delay={r(78.4)}
            parts={[
              { text: "Qwen3.6-" },
              { text: "35B", caption: "35B total", at: r(79.0) },
              { text: "-" },
              { text: "A3B", caption: "3B active", at: r(79.5) },
            ]}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 80.42 · A crowd of experts, a router, forty layers ──────────
export const Experts: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(83.4)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
          <div style={{ display: "flex", gap: 30 }}>
            <LfmMark size={92} delay={r(80.5)} />
            <QwenMark size={92} delay={r(80.8)} />
          </div>
          <Reveal delay={r(81.0)} y={20}>
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 120,
                color: C.white,
                letterSpacing: -2,
                textShadow: textGlow(LFM, 0.5),
              }}
            >
              Mixture of Experts
            </span>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(83.3)} to={r(97.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
          <MoeLayer
            experts={64}
            cols={8}
            k={4}
            cell={66}
            gap={12}
            width={1500}
            routeAt={r(87.9)}
            rerouteEvery={24}
            tokens={["get", "_weather", "(", "city", "=", "\"Oslo\"", ")"]}
            accent={LFM}
            delay={r(83.5)}
          />
          <div style={{ display: "flex", gap: 26 }}>
            <Chip delay={r(92.2)} accent={LFM} size={34}>
              64 experts / block
            </Chip>
            <Chip delay={r(94.6)} accent={LFM} size={34} solid>
              router wakes 4
            </Chip>
          </div>
        </div>
      </Phase>

      <Phase from={r(97.5)} to={r(101.9)}>
        <MoeDepth
          layers={40}
          experts={64}
          k={4}
          width={1500}
          rowHeight={11}
          rowGap={4}
          scanAt={r(97.6)}
          scanOver={48}
          sleepAt={r(99.6)}
          label="40 layers · 4 of 64 awake in each"
          accent={LFM}
          delay={r(97.5)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

const SHELF = 10 * 34 + 9 * 7;

/** One crate per billion parameters, ten to a shelf. */
const Crates: React.FC<{ n: number; color: string; at: number }> = ({ n, color, at }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 7, width: SHELF }}>
      {Array.from({ length: n }, (_, i) => {
        const e = interpolate(frame, [at + i * 0.9, at + i * 0.9 + 8], [0, 1], { ...clamp, easing: EASE });
        return (
          <div
            key={i}
            style={{
              width: 34,
              height: 34,
              borderRadius: 5,
              border: `1.5px solid ${color}`,
              background: `${color}2a`,
              opacity: e,
              translate: `0 ${(1 - e) * -12}px`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ width: 18, height: 2, background: `${color}aa` }} />
          </div>
        );
      })}
    </div>
  );
};

const Workers: React.FC<{ n: number; color: string; at: number }> = ({ n, color, at }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 14, width: SHELF }}>
      {Array.from({ length: n }, (_, i) => {
        const e = interpolate(frame, [at + i * 5, at + i * 5 + 12], [0, 1], { ...clamp, easing: EASE });
        return (
          <div key={i} style={{ opacity: e, translate: `0 ${(1 - e) * 16}px` }}>
            <PersonGlyph size={104} color={color} fill={0.75} />
          </div>
        );
      })}
    </div>
  );
};

const Row: React.FC<{
  mark: React.ReactNode;
  visual: React.ReactNode;
  value: string;
  color: string;
  at: number;
  delta?: string;
  hotAt?: number;
}> = ({ mark, visual, value, color, at, delta, hotAt }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const hot = hotAt === undefined ? 0 : interpolate(frame, [hotAt, hotAt + 14], [0, 1], clamp);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 30,
        padding: "22px 26px",
        borderRadius: 18,
        border: `1.5px solid ${hot > 0 ? color : "transparent"}`,
        background: hot > 0 ? `${color}12` : "transparent",
        boxShadow: hot > 0 ? glow(color, hot * 0.6) : "none",
        opacity: e,
        translate: `0 ${(1 - e) * 16}px`,
        minHeight: 150,
      }}
    >
      {mark}
      {visual}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8, marginLeft: "auto" }}>
        <span style={{ fontFamily: F.bold, fontSize: 64, color, textShadow: textGlow(color, 0.5), lineHeight: 1 }}>
          {value}
        </span>
        {delta ? (
          <span style={{ fontFamily: F.mono, fontSize: 26, color, letterSpacing: 2 }}>{delta}</span>
        ) : null}
      </div>
    </div>
  );
};

const Column: React.FC<{
  icon: IconName;
  title: string;
  means: string;
  at: number;
  litAt: number;
  children: React.ReactNode;
}> = ({ icon, title, means, at, litAt, children }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const lit = interpolate(frame, [litAt, litAt + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 820,
        height: 720,
        padding: "40px 40px",
        borderRadius: 26,
        background: `${C.panel}c0`,
        border: `1.5px solid ${lit > 0.5 ? `${C.white}44` : `${C.gray}22`}`,
        display: "flex",
        flexDirection: "column",
        gap: 26,
        opacity: e * (0.45 + lit * 0.55),
        translate: `0 ${(1 - e) * 20}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Icon name={icon} size={50} color={C.white} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{title}</span>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3, opacity: lit }}>
            {means}
          </span>
        </div>
      </div>
      {children}
    </div>
  );
};

// ── 101.90 · Bigger warehouse, more workers on every order ─────
export const WarehouseWorkers: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 60 }}>
        <Column icon="database" title="Total parameters" means="→ MEMORY TO LOAD IT" at={r(102.0)} litAt={r(104.7)}>
          <Row
            mark={<LfmMark size={60} />}
            visual={<Crates n={24} color={LFM} at={r(105.4)} />}
            value="24B"
            color={LFM}
            at={r(105.0)}
          />
          <Row
            mark={<QwenMark size={60} />}
            visual={<Crates n={35} color={QWEN} at={r(117.2)} />}
            value="35B"
            delta="+46%"
            color={QWEN}
            at={r(117.0)}
            hotAt={r(121.2)}
          />
        </Column>
        <Column icon="cpu" title="Active parameters" means="→ COMPUTE PER TOKEN" at={r(102.4)} litAt={r(110.8)}>
          <Row
            mark={<LfmMark size={60} />}
            visual={<Workers n={2} color={LFM} at={r(111.4)} />}
            value="2B"
            color={LFM}
            at={r(111.0)}
          />
          <Row
            mark={<QwenMark size={60} />}
            visual={<Workers n={3} color={QWEN} at={r(118.0)} />}
            value="3B"
            delta="+50%"
            color={QWEN}
            at={r(117.8)}
            hotAt={r(122.4)}
          />
        </Column>
      </div>
    </AbsoluteFill>
  );
};

const OpCard: React.FC<{ icon: IconName; title: string; sub: string; color: string; at: number }> = ({
  icon,
  title,
  sub,
  color,
  at,
}) => (
  <Reveal delay={at} y={20}>
    <div
      style={{
        width: 470,
        height: 250,
        padding: "34px 36px",
        borderRadius: 22,
        background: `${C.panel}dd`,
        border: `1.5px solid ${color}`,
        boxShadow: glow(color, 0.5),
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <Icon name={icon} size={64} color={color} />
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white, lineHeight: 1.1 }}>{title}</span>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>{sub}</span>
      </div>
    </div>
  </Reveal>
);

const Glyph: React.FC<{ children: React.ReactNode; at: number }> = ({ children, at }) => (
  <Reveal delay={at} y={10}>
    <span style={{ fontFamily: F.bold, fontSize: 90, color: C.gray }}>{children}</span>
  </Reveal>
);

/** The previous model's window against this one, on one axis. */
const ContextBars: React.FC<{ at: number; growAt: number }> = ({ at, growAt }) => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [growAt, growAt + 30], [0.25, 1], { ...clamp, easing: EASE });
  const shown = Math.round((32768 + (131072 - 32768) * ((grow - 0.25) / 0.75)) / 1024);
  const badge = interpolate(frame, [growAt + 24, growAt + 38], [0, 1], { ...clamp, easing: EASE });
  const track = 1300;
  const row = (label: string, color: string, scale: number, value: string, delay: number, mark: React.ReactNode) => (
    <Reveal delay={delay} y={16}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <div style={{ width: 300, display: "flex", alignItems: "center", gap: 16 }}>
          {mark}
          <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white, whiteSpace: "nowrap" }}>{label}</span>
        </div>
        <div style={{ position: "relative", width: track, height: 84, borderRadius: 14, background: `${C.panel}88` }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 14,
              background: `linear-gradient(90deg, ${color}44, ${color})`,
              boxShadow: glow(color, 0.5),
              transformOrigin: "left center",
              scale: `${scale} 1`,
            }}
          />
          <span
            style={{
              position: "absolute",
              left: track * scale + 22,
              top: "50%",
              translate: "0 -50%",
              fontFamily: F.bold,
              fontSize: 48,
              color: scale > 0.9 ? C.bgDeep : C.white,
              ...(scale > 0.9 ? { left: undefined, right: 26 } : {}),
            }}
          >
            {value}
          </span>
        </div>
      </div>
    </Reveal>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
      <Kicker delay={at}>context window · tokens</Kicker>
      {row("LFM2", C.gray, 0.25, "32K", at + 4, <span style={{ width: 52 }} />)}
      {row("LFM2.5", LFM, grow, `${shown}K`, at + 10, <LfmMark size={52} />)}
      <div
        style={{
          opacity: badge,
          translate: `0 ${(1 - badge) * 14}px`,
          fontFamily: F.bold,
          fontSize: 96,
          color: LFM,
          textShadow: textGlow(LFM, 1),
        }}
      >
        4×
      </div>
    </div>
  );
};

// ── 124.70 · Not a plain transformer, the top of a family, a longer window ─
export const NotATransformer: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(125.6), r(126.3)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(131.9)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <Reveal delay={r(124.8)} y={14}>
            <div style={{ position: "relative", padding: "14px 40px" }}>
              <span style={{ fontFamily: F.mono, fontSize: 44, color: C.gray, letterSpacing: 4 }}>
                PLAIN TRANSFORMER
              </span>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: "50%",
                  height: 4,
                  background: C.danger,
                  transformOrigin: "left center",
                  scale: `${strike} 1`,
                }}
              />
            </div>
          </Reveal>
          <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
            <OpCard icon="sliders" title="Gated short convolution" sub="FAST · LOCAL" color={LFM} at={r(127.4)} />
            <Glyph at={r(128.6)}>+</Glyph>
            <OpCard icon="users" title="Grouped query attention" sub="GQA · GLOBAL" color={C.white} at={r(129.0)} />
            <Glyph at={r(130.2)}>=</Glyph>
            <Reveal delay={r(130.4)} y={14}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
                <LfmMark size={130} />
                <span style={{ fontFamily: F.mono, fontSize: 26, color: LFM, letterSpacing: 4 }}>HYBRID</span>
              </div>
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={r(131.8)} to={r(138.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={r(131.9)}>the LFM2.5 family</Kicker>
          <MagnitudeScale
            items={[
              { label: "LFM2.5-230M", value: 230e6, display: "230M", accent: C.gray, at: r(136.2) },
              { label: "LFM2.5-24B-A2B", value: 24e9, display: "24B", accent: LFM, at: r(132.2) },
            ]}
            from={8}
            to={11}
            unit="parameters"
            gap={{ from: 0, to: 1, label: "~100×", at: r(136.9) }}
            width={1500}
            height={440}
            delay={r(131.9)}
          />
          <Reveal delay={r(133.4)} y={12}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
              <span style={{ fontFamily: F.regular, fontStyle: "italic", fontSize: 38, color: C.white }}>
                “It is the largest and final model in the LFM2.5 family.”
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>— LIQUID AI</span>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(138.5)} to={r(145.16)}>
        <ContextBars at={r(138.6)} growAt={r(140.6)} />
      </Phase>
    </AbsoluteFill>
  );
};

const TOOLS: { icon: IconName; label: string }[] = [
  { icon: "terminal", label: "shell" },
  { icon: "globe", label: "browser" },
  { icon: "code", label: "repo" },
  { icon: "database", label: "SQL" },
  { icon: "link", label: "API" },
  { icon: "folder", label: "files" },
];

// ── 145.16 · On paper, not close. Then: real tools ──────────────
export const OnPaper: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const spec = (mark: React.ReactNode, total: string, active: string, color: string, at: number) => {
    const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: e, translate: `0 ${(1 - e) * 14}px` }}>
        {mark}
        <span style={{ fontFamily: F.bold, fontSize: 72, color, textShadow: textGlow(color, 0.5) }}>{total}</span>
        <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>/</span>
        <span style={{ fontFamily: F.bold, fontSize: 72, color }}>{active}</span>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          {spec(<LfmMark size={80} />, "24B", "2B", LFM, r(145.2))}
          <span style={{ fontFamily: F.bold, fontSize: 46, color: C.gray }}>vs</span>
          {spec(<QwenMark size={80} />, "35B", "3B", QWEN, r(145.4))}
        </div>
        <div style={{ display: "flex", gap: 30 }}>
          {TOOLS.map((t, i) => (
            <Reveal key={t.label} delay={r(147.3) + i * 4} y={24}>
              <div
                style={{
                  width: 190,
                  height: 190,
                  borderRadius: 24,
                  background: `${C.panel}dd`,
                  border: `1.5px solid ${C.white}33`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 18,
                }}
              >
                <Icon name={t.icon} size={72} color={C.white} />
                <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>{t.label}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
