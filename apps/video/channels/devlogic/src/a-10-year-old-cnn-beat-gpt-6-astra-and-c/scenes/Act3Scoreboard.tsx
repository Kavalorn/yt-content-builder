import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Lesion } from "../../shared/Lesion";
import { OverCall } from "../../shared/OverCall";
import { Phase } from "../../shared/Scene";
import { ShiftBars } from "../../shared/ShiftBars";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { TallyRows, type TallyRow } from "../../shared/TallyRows";
import { WinBoard } from "../../shared/WinBoard";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { BAD, CLAUDE, CNN, DX, GPT, HUE, Mark, NAME, type Who } from "../components/cast";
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

const row = (who: Who, value: number, at: number, extra: Partial<TallyRow> = {}): TallyRow => ({
  label: NAME[who],
  mark: <Mark who={who} size={42} />,
  value,
  at,
  accent: HUE[who],
  ...extra,
});

// ── 166.90 · The scoreboard, first choice and top two ─────────
export const Scoreboard: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ShiftBars
        title="Correct diagnosis"
        sub="200 biopsied lesions"
        states={["First choice", "Top two"]}
        shiftAt={r(176.7)}
        shiftOver={26}
        max={200}
        ticks={[0, 50, 100, 150, 200]}
        width={1640}
        rowHeight={92}
        labelWidth={420}
        delay={r(167.3)}
        rows={[
          { label: NAME.cnn, mark: <Mark who="cnn" size={46} />, value: 125, to: 173, accent: CNN, at: r(169.3) },
          { label: NAME.gpt, mark: <Mark who="gpt" size={46} />, value: 84, to: 134, accent: GPT, at: r(172.3) },
          { label: NAME.claude, mark: <Mark who="claude" size={46} />, value: 85, to: 138, accent: CLAUDE, at: r(173.3) },
        ]}
        gap={{ a: 0, b: 2, label: "+35", at: r(181.8), color: CNN }}
      />
    </AbsoluteFill>
  );
};

// ── 183.40 · Melanoma: nobody reached half ────────────────────
export const MelanomaRow: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = ramp(frame, r(183.6), 16);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 80 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 36, ...rise(head) }}>
        <Lesion kind="melanoma" view="dermoscopic" size={170} seed={4} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontFamily: F.display, fontSize: 84, color: BAD, textShadow: textGlow(BAD, 0.5), lineHeight: 1 }}>
            Melanoma
          </div>
          <div style={{ ...mono(26) }}>30 cases · first choice</div>
        </div>
      </div>
      <TallyRows
        total={30}
        cell={32}
        gap={6}
        labelWidth={380}
        valueWidth={150}
        rowGap={40}
        of="/ 30"
        rows={[row("cnn", 13, r(187.4)), row("claude", 11, r(189.7)), row("gpt", 8, r(191.1))]}
        line={{ index: 15, label: "half", at: r(193.3), color: C.white }}
      />
    </AbsoluteFill>
  );
};

const GroupHead: React.FC<{ kind: "naevus" | "keratosis"; title: string; at: number }> = ({ kind, title, at }) => {
  const frame = useCurrentFrame();
  const p = ramp(frame, at, 14);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22, ...rise(p, 14) }}>
      <Lesion kind={kind} view="dermoscopic" size={84} seed={kind === "naevus" ? 21 : 9} />
      <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{title}</div>
      <div style={{ ...mono(22) }}>harmless · of 50</div>
    </div>
  );
};

