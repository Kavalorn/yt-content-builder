import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BookShelf } from "../../shared/BookShelf";
import { Icon, type IconName } from "../../shared/Icons";
import { LineCompare, type LineSide } from "../../shared/LineCompare";
import { ParamField } from "../../shared/ParamField";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FLASH, Mark, ModelChip, OLD_FLASH, PRO } from "../components/Brand";
import { ClaimPair } from "../components/ClaimPair";
import { VisionJoin } from "../components/VisionJoin";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** One cell of every parameter field in this act stands for 4B parameters. */
const CELL = 18;
const GAP = 5;

const Legend: React.FC<{ icon: IconName; title: string; sub: string; at: number; color: string }> = ({
  icon,
  title,
  sub,
  at,
  color,
}) => (
  <Reveal delay={at} y={16}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 22,
        padding: "22px 34px",
        borderRadius: 20,
        background: C.panelSoft,
        border: `2px solid ${color}66`,
        boxShadow: glow(color, 0.3),
      }}
    >
      <Icon name={icon} size={48} color={color} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{title}</span>
        <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color, textTransform: "uppercase" }}>{sub}</span>
      </div>
    </div>
  </Reveal>
);

// ── 145.23 · "Both models are mixtures of experts." ──────────────────
export const Library: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Kicker delay={r(145.3)}>Mixture of experts</Kicker>
      <BookShelf
        delay={r(145.4)}
        shelves={4}
        books={34}
        k={4}
        pickAt={r(148.8)}
        pickEvery={22}
        questions={["token · def", "token · parse", "token · (", "token · json", "token · return", "token · user", "token · id", "token · )"]}
        width={1460}
        shelfHeight={112}
        seed="ds-library"
      />
      <div style={{ display: "flex", gap: 60 }}>
        <Legend icon="database" title="Total parameters" sub="memory" at={r(152.47)} color={C.gray} />
        <Legend icon="bolt" title="Active parameters" sub="compute per token" at={r(154.87)} color={FLASH} />
      </div>
    </AbsoluteFill>
  );
};

/** A model's whole parameter count at the act's scale, with its name underneath. */
const Library4B: React.FC<{
  cells: number;
  cols: number;
  active: number;
  at: number;
  routeAt: number;
  color: string;
  name: string;
  total: string;
  activeLabel: string;
  activeAt: number;
  seed: string;
}> = ({ cells, cols, active, at, routeAt, color, name, total, activeLabel, activeAt, seed }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
    <ParamField
      cells={cells}
      cols={cols}
      cell={CELL}
      gap={GAP}
      active={active}
      routeAt={routeAt}
      rerouteEvery={12}
      delay={at}
      revealOver={22}
      accent={color}
      seed={seed}
    />
    <Reveal delay={at + 6} y={12}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <ModelChip name={name} color={color} size={38} logo={false} />
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{total}</span>
      </div>
    </Reveal>
    <Reveal delay={activeAt} y={10}>
      <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 2, color, textTransform: "uppercase" }}>
        {activeLabel}
      </span>
    </Reveal>
  </div>
);

// ── 158.41 · "V4 Pro is enormous ..." ─────────────────────────────────
export const ThreeLibraries: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Mark name="deepseek" size={40} delay={r(158.5)} />
        <Mono delay={r(158.5)} size={22} style={{ letterSpacing: 4, textTransform: "uppercase" }}>
          1 cell = 4B parameters
        </Mono>
      </div>
      <div style={{ display: "flex", gap: 110, alignItems: "flex-end" }}>
        <Library4B
          cells={400}
          cols={20}
          active={12}
          at={r(158.6)}
          routeAt={r(162.6)}
          activeAt={r(162.6)}
          color={PRO}
          name="V4 Pro"
          total="1.6T"
          activeLabel="49B active"
          seed="pro"
        />
        <Library4B
          cells={71}
          cols={9}
          active={3}
          at={r(165.6)}
          routeAt={r(168.2)}
          activeAt={r(168.2)}
          color={OLD_FLASH}
          name="V4 Flash"
          total="284B"
          activeLabel="13B active"
          seed="old-flash"
        />
        <Library4B
          cells={138}
          cols={12}
          active={2}
          at={r(170.3)}
          routeAt={r(174.6)}
          activeAt={r(174.6)}
          color={FLASH}
          name="V4.1 Flash"
          total="552B"
          activeLabel="fewer awake"
          seed="flash-41"
        />
      </div>
    </AbsoluteFill>
  );
};

