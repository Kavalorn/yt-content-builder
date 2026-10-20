import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { DraftVerify } from "../../shared/DraftVerify";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { ModuleBay } from "../../shared/ModuleBay";
import { RepeatRuns } from "../../shared/RepeatRuns";
import { Phase } from "../../shared/Scene";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { PIECES } from "../components/pieces";
import { Unpacked, UnpackedAll } from "../components/Unpacked";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const column: React.CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center" };

/** A thing taken out of the box: mark, what it is, the value, a footnote. */
const ItemCard: React.FC<{
  at: number;
  mark: React.ReactNode;
  title: string;
  value: string;
  sub: string;
}> = ({ at, mark, title, value, sub }) => {
  const e = useEnter(at, 18);
  return (
    <div
      style={{
        width: 640,
        height: 300,
        borderRadius: 22,
        padding: "34px 40px",
        display: "flex",
        gap: 34,
        alignItems: "flex-start",
        background: `linear-gradient(180deg, ${C.neon}1c, rgba(42,50,58,0.92))`,
        border: `2px solid ${C.neon}99`,
        boxShadow: glow(C.neon, 0.6),
        opacity: e,
        translate: `0px ${(1 - e) * 140}px`,
      }}
    >
      {mark}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, textTransform: "uppercase", color: C.gray }}>
          {title}
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white, lineHeight: 1.05 }}>{value}</div>
        <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, lineHeight: 1.4, whiteSpace: "pre-line" }}>{sub}</div>
      </div>
    </div>
  );
};

/**
 * The open box the act unpacks. Two layers on purpose: the interior sits
 * behind the cards (z 0) and the front face in front of them (z 2), so a card
 * entering from below reads as rising out of the box. Opacity lives on the
 * layers, not the wrapper — a fading wrapper would open its own stacking
 * context and pull both layers in front of the cards.
 */
const OpenBox: React.FC<{ at: number; width?: number }> = ({ at, width = 1500 }) => {
  const e = useEnter(at, 16);
  const w = width;
  return (
    <div style={{ position: "relative", width: w, height: 190 }}>
      <svg width={w} height={60} style={{ position: "absolute", left: 0, top: -50, zIndex: 0, opacity: e, overflow: "visible" }}>
        <polygon points={`130,4 ${w - 130},4 ${w - 70},56 70,56`} fill={C.bgDeep} stroke={C.teal} strokeWidth={3} />
      </svg>
      <svg width={w} height={190} style={{ position: "absolute", left: 0, top: 0, zIndex: 2, opacity: e, overflow: "visible" }}>
        <rect
          x={70}
          y={6}
          width={w - 140}
          height={180}
          rx={10}
          fill={C.bg}
          stroke={C.teal}
          strokeWidth={3}
          style={{ filter: `drop-shadow(0 0 18px ${C.neon}33)` }}
        />
        <line x1={70} y1={6} x2={w - 70} y2={6} stroke={C.neon} strokeWidth={3} strokeOpacity={0.8} />
      </svg>
    </div>
  );
};

/** "Far from empty": licence and the single supported model rise out of the box. */
export const InTheBox: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 120 }}>
      <Unpacked start={start} delay={r(68.4)} />
      <div style={column}>
        <Kicker delay={r(68.9)}>In the box</Kicker>
        <div style={{ height: 56 }} />
        <div style={{ display: "flex", gap: 70, marginBottom: -60, position: "relative", zIndex: 1 }}>
          <ItemCard
            at={r(73.13)}
            mark={<Mark name="apache" size={88} delay={r(73.13)} />}
            title="License"
            value="Apache 2.0"
            sub="open source"
          />
          <ItemCard
            at={r(76.6)}
            mark={<Mark name="deepseek" size={88} delay={r(76.6)} />}
            title="Model · only one"
            value="DeepSeek V4.1 Flash"
            sub={"default checkpoint\nDeepSeek-V4.1-Flash-1017"}
          />
        </div>
        <OpenBox at={r(69.3)} />
      </div>
    </AbsoluteFill>
  );
};

