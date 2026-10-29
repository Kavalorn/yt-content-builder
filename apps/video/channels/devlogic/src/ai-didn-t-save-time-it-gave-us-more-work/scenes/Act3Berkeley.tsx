import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { LevelGauges } from "../../shared/LevelGauges";
import { LoopRing } from "../../shared/LoopRing";
import { PeopleGrid, PersonGlyph } from "../../shared/PeopleGrid";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { StageRail } from "../../shared/StageRail";
import { ToggleRow } from "../../shared/ToggleRow";
import { C, F, glow, textGlow } from "../../shared/theme";
import { BrandMark, type MarkName, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

/**
 * "Just one engineer?" — one glyph alone, then the answer: the Haas team,
 * who they are, and the company they sat inside drawn at its real size, two
 * hundred people with two observers among them.
 */
export const OneEngineer: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(172.54);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 30 }}>
          <div style={{ ...rise(frame, r(169.6)) }}>
            <PersonGlyph size={300} color={C.neon} fill={0.25} />
          </div>
          <div style={{ fontFamily: F.display, fontSize: 96, color: C.white, ...rise(frame, r(170.6)) }}>
            just one<span style={{ color: C.neon }}>?</span>
          </div>
        </AbsoluteFill>
      </Phase>
      <Phase from={split} to={r(187.52)}>
        <Stage>
          <div style={{ position: "absolute", left: 160, top: 150, display: "flex", alignItems: "center", gap: 28, ...rise(frame, split + 2) }}>
            <BrandMark name="haas" size={110} delay={split + 2} />
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 54, color: C.white }}>UC Berkeley Haas</div>
              <Tag size={22} color={C.neon} style={{ marginTop: 6 }}>
                School of Business
              </Tag>
            </div>
          </div>

          {[
            { name: "Xingqi Maggie Ye", role: "doctoral researcher", at: r(176.3) },
            { name: "Aruna Ranganathan", role: "associate professor", at: r(178.6) },
          ].map((p, i) => (
            <div
              key={p.name}
              style={{
                position: "absolute",
                left: 160,
                top: 360 + i * 160,
                width: 640,
                height: 132,
                borderRadius: 18,
                background: C.panel,
                border: `1.5px solid ${C.teal}`,
                display: "flex",
                alignItems: "center",
                gap: 26,
                padding: "0 30px",
                ...rise(frame, p.at),
              }}
            >
              <PersonGlyph size={70} color={C.neon} fill={0.3} />
              <div>
                <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{p.name}</div>
                <Tag size={19} style={{ marginTop: 6 }}>
                  {p.role}
                </Tag>
              </div>
            </div>
          ))}

          <div style={{ position: "absolute", left: 160, top: 720, display: "flex", gap: 60 }}>
            {[
              { v: "8 months", s: "embedded", at: r(180.6) },
              { v: "40+", s: "interviews", at: r(185.0) },
            ].map((s) => (
              <div key={s.v} style={rise(frame, s.at)}>
                <div style={{ fontFamily: F.display, fontSize: 84, color: C.neon, textShadow: textGlow(C.neon, 0.6), lineHeight: 1 }}>{s.v}</div>
                <Tag size={20} style={{ marginTop: 10 }}>
                  {s.s}
                </Tag>
              </div>
            ))}
          </div>

          <div style={{ position: "absolute", left: 900, top: 300, ...rise(frame, r(181.8)) }}>
            <Tag size={22} style={{ marginBottom: 22 }}>
              one US tech company · ~200 people
            </Tag>
            <PeopleGrid
              cols={25}
              rows={8}
              cell={30}
              gap={7}
              sweep={30}
              legend={false}
              delay={r(181.8)}
              groups={[{ count: 2, color: C.neon, fill: 0.9, at: r(182.6) }]}
            />
          </div>
          <Tag size={18} style={{ position: "absolute", right: 120, bottom: 110, ...rise(frame, r(184.6)) }}>
            Harvard Business Review · Feb 2026
          </Tag>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * No mandate, and the three measures moving anyway. The switch is off and
 * stays off for the whole scene — that is the point — while pace, scope and
 * hours each climb on the clause that names them.
 */