/** One phase of V4.1 Flash: the same 552B field, with the budget that phase wakes. */
const PhaseField: React.FC<{
  title: string;
  icon: IconName;
  value: string;
  active: number;
  at: number;
  roleAt: number;
  role: string;
}> = ({ title, icon, value, active, at, roleAt, role }) => {
  const frame = useCurrentFrame();
  const roleP = interpolate(frame, [roleAt, roleAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <Reveal delay={at} y={30}>
      <div
        style={{
          width: 640,
          boxSizing: "border-box",
          padding: "40px 48px",
          borderRadius: 28,
          background: C.panelSoft,
          border: `2px solid ${FLASH}66`,
          boxShadow: glow(FLASH, 0.35),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 26,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name={icon} size={46} color={FLASH} />
          <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{title}</span>
        </div>
        <ParamField
          cells={138}
          cols={12}
          cell={CELL}
          gap={GAP}
          active={active}
          routeAt={at + 10}
          rerouteEvery={12}
          delay={at}
          revealOver={18}
          seed="flash-41"
        />
        <span style={{ fontFamily: F.bold, fontSize: 92, lineHeight: 1, color: FLASH, textShadow: textGlow(FLASH, 1) }}>
          {value}
        </span>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 4,
            color: C.gray,
            textTransform: "uppercase",
            opacity: roleP,
          }}
        >
          {role}
        </span>
      </div>
    </Reveal>
  );
};

const VS_PRO: [LineSide, LineSide] = [
  { label: "V4.1 Flash", accent: FLASH, mark: <Mark name="deepseek" size={34} /> },
  { label: "V4 Pro", accent: PRO },
];

// ── 176.97 · "Eight billion when it reads your input." ────────────────
export const ReadWriteSplit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(189.69);
  return (
    <AbsoluteFill>
      <Phase from={0} to={cut} style={{ gap: 44 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, height: 70 }}>
          <Mark name="deepseek" size={58} delay={r(182.8)} />
          <Reveal delay={r(183.0)} y={12}>
            <span style={{ fontFamily: F.bold, fontSize: 54, color: C.white }}>
              Causal Encoder-Decoder <span style={{ color: C.gray, fontFamily: F.mono, fontSize: 30 }}>· CED</span>
            </span>
          </Reveal>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          <PhaseField title="Reading" icon="eye" value="8B" active={2} at={r(177.0)} roleAt={r(185.2)} role="encoder · input" />
          <Reveal delay={r(180.69)} y={12}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 3,
                color: C.qwen,
                textTransform: "uppercase",
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 70, letterSpacing: 0 }}>≠</span>
              new
            </div>
          </Reveal>
          <PhaseField
            title="Writing"
            icon="code"
            value="16B"
            active={4}
            at={r(178.81)}
            roleAt={r(185.6)}
            role="decoder · output"
          />
        </div>
      </Phase>

      <Phase from={cut} to={r(194.97) + 30} style={{ gap: 30 }}>
        <Kicker delay={cut + 2}>Active compute per token</Kicker>
        <LineCompare
          sides={VS_PRO}
          delay={cut + 4}
          width={1600}
          barHeight={50}
          format={(v) => `${v}B`}
          lines={[
            { label: "Reading", sub: "input", a: 8, b: 49, ratio: "≈1/6", at: r(190.0), ratioAt: r(191.6) },
            { label: "Writing", sub: "output", a: 16, b: 49, ratio: "≈1/3", at: r(192.4), ratioAt: r(193.6) },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** "Two more changes": which of the two is on screen. */
const ChangeTabs: React.FC<{ switchAt: number; at: number }> = ({ switchAt, at }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  const second = frame >= switchAt;
  const tabs = ["KV cache", "Vision"];
  return (
    <div style={{ display: "flex", gap: 20, opacity: p }}>
      {tabs.map((t, i) => {
        const on = (i === 1) === second;
        return (
          <div
            key={t}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "12px 26px",
              borderRadius: 999,
              border: `2px solid ${on ? FLASH : `${C.gray}44`}`,
              background: on ? `${FLASH}18` : "transparent",
              boxShadow: on ? glow(FLASH, 0.4) : "none",
              fontFamily: F.bold,
              fontSize: 28,
              color: on ? FLASH : C.gray,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 22 }}>0{i + 1}</span>
            {t}
          </div>
        );
      })}
    </div>
  );
};

// ── 194.97 · "Two more changes." ─────────────────────────────────────
export const KvAndVision: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(203.11);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <ChangeTabs at={r(195.0)} switchAt={cut} />
      </div>

      <Phase from={0} to={cut} style={{ gap: 40, paddingTop: 80 }}>
        <SpeedupBars
          legend={false}
          width={1560}
          rowHeight={180}
          labelWidth={380}
          rows={[
            {
              label: "KV cache",
              sub: "memory of the context",
              before: 1,
              after: 0.25,
              beforeLabel: "V4 Flash",
              afterLabel: "V4.1 Flash",
              factor: "≈¼",
              at: r(196.4),
              collapseAt: r(200.3),
              focus: true,
            },
          ]}
        />
      </Phase>

      <Phase from={cut} to={r(212.07) + 30} style={{ flexDirection: "row", gap: 150, paddingTop: 110 }}>
        <VisionJoin
          mode="bolted"
          at={r(207.8)}
          dim
          tag="vision added afterwards"
          title={
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Mark name="deepseek" size={40} delay={r(207.8)} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.gray }}>V4 Flash Vision Exp</span>
            </div>
          }
        />
        <VisionJoin
          mode="joint"
          at={r(203.4)}
          tag="trained together · step 0"
          title={<ModelChip name="V4.1 Flash" color={FLASH} size={36} delay={r(203.4)} />}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 212.07 · "That explains cheap." ─────────────────────────────────
export const CheapNotBetter: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimPair
        claims={[
          { word: "Cheaper", state: "done", note: "explained", at: r(212.15) },
          { word: "Better", state: "open", note: "separate claim", at: r(213.6) },
        ]}
      />
    </AbsoluteFill>
  );
};

// ── 215.35 · "... hit like and subscribe." ──────────────────────────
export const LikeSubscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(215.4)} likeAt={r(218.1)} pressAt={r(218.6)} />
    </AbsoluteFill>
  );
};