/** Two chip families, side by side, then the fence around them: the whole list. */
export const TwoTargets: SceneComponent = ({ start }) => {
  const r = rel(start);
  const huawei = useEnter(r(85.6), 14);
  const firstRelease = useEnter(r(90.2), 14);
  const fence = useEnter(r(94.13), 16);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 120 }}>
      <Unpacked start={start} />
      <div style={column}>
        <Kicker delay={r(80.8)}>Supported hardware</Kicker>
        <div style={{ height: 50 }} />
        <div style={{ position: "relative", display: "flex", gap: 90, padding: "56px 70px 40px" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 28,
              border: `3px dashed ${C.neon}`,
              boxShadow: glow(C.neon, 0.5),
              opacity: fence,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: -22,
              left: "50%",
              translate: `-50% ${(1 - fence) * 8}px`,
              padding: "6px 22px",
              borderRadius: 999,
              background: C.bg,
              border: `2px solid ${C.neon}`,
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: C.neon,
              opacity: fence,
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="lock" size={22} color={C.neon} strokeWidth={2} />
            the whole supported list
          </div>

          <div style={{ ...column, gap: 28 }}>
            <div style={{ height: 90, display: "flex", alignItems: "center" }}>
              <Mark name="nvidia" size={84} delay={r(82.65)} />
            </div>
            <GpuBoard label="SM100" sub="NVIDIA data-center GPU" edge="sxm" aspect={0.5} width={600} delay={r(83.2)} />
          </div>

          <div style={{ ...column, gap: 28, position: "relative" }}>
            <div
              style={{
                height: 90,
                display: "flex",
                alignItems: "center",
                fontFamily: F.bold,
                fontSize: 56,
                letterSpacing: 10,
                color: C.white,
                opacity: huawei,
                translate: `0px ${(1 - huawei) * 14}px`,
              }}
            >
              HUAWEI
            </div>
            <GpuBoard label="Ascend 950" sub="Huawei NPU" edge="sxm" aspect={0.5} width={600} delay={r(85.9)} />
            <div
              style={{
                position: "absolute",
                top: 116,
                right: -26,
                padding: "8px 18px",
                borderRadius: 999,
                background: C.neon,
                color: C.bgDeep,
                fontFamily: F.bold,
                fontSize: 20,
                letterSpacing: 2,
                textTransform: "uppercase",
                boxShadow: glow(C.neon, 1),
                opacity: firstRelease,
                translate: `0px ${(1 - firstRelease) * 10}px`,
                whiteSpace: "nowrap",
              }}
            >
              in release one
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const KERNELS: { name: string; t: number; more?: boolean }[] = [
  { name: "FlashMLA", t: 98.3 },
  { name: "DeepGEMM", t: 99.3 },
  { name: "DeepEP", t: 100.4 },
  { name: "TileKernels", t: 101.3, more: true },
  { name: "DeepSelect", t: 101.6, more: true },
  { name: "TileLang kernels", t: 101.9, more: true },
];

/** The kernel shelf, then speculative decoding: five drafted tokens, checked in one pass. */
export const KernelsAndDrafts: SceneComponent = ({ start }) => {
  const r = rel(start);
  const shelf = useEnter(r(97.0), 20);
  return (
    <AbsoluteFill style={{ paddingBottom: 120 }}>
      <Unpacked start={start} />
      <Phase from={0} to={r(103.1)} style={{ paddingBottom: 120 }}>
        <div style={{ ...column, gap: 70 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark name="deepseek" size={54} delay={r(96.3)} />
            <Kicker delay={r(96.5)}>DeepSeek's own kernels</Kicker>
          </div>
          <div style={{ ...column, gap: 0 }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                alignItems: "flex-end",
                gap: 22,
                width: 1500,
                paddingBottom: 18,
              }}
            >
              {KERNELS.map((k) => (
                <Chip key={k.name} delay={r(k.t)} size={k.more ? 34 : 46} solid={!k.more} accent={k.more ? C.teal : C.neon}>
                  {k.name}
                </Chip>
              ))}
            </div>
            <div
              style={{
                width: 1560,
                height: 6,
                borderRadius: 3,
                background: `linear-gradient(90deg, transparent, ${C.teal}, transparent)`,
                opacity: shelf,
                scale: `${shelf} 1`,
              }}
            />
          </div>
        </div>
      </Phase>

      <Phase from={r(102.9)} to={r(111.87)} style={{ paddingBottom: 120 }}>
        <div style={{ ...column, gap: 60 }}>
          <Kicker delay={r(103.2)}>Speculative decoding · DSpark</Kicker>
          <DraftVerify
            k={5}
            rounds={[{ accept: 5 }, { accept: 2 }, { accept: 5 }]}
            words={["The", "engine", "drafts", "five", "tokens", "then", "checks", "the", "run", "in", "a", "single", "pass"]}
            draftLabel="draft · up to 5"
            verifyLabel="verify"
            outputLabel="output"
            chip={140}
            at={r(105.0)}
            every={64}
            draftColor={C.teal}
            delay={r(103.4)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The CPU plans batch n+1 while the GPU is still running batch n. */
export const AsyncSchedule: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 120 }}>
      <Unpacked start={start} />
      <div style={{ ...column, gap: 60 }}>
        <Kicker delay={r(112.0)}>Async scheduling · on by default</Kicker>
        <ScheduleLanes
          span={12}
          width={1560}
          laneHeight={96}
          lanes={[
            {
              label: "CPU",
              sub: "plans the next batch",
              accent: C.teal,
              spans: [
                { from: 1.0, to: 3.6, label: "plan 2", at: r(113.0) },
                { from: 5.0, to: 7.6, label: "plan 3", at: r(114.5) },
                { from: 9.0, to: 11.6, label: "plan 4", at: r(115.9) },
              ],
            },
            {
              label: "GPU",
              sub: "runs the current one",
              spans: [
                { from: 0, to: 4.4, label: "batch 1", at: r(112.3) },
                { from: 4.5, to: 8.4, label: "batch 2", at: r(113.8) },
                { from: 8.5, to: 12, label: "batch 3", at: r(115.2) },
              ],
            },
          ]}
          overlap={{ from: 1.0, to: 3.6, label: "at the same time", at: r(116.4) }}
          delay={r(112.1)}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Our request in three different batch mixes, and the same output every time. */
const BatchMix: React.FC<{
  rows: { neighbours: number; pos: number; at: number }[];
  outDelay: number;
  verdictAt: number;
}> = ({ rows, outDelay, verdictAt }) => {
  const frame = useCurrentFrame();
  const silhouette = [0.92, 0.7, 0.84, 0.48];
  const verdict = interpolate(frame, [verdictAt, verdictAt + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
      {rows.map((row, ri) => {
        const e = interpolate(frame, [row.at, row.at + 14], [0, 1], { ...clamp, easing: EASE });
        const out = interpolate(frame, [row.at + outDelay, row.at + outDelay + 14], [0, 1], { ...clamp, easing: EASE });
        const cells = Array.from({ length: row.neighbours + 1 }, (_, i) => i === row.pos);
        return (
          <div key={ri} style={{ display: "flex", alignItems: "center", gap: 36, opacity: e, translate: `${(1 - e) * -24}px 0px` }}>
            <div style={{ width: 150, fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
              batch {ri + 1}
            </div>
            <div
              style={{
                width: 720,
                height: 96,
                borderRadius: 16,
                border: `2px solid ${C.panel}`,
                background: "rgba(42,50,58,0.45)",
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "0 16px",
              }}
            >
              {cells.map((ours, i) => (
                <div
                  key={i}
                  style={{
                    width: ours ? 150 : 74,
                    height: 62,
                    borderRadius: 10,
                    border: `2px solid ${ours ? C.neon : `${C.gray}66`}`,
                    background: ours ? `${C.neon}26` : "rgba(160,170,178,0.08)",
                    boxShadow: ours ? glow(C.neon, 0.7) : undefined,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.bold,
                    fontSize: 24,
                    color: C.white,
                  }}
                >
                  {ours ? "yours" : null}
                </div>
              ))}
            </div>
            <Icon name="link" size={34} color={C.gray} style={{ opacity: out }} />
            <div
              style={{
                width: 260,
                height: 96,
                borderRadius: 14,
                border: `2px solid ${C.neon}88`,
                padding: "14px 18px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                opacity: out,
              }}
            >
              {silhouette.map((w, i) => (
                <div key={i} style={{ height: 8, width: `${w * 100}%`, borderRadius: 4, background: C.neon, opacity: 0.85 }} />
              ))}
            </div>
            <Icon name="check" size={46} color={C.neon} strokeWidth={2.6} style={{ opacity: verdict }} />
          </div>
        );
      })}
    </div>
  );
};

/** Batch invariance, then deterministic sampling; both badged NVIDIA-only. */
export const Determinism: SceneComponent = ({ start }) => {
  const r = rel(start);
  const nv = useEnter(r(132.79), 14);
  const flask = useEnter(r(118.6), 12);
  return (
    <AbsoluteFill style={{ paddingBottom: 120 }}>
      <Unpacked start={start} />
      <Phase from={0} to={r(126.9)} style={{ paddingBottom: 120 }}>
        <div style={{ ...column, gap: 50 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Icon name="flask" size={40} color={C.neon} style={{ opacity: flask }} />
            <Kicker delay={r(118.6)}>Batch-invariant inference</Kicker>
          </div>
          <BatchMix
            rows={[
              { neighbours: 3, pos: 1, at: r(121.2) },
              { neighbours: 5, pos: 4, at: r(122.2) },
              { neighbours: 1, pos: 0, at: r(123.2) },
            ]}
            outDelay={16}
            verdictAt={r(124.6)}
          />
        </div>
      </Phase>

      <Phase from={r(126.7)} to={r(134.93)} style={{ paddingBottom: 120 }}>
        <div style={{ ...column, gap: 46 }}>
          <Kicker delay={r(126.9)}>Deterministic sampling</Kicker>
          <RepeatRuns
            input={
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {["input tokens", "settings", "seed"].map((s, i) => (
                  <Chip key={s} delay={r(129.3) + i * 18} size={24}>
                    {s}
                  </Chip>
                ))}
              </div>
            }
            inputLabel="same"
            engine="DeepInfer"
            engineIcon="cpu"
            runs={3}
            shapes={[
              [
                [0, 0.9],
                [0, 0.72],
                [1, 0.6],
                [1, 0.82],
                [0, 0.46],
              ],
            ]}
            runAt={r(131.0)}
            runEvery={10}
            verdict="same output"
            verdictAt={r(132.0)}
            width={1100}
            delay={r(127.2)}
          />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "10px 26px",
              borderRadius: 999,
              border: `2px solid ${C.gray}66`,
              opacity: nv,
              translate: `0px ${(1 - nv) * 12}px`,
            }}
          >
            <Mark name="nvidia" size={44} delay={r(132.79)} />
            <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.white, textTransform: "uppercase" }}>
              both: NVIDIA only
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A JSON schema whose slots only accept what their type allows. */
const SchemaFill: React.FC<{ at: number; every: number }> = ({ at, every }) => {
  const frame = useCurrentFrame();
  const fields = [
    { key: "model", type: "string", value: '"V4.1-Flash"' },
    { key: "gpus", type: "integer", value: "4" },
    { key: "ready", type: "boolean", value: "true", reject: '"maybe"' },
  ];
  const line: React.CSSProperties = { fontFamily: F.mono, fontSize: 38, color: C.gray, height: 70, display: "flex", alignItems: "center" };
  return (
    <div
      style={{
        width: 860,
        padding: "34px 44px",
        borderRadius: 20,
        background: "rgba(13,18,24,0.92)",
        border: `2px solid ${C.panel}`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
      }}
    >
      <div style={line}>{"{"}</div>
      {fields.map((f, i) => {
        const fillAt = at + i * every + (f.reject ? 24 : 0);
        const fill = interpolate(frame, [fillAt, fillAt + 10], [0, 1], { ...clamp, easing: EASE });
        const rejectAt = at + i * every;
        const rej = f.reject
          ? interpolate(frame, [rejectAt, rejectAt + 6, fillAt - 6, fillAt], [0, 1, 1, 0], clamp)
          : 0;
        const strike = f.reject ? interpolate(frame, [rejectAt + 8, rejectAt + 14], [0, 1], clamp) : 0;
        return (
          <div key={f.key} style={{ ...line, paddingLeft: 44, gap: 18 }}>
            <span style={{ color: C.white }}>{`"${f.key}":`}</span>
            <div
              style={{
                position: "relative",
                minWidth: 300,
                height: 56,
                borderRadius: 10,
                border: fill > 0.5 ? `2px solid ${C.neon}` : `2px dashed ${C.gray}88`,
                boxShadow: fill > 0.5 ? glow(C.neon, 0.5) : undefined,
                display: "flex",
                alignItems: "center",
                padding: "0 16px",
              }}
            >
              <span style={{ position: "absolute", left: 16, fontSize: 24, color: C.gray, opacity: (1 - fill) * (1 - rej) }}>
                {f.type}
              </span>
              {f.reject ? (
                <span style={{ position: "absolute", left: 16, color: C.danger, opacity: rej }}>
                  {f.reject}
                  <span
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: "50%",
                      height: 3,
                      background: C.danger,
                      transformOrigin: "left center",
                      scale: `${strike} 1`,
                    }}
                  />
                </span>
              ) : null}
              <span style={{ color: C.neon, opacity: fill }}>{f.value}</span>
            </div>
          </div>
        );
      })}
      <div style={line}>{"}"}</div>
    </div>
  );
};

/** Structured outputs, then the whole box at once — and the three empty bays around it. */
export const StructuredOutputs: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(140.7)} style={{ paddingBottom: 120 }}>
        <Unpacked start={start} />
        <div style={{ ...column, gap: 50 }}>
          <Kicker delay={r(135.1)}>Structured outputs</Kicker>
          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <SchemaFill at={r(136.0)} every={30} />
            <div style={{ display: "flex", flexDirection: "column", gap: 24, alignItems: "flex-start" }}>
              <Chip delay={r(137.5)} size={34}>
                regex
              </Chip>
              <Chip delay={r(138.3)} size={34}>
                JSON schema
              </Chip>
              <Chip delay={r(139.3)} size={34}>
                EBNF grammar
              </Chip>
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(140.4)} to={r(145.85)}>
        <ModuleBay
          width={1440}
          height={680}
          label="inference service"
          core={{ label: "DeepInfer", sub: "engine" }}
          coreContent={<UnpackedAll at={r(140.8)} />}
          bays={PIECES.map((p, i) => ({
            label: p.label,
            sub: p.sub,
            icon: p.icon,
            side: p.side,
            empty: true,
            at: r(141.0) + i * 5,
          }))}
          alertAt={r(142.3)}
          delay={r(140.5)}
        />
      </Phase>
    </AbsoluteFill>
  );
};