// ── 194.72 · The biggest gap is on the harmless lesions ───────
export const HarmlessGap: SceneComponent = ({ start }) => {
  const r = rel(start);
  const common = { total: 50, cell: 20, gap: 4, labelWidth: 380, valueWidth: 110, rowGap: 18 } as const;
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(212.8)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 56 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            <GroupHead kind="naevus" title="Moles" at={r(195.0)} />
            <TallyRows {...common} rows={[row("cnn", 37, r(197.4)), row("claude", 33, r(200.6)), row("gpt", 16, r(202.3))]} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            <GroupHead kind="keratosis" title="Seborrhoeic keratoses" at={r(204.9)} />
            <TallyRows
              {...common}
              rows={[row("cnn", 26, r(206.0)), row("gpt", 13, r(207.6)), row("claude", 6, r(209.2))]}
              focus={2}
              focusAt={r(211.2)}
            />
          </div>
        </div>
      </Phase>
      <Phase from={r(212.72)} to={r(220.8)}>
        <WinBoard
          sides={[
            { label: NAME.cnn, accent: CNN },
            { label: "a chatbot", accent: C.white },
          ]}
          cols={3}
          tileWidth={440}
          tileHeight={150}
          contests={[
            { label: "Overall", sub: "125 vs 85", winner: 0, at: r(212.9) },
            { label: "Melanoma", sub: "13 vs 11", winner: 0, at: r(213.0) },
            { label: "Moles", sub: "37 vs 33", winner: 0, at: r(213.1) },
            { label: "Seb. keratoses", sub: "26 vs 13", winner: 0, at: r(213.2) },
            { label: "Actinic keratosis", sub: "both chatbots", winner: 1, at: r(214.6) },
            { label: "Basal cell carcinoma", sub: "GPT-6 Astra, by one", winner: 1, at: r(217.8) },
          ]}
          tallyAt={r(219.4)}
          delay={r(212.8)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** "The student who answers C": an answer sheet filled down one column. */
const BubbleSheet: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const picks = [2, 2, 0, 2, 2, 4, 2, 2, 1, 2];
  const e = ramp(frame, at, 14);
  const colLit = ramp(frame, at + 70, 14);
  return (
    <div
      style={{
        padding: "40px 56px",
        borderRadius: 20,
        background: "#E9ECEF",
        boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        ...rise(e, 30),
      }}
    >
      <div style={{ display: "flex", gap: 22, paddingLeft: 70 }}>
        {"ABCDEF".split("").map((L, i) => (
          <div
            key={L}
            style={{
              width: 46,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 30,
              color: i === 2 ? (colLit > 0.5 ? "#C2410C" : "#1A1E23") : "#5A646C",
            }}
          >
            {L}
          </div>
        ))}
      </div>
      {picks.map((p, q) => {
        const fill = ramp(frame, at + 10 + q * 6, 6);
        return (
          <div key={q} style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div style={{ width: 48, fontFamily: F.mono, fontSize: 22, color: "#5A646C" }}>{q + 1}.</div>
            {[0, 1, 2, 3, 4, 5].map((c) => (
              <div
                key={c}
                style={{
                  width: 46,
                  height: 30,
                  borderRadius: 15,
                  border: "2px solid #8C969E",
                  background: c === p && fill > 0.5 ? "#1A1E23" : "transparent",
                  boxShadow: c === 2 && colLit > 0.5 ? "0 0 0 3px #F59E0B88" : "none",
                }}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
};

// ── 220.66 · How they failed: each chatbot's favourite answer ──
export const FavouriteAnswer: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(236.2)}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 200, paddingTop: 30 }}>
          <OverCall
            label="Basal cell carcinoma"
            owner={NAME.gpt}
            mark={<Mark who="gpt" size={42} />}
            calls={75}
            truth={25}
            callsLabel="times called"
            truthLabel="real"
            fillAt={r(223.4)}
            fillOver={60}
            truthAt={r(226.0)}
            ratio="×3"
            ratioAt={r(226.8)}
            tint={{ count: 14, label: "were melanomas", at: r(228.7), color: BAD }}
            accent={GPT}
            delay={r(220.8)}
            seed={14}
          />
          <OverCall
            label="Actinic keratosis"
            owner={NAME.claude}
            mark={<Mark who="claude" size={42} />}
            calls={53}
            truth={20}
            callsLabel="times called"
            truthLabel="real"
            fillAt={r(231.4)}
            fillOver={50}
            truthAt={r(233.5)}
            ratio="×2.6"
            ratioAt={r(234.3)}
            accent={CLAUDE}
            delay={r(221.0)}
          />
        </div>
      </Phase>
      <Phase from={r(236.08)} to={r(241.3)}>
        <BubbleSheet at={r(236.2)} />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 241.10 · The network's misses went the other way ──────────
export const OtherWay: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = ramp(frame, r(241.3), 16);
  const go = r(244.4);
  const bins = [
    { label: DX[4].label, n: 8, color: DX[4].color, harmless: true },
    { label: DX[5].label, n: 6, color: "#7D8C96", harmless: true },
    { label: "other", n: 3, color: C.gray, harmless: false },
  ];
  const binY = [250, 520, 790];
  const srcX = 420;
  const srcY = 540;
  const binX = 1180;
  const assign: number[] = [];
  bins.forEach((b, i) => {
    for (let k = 0; k < b.n; k++) assign.push(i);
  });
  // Interleave so the three streams leave the pile together.
  const order = assign.map((b, i) => ({ b, i })).sort((x, y) => (x.i % 6) - (y.i % 6) || x.i - y.i);
  const bracket = ramp(frame, r(246.6), 14);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: srcX - 260, top: srcY - 260, width: 400, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, ...rise(head) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Mark who="cnn" size={48} />
          <div style={{ fontFamily: F.bold, fontSize: 36, color: CNN }}>{NAME.cnn}</div>
        </div>
        <div style={{ fontFamily: F.display, fontSize: 120, color: BAD, lineHeight: 1, textShadow: textGlow(BAD, 0.5) }}>17</div>
        <div style={{ ...mono(24, C.white) }}>melanomas missed</div>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {bins.map((b, i) => {
          const p = ramp(frame, go - 10 + i * 4, 18);
          return (
            <path
              key={b.label}
              d={`M ${srcX + 160} ${srcY} C ${srcX + 420} ${srcY}, ${binX - 300} ${binY[i]}, ${binX - 40} ${binY[i]}`}
              stroke={b.color}
              strokeOpacity={0.5}
              strokeWidth={3}
              fill="none"
              strokeDasharray={1000}
              strokeDashoffset={1000 * (1 - p)}
            />
          );
        })}
      </svg>
      {order.map(({ b }, k) => {
        const t = interpolate(frame, [go + k * 4, go + k * 4 + 20], [0, 1], { ...clamp, easing: EASE_IO });
        const slot = assign.slice(0, order[k].i).filter((x) => x === b).length;
        const x0 = srcX + 160;
        const y0 = srcY;
        const x1 = binX + 20 + slot * 44;
        const y1 = binY[b] - 18;
        const u = 1 - t;
        const cx1 = srcX + 420;
        const cx2 = binX - 300;
        const x = u * u * u * x0 + 3 * u * u * t * cx1 + 3 * u * t * t * cx2 + t * t * t * x1;
        const y = u * u * u * y0 + 3 * u * u * t * y0 + 3 * u * t * t * y1 + t * t * t * y1;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 36,
              height: 36,
              borderRadius: 7,
              background: BAD,
              opacity: t > 0 ? 1 : 0,
              boxShadow: glow(BAD, 0.5),
            }}
          />
        );
      })}
      {bins.map((b, i) => {
        const p = ramp(frame, go - 6 + i * 4, 14);
        const arrived = order.filter((o, k) => o.b === i && frame >= go + k * 4 + 20).length;
        return (
          <div key={b.label} style={{ position: "absolute", left: binX + 20, top: binY[i] - 80, opacity: p }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginBottom: 74 }}>
              <div style={{ fontFamily: F.bold, fontSize: 38, color: b.harmless ? C.white : C.gray }}>{b.label}</div>
              <div style={{ fontFamily: F.bold, fontSize: 46, color: BAD }}>{arrived}</div>
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: binX - 70,
          top: binY[0] - 90,
          height: binY[1] - binY[0] + 120,
          width: 18,
          borderLeft: `3px solid ${C.neon}`,
          borderTop: `3px solid ${C.neon}`,
          borderBottom: `3px solid ${C.neon}`,
          borderRadius: "10px 0 0 10px",
          opacity: bracket,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: binX - 70,
          top: binY[0] - 150,
          width: 400,
          ...mono(22, C.neon),
          opacity: bracket,
        }}
      >
        called harmless
      </div>
    </AbsoluteFill>
  );
};

// ── 249.26 · Like and subscribe, then the clinic question ─────
export const LikeSubscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const next = ramp(frame, r(255.4), 16);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 90 }}>
      <SubscribeCard delay={r(249.5)} likeAt={r(253.75)} pressAt={r(254.35)} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "22px 40px",
          borderRadius: 20,
          border: `2px solid ${C.teal}`,
          background: `${C.panel}CC`,
          ...rise(next, 24),
        }}
      >
        <div style={{ ...mono(22, C.teal) }}>next</div>
        <Icon name="user" size={40} color={C.white} />
        <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Can this patient go home?</div>
      </div>
    </AbsoluteFill>
  );
};