export const NoMandate: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Stage>
        <ToggleRow
          label="AI use required"
          sub="company policy"
          icon="file"
          on={false}
          width={1100}
          delay={r(187.7)}
          style={{ position: "absolute", left: 410, top: 150 }}
        />
        <LevelGauges
          gauges={[
            { label: "pace", icon: "bolt" },
            { label: "range of tasks", icon: "layers" },
            { label: "hours", icon: "clock" },
          ]}
          states={[
            [0.3, 0.3, 0.3],
            [0.82, 0.3, 0.3],
            [0.82, 0.76, 0.3],
            [0.82, 0.76, 0.88],
          ]}
          at={[r(191.2), r(192.7), r(194.6)]}
          width={1100}
          height={500}
          delay={r(190.3)}
          style={{ position: "absolute", left: 410, top: 360 }}
        />
        <div style={{ position: "absolute", left: 0, right: 0, top: 920, display: "flex", justifyContent: "center", ...rise(frame, r(196.8)) }}>
          <Pill color={C.gray} size={24}>
            <Icon name="user" size={26} color={C.gray} />
            nobody asked
          </Pill>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const WAYS = [{ label: "wider job" }, { label: "no pauses" }, { label: "parallel threads" }];

const Ways: React.FC<{ active: number; delay: number }> = ({ active, delay }) => (
  <div style={{ position: "absolute", left: 260, top: 130 }}>
    <StageRail stages={WAYS} active={active} done={Array.from({ length: active }, (_, i) => i)} width={1400} delay={delay} stagger={4} size={30} />
  </div>
);

type Chip = { label: string; from: [number, number]; to: [number, number]; at: number; dashed?: boolean };

/**
 * Way one, the job widening: the "your job" box stretches, and tasks that
 * sat in the designer's and the PM's boxes — plus dashed ones that were
 * nobody's — hop inside it.
 */
export const WiderJob: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const widen = ramp(frame, r(202.4), 26);
  const boxW = 440 + widen * 640;
  const boxL = 960 - boxW / 2;
  const t0 = r(203.6);
  const chips: Chip[] = [
    { label: "mockup", from: [150, 540], to: [690, 560], at: t0 },
    { label: "UI copy", from: [150, 640], to: [690, 660], at: t0 + 8 },
    { label: "spec", from: [1560, 540], to: [1010, 560], at: t0 + 16 },
    { label: "data pull", from: [1560, 640], to: [1010, 660], at: t0 + 24 },
    { label: "internal tool", from: [700, 900], to: [690, 760], at: r(206.0), dashed: true },
    { label: "prototype", from: [1060, 900], to: [1010, 760], at: r(206.4), dashed: true },
  ];

  return (
    <AbsoluteFill>
      <Stage>
        <Ways active={0} delay={r(199.3)} />
        {[
          { label: "designer", left: 110 },
          { label: "PM", left: 1520 },
        ].map((b) => (
          <div
            key={b.label}
            style={{
              position: "absolute",
              left: b.left,
              top: 420,
              width: 290,
              height: 360,
              borderRadius: 20,
              border: `1.5px solid ${C.gray}55`,
              ...rise(frame, r(200.0)),
            }}
          >
            <Tag size={20} style={{ position: "absolute", left: 22, top: 20 }}>
              {b.label}
            </Tag>
          </div>
        ))}

        <div
          style={{
            position: "absolute",
            left: boxL,
            top: 400,
            width: boxW,
            height: 440,
            borderRadius: 24,
            border: `2.5px solid ${C.neon}`,
            background: `${C.neon}0D`,
            boxShadow: glow(C.neon, 0.6 + widen * 0.6),
            ...rise(frame, r(199.8)),
          }}
        >
          <Tag size={22} color={C.neon} style={{ position: "absolute", left: 26, top: 22 }}>
            your job
          </Tag>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 470, display: "flex", justifyContent: "center", gap: 18, ...rise(frame, r(200.2)) }}>
          {["feature", "bug fix"].map((l) => (
            <div key={l} style={{ padding: "14px 26px", borderRadius: 12, background: C.panel, border: `1.5px solid ${C.teal}`, fontFamily: F.mono, fontSize: 26, color: C.white }}>
              {l}
            </div>
          ))}
        </div>

        {chips.map((c) => {
          const m = ramp(frame, c.at, 18);
          const x = interpolate(m, [0, 1], [c.from[0], c.to[0]]);
          const y = interpolate(m, [0, 1], [c.from[1], c.to[1]]);
          const seen = c.dashed ? ramp(frame, c.at - 10, 10) : ramp(frame, r(200.4), 12);
          return (
            <div
              key={c.label}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: 220,
                padding: "12px 0",
                textAlign: "center",
                borderRadius: 12,
                background: m > 0.9 ? C.panel : C.bgDeep,
                border: `1.5px ${c.dashed ? "dashed" : "solid"} ${m > 0.9 ? C.neon : `${C.gray}88`}`,
                fontFamily: F.mono,
                fontSize: 24,
                color: m > 0.9 ? C.white : C.gray,
                opacity: seen,
              }}
            >
              {c.label}
            </div>
          );
        })}
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * Way two, the pauses dissolving: a day with its lunch, the slot before a
 * meeting and the evening left open as dashed gaps — then one prompt lands
 * in each, and each prompt starts a run on the agent lane underneath.
 */
