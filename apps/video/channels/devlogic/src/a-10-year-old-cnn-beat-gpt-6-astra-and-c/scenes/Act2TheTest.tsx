import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Lesion } from "../../shared/Lesion";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { BAD, CNN, DX, Mark, Name, type Who } from "../components/cast";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const ramp = (frame: number, at: number, over = 14) =>
  interpolate(frame, [at, at + over], [0, 1], { ...clamp, easing: EASE });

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

const rise = (p: number, by = 24): React.CSSProperties => ({
  opacity: p,
  translate: `0px ${interpolate(p, [0, 1], [by, 0])}px`,
});

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ── 82.55 · Magnus Lynch ──────────────────────────────────────
export const TheDoctor: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const e = ramp(frame, r(82.7), 18);
  const roles = [
    { text: "Consultant dermatologist", icon: "user" as IconName, at: r(85.4) },
    { text: "Skin cancer surgeon · Mohs", icon: "target" as IconName, at: r(86.9) },
    { text: "Guy's Hospital · London", icon: "globe" as IconName, at: r(88.5) },
    { text: "Honorary Reader · King's College London", icon: "layers" as IconName, at: r(89.4) },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ ...card, ...rise(e, 40), width: 1480, padding: "70px 80px", display: "flex", gap: 80, alignItems: "center" }}>
        <div
          style={{
            width: 300,
            height: 300,
            borderRadius: 150,
            border: `3px solid ${CNN}`,
            boxShadow: glow(CNN, 0.9),
            background: `radial-gradient(circle at 50% 40%, ${C.panel}, ${C.bgDeep})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon name="user" size={170} color={C.gray} strokeWidth={1.2} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ ...mono(24, CNN) }}>Lynch Lab</div>
          <div style={{ fontFamily: F.display, fontSize: 92, color: C.white, lineHeight: 1 }}>Dr Magnus Lynch</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 14 }}>
            {roles.map((x) => {
              const p = ramp(frame, x.at, 12);
              return (
                <div key={x.text} style={{ display: "flex", alignItems: "center", gap: 18, ...rise(p, 14) }}>
                  <Icon name={x.icon} size={34} color={CNN} />
                  <div style={{ fontFamily: F.regular, fontSize: 36, color: C.white }}>{x.text}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 90.77 · MILK10k: every lesion photographed twice ──────────
export const PhotographedTwice: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stats = [
    { v: "5,240", l: "lesions" },
    { v: "10,480", l: "images" },
    { v: "95.7%", l: "confirmed by histology" },
    { v: "5", l: "contributing centres" },
  ];
  const t = ramp(frame, r(90.9), 16);
  const lic = ramp(frame, r(93.4), 12);
  const a = ramp(frame, r(97.4), 16);
  const b = ramp(frame, r(100.2), 16);
  const join = ramp(frame, r(103.0), 14);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(95.75)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 30, ...rise(t) }}>
            <div style={{ fontFamily: F.display, fontSize: 130, color: C.white, textShadow: textGlow(CNN, 0.4) }}>MILK10k</div>
            <div style={{ ...mono(28, CNN) }}>public · 2025</div>
          </div>
          <div style={{ display: "flex", gap: 30 }}>
            {stats.map((s, i) => {
              const p = ramp(frame, r(91.5) + i * 6, 14);
              return (
                <div key={s.l} style={{ ...card, ...rise(p), width: 340, padding: "34px 30px", display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ fontFamily: F.bold, fontSize: 64, color: CNN }}>{s.v}</div>
                  <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>{s.l}</div>
                </div>
              );
            })}
          </div>
          <div style={{ ...mono(24), opacity: lic }}>International Skin Imaging Collaboration · CC BY-NC</div>
        </div>
      </Phase>
      <Phase from={r(95.65)} to={r(106.3)}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30, ...rise(a, 30) }}>
            <Lesion kind="keratosis" view="clinical" size={560} seed={9} />
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Clinical close-up</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30, ...rise(b, 30) }}>
            <Lesion kind="keratosis" view="dermoscopic" size={560} seed={9} accent={CNN} />
            <div style={{ fontFamily: F.bold, fontSize: 40, color: CNN }}>Dermoscopic</div>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            top: 52,
            left: 960 - 300,
            width: 600,
            textAlign: "center",
            ...mono(26, C.white),
            opacity: join,
          }}
        >
          1 lesion · 2 photos
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** One half of the draw: a 10 × 10 block coloured class by class as each is named. */
const Pile: React.FC<{
  title: string;
  titleColor: string;
  titleAt: number;
  classes: { label: string; n: number; color: string; at: number }[];
  appear: number[];
  biopsyAt: number;
  side: "left" | "right";
}> = ({ title, titleColor, titleAt, classes, appear, biopsyAt, side }) => {
  const frame = useCurrentFrame();
  const head = ramp(frame, titleAt, 14);
  const bio = ramp(frame, biopsyAt, 16);
  const cells: { color: string; at: number }[] = [];
  classes.forEach((c) => {
    for (let i = 0; i < c.n; i++) cells.push({ color: c.color, at: c.at });
  });
  const cell = 36;
  const gap = 6;
  const sweep = interpolate(frame, [biopsyAt, biopsyAt + 24], [0, 10], clamp);
  const legend = (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: 420, alignItems: side === "left" ? "flex-end" : "flex-start" }}>
      {classes.map((c) => {
        const p = ramp(frame, c.at, 12);
        return (
          <div
            key={c.label}
            style={{
              display: "flex",
              flexDirection: side === "left" ? "row-reverse" : "row",
              alignItems: "center",
              gap: 16,
              ...rise(p, 12),
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 44, color: c.color, width: 70, textAlign: side === "left" ? "right" : "left" }}>
              {c.n}
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 28, color: C.white, textAlign: side === "left" ? "right" : "left" }}>
              {c.label}
            </div>
          </div>
        );
      })}
    </div>
  );
  const block = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
      <div style={{ fontFamily: F.bold, fontSize: 40, color: titleColor, textShadow: textGlow(titleColor, 0.4), ...rise(head, 14) }}>
        {title}
      </div>
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: `repeat(10, ${cell}px)`, gap }}>
        {cells.map((c, i) => {
          const inP = ramp(frame, appear[i], 8);
          const col = ramp(frame, c.at + (i % 10), 10);
          const lit = Math.max(0, 1 - Math.abs(sweep - (i % 10)) / 1.5) * (frame < biopsyAt + 30 ? 1 : 0);
          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 7,
                boxSizing: "border-box",
                background: col > 0.5 ? c.color : C.panel,
                border: `2px solid ${col > 0.5 ? c.color : "rgba(160,170,178,0.3)"}`,
                opacity: inP,
                boxShadow: lit > 0.1 ? `0 0 16px ${C.white}` : "none",
              }}
            />
          );
        })}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "10px 22px",
          borderRadius: 999,
          border: `2px solid ${C.white}88`,
          ...mono(22, C.white),
          ...rise(bio, 12),
        }}
      >
        <Icon name="check" size={26} color={C.neon} />
        100 / 100 biopsied
      </div>
    </div>
  );
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
      {side === "left" ? legend : block}
      {side === "left" ? block : legend}
    </div>
  );
};

// ── 106.11 · 200 drawn at random, split in two ────────────────
export const TheDraw: SceneComponent = ({ start }) => {
  const r = rel(start);
  const rand = rng(68);
  const appear = Array.from({ length: 100 }, () => r(106.2) + Math.floor(rand() * 50));
  const appear2 = Array.from({ length: 100 }, () => r(106.2) + Math.floor(rand() * 50));
  const unsafe = [
    { label: "melanoma", n: 30, color: DX[0].color, at: r(110.3) },
    { label: "basal cell carcinoma", n: 25, color: DX[1].color, at: r(112.3) },
    { label: "squamous cell carcinoma", n: 25, color: DX[2].color, at: r(114.6) },
    { label: "actinic keratosis", n: 20, color: DX[3].color, at: r(116.6) },
  ];
  const safe = [
    { label: "moles", n: 50, color: DX[4].color, at: r(120.3) },
    { label: "seborrhoeic keratoses", n: 50, color: "#7D8C96", at: r(121.9) },
  ];
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Pile title="Must not go home" titleColor={BAD} titleAt={r(108.3)} classes={unsafe} appear={appear} biopsyAt={r(124.1)} side="left" />
      <Pile title="Safe to go home" titleColor={C.neon} titleAt={r(119.2)} classes={safe} appear={appear2} biopsyAt={r(124.4)} side="right" />
    </AbsoluteFill>
  );
};

// ── 126.59 · A mole somebody cut out worried a doctor ─────────
export const HardCases: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <QuoteBlock source="Magnus Lynch · Lynch Lab" delay={r(127.5)} size={70} maxWidth={1500}>
        A mole that somebody decided to cut out is one that worried a clinician.
      </QuoteBlock>
    </AbsoluteFill>
  );
};

// ── 133.07 · Both photos, one prompt, default settings ────────
export const OnePrompt: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const photos = ramp(frame, r(133.3), 16);
  const prompt = ramp(frame, r(134.6), 16);
  const rows: { label: string; detail: React.ReactNode; at: number }[] = [
    {
      label: "Diagnosis",
      detail: (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {["MEL", "BCC", "SCC", "AK", "Mole", "SK", "unsure"].map((x) => (
            <div
              key={x}
              style={{
                padding: "4px 12px",
                borderRadius: 999,
                border: `1.5px solid ${x === "unsure" ? C.gray : C.teal}`,
                fontFamily: F.mono,
                fontSize: 20,
                color: x === "unsure" ? C.gray : C.white,
              }}
            >
              {x}
            </div>
          ))}
        </div>
      ),
      at: r(137.1),
    },
    { label: "Confidence", detail: <Bar />, at: r(140.8) },
    { label: "Second choice", detail: <Slot />, at: r(141.9) },
    {
      label: "Discharge",
      detail: (
        <div style={{ display: "flex", gap: 10 }}>
          {["yes", "no"].map((x) => (
            <div key={x} style={{ padding: "4px 18px", borderRadius: 8, border: `1.5px solid ${C.gray}`, fontFamily: F.mono, fontSize: 22, color: C.white }}>
              {x}
            </div>
          ))}
        </div>
      ),
      at: r(143.3),
    },
  ];
  const models: Who[] = ["gpt", "claude"];
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 24, ...rise(photos, 30) }}>
        <Lesion kind="naevus" view="clinical" size={250} seed={21} />
        <Lesion kind="naevus" view="dermoscopic" size={250} seed={21} accent={C.teal} />
      </div>
      <Arrow p={prompt} />
      <div style={{ ...card, ...rise(prompt, 30), width: 760, padding: "40px 44px", display: "flex", flexDirection: "column", gap: 30 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>One prompt</div>
          <div style={{ ...mono(20, C.teal), letterSpacing: 2 }}>default settings</div>
        </div>
        {rows.map((x) => {
          const p = ramp(frame, x.at, 12);
          return (
            <div key={x.label} style={{ display: "flex", alignItems: "center", gap: 24, ...rise(p, 12) }}>
              <div style={{ width: 230, fontFamily: F.regular, fontSize: 30, color: C.gray, flexShrink: 0 }}>{x.label}</div>
              {x.detail}
            </div>
          );
        })}
      </div>
      <Arrow p={ramp(frame, r(144.6), 14)} />
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        {models.map((w, i) => {
          const p = ramp(frame, r(144.8) + i * 6, 14);
          const done = ramp(frame, r(146.1) + i * 4, 12);
          return (
            <div key={w} style={{ ...card, ...rise(p), width: 420, padding: "28px 30px", display: "flex", flexDirection: "column", gap: 18 }}>
              <Name who={w} size={28} />
              <div style={{ display: "flex", alignItems: "baseline", gap: 12, opacity: done }}>
                <div style={{ fontFamily: F.bold, fontSize: 52, color: C.neon }}>0</div>
                <div style={{ ...mono(22) }}>refusals</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Arrow: React.FC<{ p: number }> = ({ p }) => (
  <div style={{ display: "flex", alignItems: "center", opacity: p }}>
    <div style={{ width: 50, height: 3, background: C.gray, transformOrigin: "left", scale: `${p} 1` }} />
    <div style={{ width: 0, height: 0, borderTop: "10px solid transparent", borderBottom: "10px solid transparent", borderLeft: `14px solid ${C.gray}` }} />
  </div>
);

const Bar: React.FC = () => (
  <div style={{ width: 300, height: 18, borderRadius: 9, background: C.bgDeep, border: "1px solid rgba(255,255,255,0.15)", overflow: "hidden" }}>
    <div style={{ width: "64%", height: "100%", background: C.teal }} />
  </div>
);

const Slot: React.FC = () => (
  <div style={{ width: 300, height: 40, borderRadius: 10, border: `2px dashed ${C.gray}`, opacity: 0.8 }} />
);

/** One stage of the CNN's training recipe. */
const Step: React.FC<{ icon: IconName; value: string; label: string; p: number; accent?: string }> = ({
  icon,
  value,
  label,
  p,
  accent = CNN,
}) => (
  <div style={{ ...card, ...rise(p, 30), width: 360, padding: "34px 30px", display: "flex", flexDirection: "column", gap: 16, borderColor: `${accent}55` }}>
    <Icon name={icon} size={50} color={accent} />
    <div style={{ fontFamily: F.bold, fontSize: 54, color: C.white, lineHeight: 1 }}>{value}</div>
    <div style={{ fontFamily: F.regular, fontSize: 27, color: C.gray, lineHeight: 1.25 }}>{label}</div>
  </div>
);

// ── 148.43 · The challenger, and what it never saw ────────────
export const TheChallenger: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = ramp(frame, r(148.6), 16);
  const total = ramp(frame, r(159.3), 14);
  const steps = [
    { icon: "image" as IconName, value: "ImageNet", label: "pretrained on everyday photos", at: r(150.6) },
    { icon: "layers" as IconName, value: "68,011", label: "skin images · ISIC Archive", at: r(153.2) },
    { icon: "gpu" as IconName, value: "1 × H100", label: "a single NVIDIA GPU", at: r(155.6) },
    { icon: "clock" as IconName, value: "20 passes", label: "≈ 50 s each", at: r(157.5) },
  ];
  // The training pile: each cell stands for a slice of the archive. The red
  // ones are the test lesions and their patients' other photos.
  const cols = 34;
  const rowsN = 10;
  const rand = rng(160);
  const removed = new Set<number>();
  while (removed.size < 26) removed.add(Math.floor(rand() * cols * rowsN));
  const mark = r(161.2);
  const out = r(163.2);
  const never = ramp(frame, r(165.1), 14);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(160.75)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <div style={{ ...rise(head) }}>
            <Name who="cnn" size={64} sub="the challenger" />
          </div>
          <div style={{ display: "flex", gap: 34 }}>
            {steps.map((s) => (
              <Step key={s.value} icon={s.icon} value={s.value} label={s.label} p={ramp(frame, s.at, 16)} />
            ))}
          </div>
          <div
            style={{
              ...rise(total, 14),
              padding: "12px 30px",
              borderRadius: 999,
              border: `2px solid ${CNN}`,
              fontFamily: F.bold,
              fontSize: 36,
              color: CNN,
              textShadow: textGlow(CNN, 0.5),
            }}
          >
            ≈ 17 minutes of training
          </div>
        </div>
      </Phase>
      <Phase from={r(160.65)} to={r(167.0)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <Mark who="cnn" size={50} />
            <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Training set</div>
            <div style={{ ...mono(22) }}>68,011 images</div>
          </div>
          <div style={{ position: "relative", display: "grid", gridTemplateColumns: `repeat(${cols}, 38px)`, gap: 6 }}>
            {Array.from({ length: cols * rowsN }, (_, i) => {
              const bad = removed.has(i);
              const m = bad ? ramp(frame, mark + (i % 7) * 2, 10) : 0;
              const gone = bad ? ramp(frame, out + (i % 5) * 3, 16) : 0;
              return (
                <div
                  key={i}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 7,
                    background: m > 0.5 ? BAD : `${C.teal}66`,
                    border: `2px solid ${m > 0.5 ? BAD : `${C.teal}88`}`,
                    boxSizing: "border-box",
                    opacity: 1 - gone,
                    translate: `0px ${gone * 60}px`,
                    boxShadow: m > 0.5 && gone < 0.5 ? glow(BAD, 0.6) : "none",
                  }}
                />
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 50, alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: ramp(frame, mark, 12) }}>
              <div style={{ width: 26, height: 26, borderRadius: 6, background: BAD }} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>test lesions + same patients · removed</div>
            </div>
            <div
              style={{
                ...rise(never, 12),
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 26px",
                borderRadius: 999,
                border: `2px solid ${CNN}`,
                fontFamily: F.bold,
                fontSize: 32,
                color: CNN,
              }}
            >
              <Icon name="eye" size={32} color={CNN} />0 overlap
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