export const PausesGone: SceneComponent = ({ start }) => {
  const r = rel(start);
  const prompts = [
    { h: 3.2, at: 212.9 },
    { h: 3.6, at: 213.6 },
    { h: 6.15, at: 214.9 },
    { h: 9.6, at: 216.6 },
    { h: 10.5, at: 217.4 },
    { h: 11.3, at: 218.1 },
  ];
  return (
    <AbsoluteFill>
      <Ways active={1} delay={0} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: 80 }}>
        <ScheduleLanes
          span={12}
          ticks={["9:00", "11:00", "13:00", "15:00", "17:00", "19:00", "21:00"]}
          width={1640}
          laneHeight={130}
          labelWidth={250}
          delay={r(209.0)}
          lanes={[
            {
              label: "your day",
              spans: [
                { from: 0, to: 3, label: "work", accent: C.teal },
                { from: 3, to: 4, label: "lunch", ghost: true, at: r(210.4) },
                { from: 4, to: 6, label: "work", accent: C.teal },
                { from: 6, to: 6.5, ghost: true, at: r(210.8) },
                { from: 6.5, to: 7.5, label: "meeting", accent: C.gray },
                { from: 7.5, to: 9, label: "work", accent: C.teal },
                { from: 9, to: 12, label: "evening", ghost: true, at: r(211.2) },
                ...prompts.map((p) => ({ from: p.h, to: p.h + 0.12, accent: C.neon, at: r(p.at) })),
              ],
            },
            {
              label: "agent runs",
              sub: "one prompt each",
              accent: C.neon,
              spans: prompts.map((p) => ({ from: p.h, to: Math.min(12, p.h + 0.9), accent: C.neon, at: r(p.at) + 6 })),
            },
          ]}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * Way three, many threads at once: the person's own lane is code review and
 * meetings, and agent lanes run underneath the whole time. The overlap band
 * marks the stretch where all of them are live together.
 */
export const ParallelThreads: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Ways active={2} delay={0} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: 100 }}>
        <ScheduleLanes
          span={8}
          ticks={["14:00", "15:00", "16:00", "17:00", "18:00"]}
          width={1640}
          laneHeight={96}
          labelWidth={250}
          delay={r(220.3)}
          stagger={6}
          overlap={{ from: 3.6, to: 5.4, label: "all at once", at: r(226.4), lanes: [0, 1, 2, 3] }}
          lanes={[
            {
              label: "you",
              spans: [
                { from: 0, to: 3.2, label: "code review", accent: C.white, at: r(221.4) },
                { from: 3.6, to: 5.4, label: "meeting", accent: C.gray, at: r(222.4) },
                { from: 5.8, to: 8, label: "code review", accent: C.white, at: r(222.8) },
              ],
            },
            { label: "agent 1", accent: C.neon, spans: [{ from: 0.4, to: 7.4, label: "background", accent: C.neon, at: r(221.0) }] },
            { label: "agent 2", accent: C.neon, spans: [{ from: 1.6, to: 6.2, accent: C.neon, at: r(226.0) }] },
            { label: "agent 3", accent: C.neon, spans: [{ from: 3.0, to: 8, accent: C.neon, at: r(226.3) }] },
          ]}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * The contradiction: the same people, two readings. In the moment the
 * sparkline climbs; over the week three strain signals turn red. Then the
 * ratchet — the "expected" line steps up to wherever the voluntary weeks
 * already reached, and the old level is left as a ghost.
 */
export const Momentum: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(240.98);
  const spark = ramp(frame, r(230.4), 50);
  const pts = [0.1, 0.22, 0.2, 0.38, 0.45, 0.6, 0.66, 0.82, 0.9];
  const W = 620;
  const H = 260;
  const path = pts
    .map((v, i) => `${i === 0 ? "M" : "L"} ${(i / (pts.length - 1)) * W} ${H - v * H}`)
    .join(" ");

  const weeks = [0.42, 0.5, 0.6, 0.68, 0.72, 0.74];
  const step = ramp(frame, r(243.0), 16);
  const stdLevel = interpolate(step, [0, 1], [0.42, 0.72]);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          <div style={{ position: "absolute", left: 140, top: 200, width: 760, height: 640, borderRadius: 24, background: `${C.panel}AA`, border: `1.5px solid ${C.neon}`, padding: 50, ...rise(frame, r(229.7)) }}>
            <Tag size={22} color={C.neon}>
              in the moment
            </Tag>
            <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white, marginTop: 14 }}>momentum</div>
            <svg width={W} height={H + 20} style={{ marginTop: 60, overflow: "visible" }}>
              <path d={path} fill="none" stroke={C.neon} strokeWidth={6} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - spark} style={{ filter: `drop-shadow(0 0 10px ${C.neon})` }} />
            </svg>
          </div>
          <div style={{ position: "absolute", left: 1020, top: 200, width: 760, height: 640, borderRadius: 24, background: `${C.panel}AA`, border: `1.5px solid ${C.danger}`, padding: 50, ...rise(frame, r(235.0)) }}>
            <Tag size={22} color={C.danger}>
              the whole week
            </Tag>
            <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white, marginTop: 14 }}>strain</div>
            <div style={{ marginTop: 56, display: "flex", flexDirection: "column", gap: 40 }}>
              {[
                { l: "busier", up: true, at: r(237.2) },
                { l: "stretched", up: true, at: r(237.9) },
                { l: "switching off", up: false, at: r(238.7) },
              ].map((s) => (
                <div key={s.l} style={{ display: "flex", alignItems: "center", gap: 24, ...rise(frame, s.at) }}>
                  <div style={{ fontFamily: F.display, fontSize: 52, color: C.danger, width: 50 }}>{s.up ? "↑" : "↓"}</div>
                  <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </Stage>
      </Phase>

      <Phase from={split} to={r(245.5)}>
        <Stage>
          {weeks.map((w, i) => {
            const g = ramp(frame, split + 2 + i * 4, 16);
            const vol = w > 0.55;
            return (
              <div key={i} style={{ position: "absolute", left: 360 + i * 210, top: 0, width: 150, height: 1080 }}>
                <div
                  style={{
                    position: "absolute",
                    top: 840 - w * 600,
                    width: 150,
                    height: w * 600,
                    borderRadius: "12px 12px 0 0",
                    background: vol ? C.neon : C.teal,
                    opacity: vol ? 0.85 : 0.6,
                    scale: `1 ${g}`,
                    transformOrigin: "bottom center",
                  }}
                />
                <Tag size={18} style={{ position: "absolute", top: 862, width: 150, textAlign: "center" }}>
                  week {i + 1}
                </Tag>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: 300, width: 1340, top: 840 - 0.42 * 600, borderTop: `2px dashed ${C.gray}`, opacity: 0.5 * step }} />
          <div style={{ position: "absolute", left: 300, width: 1340, top: 840 - stdLevel * 600, height: 4, background: C.white, boxShadow: glow(C.white, 0.6), opacity: ramp(frame, split + 4, 12) }} />
          <div style={{ position: "absolute", left: 1660, top: 840 - stdLevel * 600 - 22, opacity: ramp(frame, split + 4, 12) }}>
            <Tag size={22} color={C.white}>
              {step > 0.5 ? "new standard" : "expected"}
            </Tag>
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

const LOOP_MARKS: MarkName[] = ["haas", "bcg", "harvard", "multitudes", "metr", "github"];

/**
 * The loop every study in the film is a version of, drawn as a ring with no
 * first stage. The pulse speeds up every lap; the six sources sit inside it.
 */
export const TheLoop: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <LoopRing
        radius={340}
        nodeWidth={420}
        nodes={[
          { label: "more capability", icon: "sparkle", at: r(245.7) },
          { label: "more output", icon: "layers", at: r(247.2) },
          { label: "higher expectations", icon: "target", at: r(248.9) },
        ]}
        returnLabel="push for more"
        spinAt={r(250.6)}
        speed={0.3}
        accel={0.25}
        centerAt={r(252.6)}
        center={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 70px)", gap: 18 }}>
              {LOOP_MARKS.map((m, i) => (
                <BrandMark key={m} name={m} size={64} delay={r(252.6) + i * 3} />
              ))}
            </div>
            <Tag size={20} color={C.neon}>
              every study
            </Tag>
          </div>
        }
      />
    </AbsoluteFill>
  );
};
