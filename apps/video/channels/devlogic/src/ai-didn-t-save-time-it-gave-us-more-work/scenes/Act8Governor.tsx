import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CostSheet } from "../../shared/CostSheet";
import { Icon } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Phase } from "../../shared/Scene";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { C, F, glow, textGlow } from "../../shared/theme";
import { BrandMark, type MarkName, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const MARKS: MarkName[] = ["haas", "bcg", "harvard", "multitudes", "metr", "github"];

/** Battery-style meter: `level` 0…1, red under a third. */
const Meter: React.FC<{ level: number; width?: number; color?: string }> = ({ level, width = 160, color }) => {
  const c = color ?? (level < 0.34 ? C.danger : C.neon);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <div style={{ width, height: width * 0.36, borderRadius: 8, border: `2.5px solid ${c}`, padding: 5 }}>
        <div style={{ width: `${level * 100}%`, height: "100%", borderRadius: 4, background: c, boxShadow: glow(c, 0.5) }} />
      </div>
      <div style={{ width: 8, height: width * 0.16, borderRadius: 2, background: c }} />
    </div>
  );
};

/**
 * Every study ends drained: six marks with their batteries running down.
 * Then the person with the cleanest answer, and their own paradox as two
 * meters — record output, empty tank.
 */
export const FasterButTired: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(603.07);
  const drain = interpolate(frame, [r(599.2), r(602.4)], [0.9, 0.15], clamp);
  const out = ramp(frame, r(613.4), 26);
  const tank = interpolate(frame, [r(616.0), r(618.6)], [0.9, 0.08], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          <div style={{ position: "absolute", left: 0, right: 0, top: 200, display: "flex", justifyContent: "center", alignItems: "center", gap: 20, ...rise(frame, r(597.7)) }}>
            <Icon name="bolt" size={50} color={C.neon} />
            <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>each task: faster</div>
          </div>
          <div style={{ position: "absolute", left: 160, right: 160, top: 420, display: "flex", justifyContent: "space-between" }}>
            {MARKS.map((m, i) => (
              <div key={m} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
                <BrandMark name={m} size={110} delay={r(598.6) + i * 4} />
                <div style={rise(frame, r(598.6) + i * 4)}>
                  <Meter level={drain} width={170} />
                </div>
              </div>
            ))}
          </div>
        </Stage>
      </Phase>
      <Phase from={split} to={r(619.23)}>
        <Stage>
          <div style={{ position: "absolute", left: 140, top: 260, width: 780, borderRadius: 24, background: `${C.panel}CC`, border: `1.5px solid ${C.neon}`, padding: "46px 50px", ...rise(frame, split + 4) }}>
            <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
              <div style={{ width: 140, height: 140, borderRadius: 70, background: C.bgDeep, border: `2px solid ${C.neon}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <PersonGlyph size={96} color={C.neon} fill={0.3} />
              </div>
              <div style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>Siddhant Khare</div>
            </div>
            <div style={{ marginTop: 44, display: "flex", flexDirection: "column", gap: 26 }}>
              {[
                { icon: "server" as const, l: "builds AI agent infrastructure", s: "Ona", at: r(606.2) },
                { icon: "lock" as const, l: "core maintainer", s: "OpenFGA · authorization", at: r(608.6) },
              ].map((x) => (
                <div key={x.l} style={{ display: "flex", alignItems: "center", gap: 22, ...rise(frame, x.at) }}>
                  <Icon name={x.icon} size={44} color={C.neon} />
                  <div>
                    <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{x.l}</div>
                    <Tag size={18} style={{ marginTop: 4 }}>
                      {x.s}
                    </Tag>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ position: "absolute", left: 1040, top: 270, width: 740, ...rise(frame, r(613.2)) }}>
            <Tag size={20}>last quarter</Tag>
            <div style={{ marginTop: 40 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>code shipped</div>
                <Pill color={C.neon} size={20}>
                  career record
                </Pill>
              </div>
              <div style={{ marginTop: 18, height: 50, borderRadius: 12, background: C.panel }}>
                <div style={{ height: "100%", width: "100%", borderRadius: 12, background: C.neon, boxShadow: glow(C.neon, 0.9), scale: `${out} 1`, transformOrigin: "left center" }} />
              </div>
            </div>
            <div style={{ marginTop: 70, ...rise(frame, r(615.8)) }}>
              <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>energy</div>
              <div style={{ marginTop: 18 }}>
                <Meter level={tank} width={480} />
              </div>
            </div>
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Fast per task, expensive per day. First the honest speed-up, 3 hours to
 * 45 minutes. Then the same working day twice: one deep block before, six
 * one-hour problems now — with the switches between them lit red, and the
 * person's energy stepping down at each switch while the AI's line stays
 * flat.
 */
export const SixProblems: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(624.61);
  const X0 = 400;
  const W = 1360;
  const hx = (h: number) => X0 + (h / 8) * W;
  const blocks = [0, 1.35, 2.7, 4.05, 5.4, 6.75];
  const switchOn = ramp(frame, r(632.6), 14);
  const tired = ramp(frame, r(638.3), 10);

  // Energy after each problem: steps down at every switch.
  const levels = [0.92, 0.78, 0.63, 0.5, 0.36, 0.22];
  const eY = (v: number) => 900 - v * 150;
  const energyPath = blocks
    .map((b, i) => `${i === 0 ? "M" : "L"} ${hx(b)} ${eY(levels[i])} L ${hx(b + 1.1)} ${eY(levels[i])}`)
    .join(" ");

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <SpeedupBars
            width={1500}
            rowHeight={190}
            labelWidth={330}
            beforeName="before AI"
            afterName="with AI"
            beforeColor={C.gray}
            afterColor={C.neon}
            delay={r(619.4)}
            rows={[
              {
                label: "one piece of work",
                before: 180,
                after: 45,
                beforeLabel: "3 h",
                afterLabel: "45 min",
                factor: "4×",
                at: r(619.5),
                collapseAt: r(622.6),
                focus: true,
              },
            ]}
          />
        </AbsoluteFill>
      </Phase>
      <Phase from={split} to={r(642.25)}>
        <Stage>
          {[
            { label: "before", y: 260, at: split + 2 },
            { label: "now", y: 520, at: r(626.0) },
          ].map((l) => (
            <div key={l.label} style={{ position: "absolute", left: 160, top: l.y + 30, fontFamily: F.bold, fontSize: 40, color: C.white, ...rise(frame, l.at) }}>
              {l.label}
            </div>
          ))}
          <div style={{ position: "absolute", left: hx(0), width: hx(8) - hx(0), top: 260, height: 120, borderRadius: 16, background: `${C.teal}55`, border: `2px solid ${C.teal}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.bold, fontSize: 38, color: C.white, ...rise(frame, split + 4) }}>
            one design problem
          </div>
          {blocks.map((b, i) => {
            const e = ramp(frame, r(626.2) + i * 6, 12);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: hx(b),
                  width: hx(b + 1.1) - hx(b),
                  top: 520,
                  height: 120,
                  borderRadius: 14,
                  background: `${C.neon}2A`,
                  border: `2px solid ${C.neon}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.display,
                  fontSize: 44,
                  color: C.white,
                  opacity: e,
                  scale: `${e} 1`,
                  transformOrigin: "left center",
                }}
              >
                {i + 1}
              </div>
            );
          })}
          {blocks.slice(1).map((b) => (
            <div
              key={b}
              style={{
                position: "absolute",
                left: hx(b) - (hx(0.25) - hx(0)) + 4,
                width: hx(0.25) - hx(0) - 8,
                top: 500,
                height: 160,
                borderRadius: 8,
                background: `repeating-linear-gradient(135deg, ${C.danger}AA 0 6px, transparent 6px 12px)`,
                boxShadow: glow(C.danger, 0.8 * switchOn),
                opacity: switchOn,
                translate: `0px ${(1 - switchOn) * -10}px`,
              }}
            />
          ))}
          <Tag size={20} color={C.danger} style={{ position: "absolute", left: hx(1.1), top: 680, opacity: switchOn }}>
            context switch × 5
          </Tag>

          <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: tired }}>
            <line x1={hx(0)} x2={hx(8)} y1={eY(0.92)} y2={eY(0.92)} stroke={C.neon} strokeWidth={3} strokeDasharray="10 8" />
            <path d={energyPath} fill="none" stroke={C.danger} strokeWidth={5} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 8px ${C.danger})` }} />
          </svg>
          <div style={{ position: "absolute", left: 160, top: eY(0.92) - 22, opacity: tired }}>
            <Tag size={20} color={C.neon}>
              AI
            </Tag>
          </div>
          <div style={{ position: "absolute", left: 160, top: eY(0.45), opacity: tired }}>
            <Tag size={20} color={C.danger}>
              you
            </Tag>
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The thesis as a bill: producing code drops to cheap in place, and the
 * lines it pushes cost onto — coordinating, reviewing, deciding — are
 * billed to the human. Then the job's new shape: a field of small verdicts
 * flipping faster than anyone could weigh them.
 */
export const SecondBill: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(653.81);
  const cells = 200;
  const verdictAt = (i: number) => split + 10 + i * 0.6;
  const decided = Math.max(0, Math.min(cells, Math.floor((frame - split - 10) / 0.6)));
  const strike = ramp(frame, split + 4, 12);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 30 }}>
          <CostSheet
            title="who pays for AI-written code"
            width={1300}
            delay={r(642.6)}
            stagger={8}
            totalLabel="billed to"
            total="the human"
            totalAt={r(650.4)}
            lines={[
              { label: "producing code", price: "expensive", weight: 0.9, accent: C.neon, at: r(645.8), zeroAt: r(646.9), zeroPrice: "cheap" },
              { label: "coordinating", price: "rising", weight: 0.7, accent: C.danger, at: r(647.8) },
              { label: "reviewing", price: "rising", weight: 0.8, accent: C.danger, at: r(648.4) },
              { label: "deciding", price: "rising", weight: 0.75, accent: C.danger, at: r(649.0) },
            ]}
          />
          <Tag size={18} style={rise(frame, r(645.8))}>
            after Siddhant Khare
          </Tag>
        </AbsoluteFill>
      </Phase>
      <Phase from={split} to={r(658.77)}>
        <Stage>
          <div style={{ position: "absolute", left: 0, right: 0, top: 130, display: "flex", justifyContent: "center", alignItems: "center", gap: 40 }}>
            <div style={{ position: "relative", ...rise(frame, split + 2) }}>
              <div style={{ fontFamily: F.bold, fontSize: 50, color: C.gray }}>building</div>
              <div style={{ position: "absolute", left: -8, right: -8, top: "52%", height: 5, background: C.danger, borderRadius: 3, scale: `${strike} 1`, transformOrigin: "left center" }} />
            </div>
            <div style={{ fontFamily: F.display, fontSize: 60, color: C.gray, ...rise(frame, split + 6) }}>→</div>
            <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white, textShadow: textGlow(C.neon, 0.6), ...rise(frame, split + 8) }}>judging</div>
          </div>
          <div style={{ position: "absolute", left: 260, top: 280, width: 1400, display: "grid", gridTemplateColumns: "repeat(25, 48px)", gap: 8 }}>
            {Array.from({ length: cells }).map((_, i) => {
              const at = verdictAt(i);
              const on = frame >= at;
              const ok = Math.sin(i * 3.7) > -0.55;
              return (
                <div
                  key={i}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 8,
                    background: on ? (ok ? `${C.neon}33` : `${C.danger}33`) : C.bgDeep,
                    border: `1.5px solid ${on ? (ok ? C.neon : C.danger) : `${C.gray}33`}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: ramp(frame, split + 2 + (i % 25) * 0.3, 8),
                  }}
                >
                  {on ? <Icon name={ok ? "check" : "cross"} size={28} color={ok ? C.neon : C.danger} strokeWidth={2.4} /> : null}
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 790, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 20, ...rise(frame, split + 12) }}>
            <div style={{ fontFamily: F.display, fontSize: 90, color: C.white }}>{decided}</div>
            <Tag size={22}>verdicts today</Tag>
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

const GOVERNOR = ["typing speed", "thinking speed", "look-up time"];

/**
 * The engine metaphor, drawn: a rev gauge whose needle sat against a
 * governor made of the old human speed limits. The governor parts drop away,
 * the needle climbs, and it only meets the redline — mental endurance — by
 * going through it.
 */
export const Governor: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const cx = 720;
  const cy = 640;
  const R = 340;
  const a0 = -135;
  const sweep = 270;
  const govV = 0.42;
  const redV = 0.8;
  const off = ramp(frame, r(667.6), 16);
  const climb = ramp(frame, r(668.6), 40);
  const past = ramp(frame, r(672.8), 26);
  const idle = Math.sin(frame * 0.5) * 0.01;
  const v = Math.min(1, govV + idle + climb * (redV - 0.02 - govV) + past * 0.15);
  const ang = (x: number) => ((a0 + sweep * x) * Math.PI) / 180;
  const pt = (x: number, rr: number) => [cx + Math.sin(ang(x)) * rr, cy - Math.cos(ang(x)) * rr];
  const arc = (x0: number, x1: number, rr: number) => {
    const [sx, sy] = pt(x0, rr);
    const [ex, ey] = pt(x1, rr);
    return `M ${sx} ${sy} A ${rr} ${rr} 0 ${(x1 - x0) * sweep > 180 ? 1 : 0} 1 ${ex} ${ey}`;
  };
  const [nx, ny] = pt(v, R - 50);
  const [gx1, gy1] = pt(govV + 0.02, R + 26);
  const [gx2, gy2] = pt(govV + 0.02, R - 70);
  const over = v > redV;

  return (
    <AbsoluteFill>
      <Stage>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, ...rise(frame, r(659.0), 20) }}>
          <path d={arc(0, 1, R)} fill="none" stroke={C.panel} strokeWidth={34} strokeLinecap="round" />
          <path d={arc(0, redV, R)} fill="none" stroke={C.teal} strokeWidth={34} strokeOpacity={0.5} />
          <path d={arc(redV, 1, R)} fill="none" stroke={C.danger} strokeWidth={34} style={{ filter: `drop-shadow(0 0 10px ${C.danger})` }} />
          {Array.from({ length: 11 }).map((_, i) => {
            const [x1, y1] = pt(i / 10, R - 34);
            const [x2, y2] = pt(i / 10, R - 62);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.white} strokeOpacity={0.6} strokeWidth={4} />;
          })}
          <g opacity={1 - off}>
            <line x1={gx1} y1={gy1} x2={gx2} y2={gy2} stroke={C.neon} strokeWidth={10} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${C.neon})` }} />
          </g>
          <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={over ? C.danger : C.white} strokeWidth={10} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={30} fill={C.bgDeep} stroke={over ? C.danger : C.white} strokeWidth={6} />
        </svg>
        {(() => {
          const [lx, ly] = pt(0.9, R + 80);
          return (
            <div style={{ position: "absolute", left: lx - 40, top: ly - 50, width: 300, opacity: ramp(frame, r(669.9), 14) }}>
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.danger }}>your endurance</div>
            </div>
          );
        })()}
        <div style={{ position: "absolute", left: cx - 200, width: 400, top: cy + 120, textAlign: "center", fontFamily: F.display, fontSize: 60, color: over ? C.danger : C.white, ...rise(frame, r(659.4)) }}>
          output
        </div>

        <div style={{ position: "absolute", left: 1260, top: 300, width: 520, ...rise(frame, r(660.0)) }}>
          <Tag size={22} color={C.neon}>
            governor
          </Tag>
          <div style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 22 }}>
            {GOVERNOR.map((g, i) => {
              const fall = ramp(frame, r(667.6) + i * 4, 18);
              return (
                <div
                  key={g}
                  style={{
                    padding: "24px 30px",
                    borderRadius: 16,
                    background: C.bgDeep,
                    border: `2px solid ${C.neon}`,
                    boxShadow: glow(C.neon, 0.5),
                    fontFamily: F.bold,
                    fontSize: 36,
                    color: C.white,
                    opacity: ramp(frame, r(661.0) + i * 12, 12) * (1 - fall),
                    translate: `0px ${fall * 220}px`,
                    rotate: `${fall * (i % 2 === 0 ? 8 : -8)}deg`,
                  }}
                >
                  {g}
                </div>
              );
            })}
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * Late 2025: reviews turning into rubber stamps — PR after PR getting the
 * same approval slammed on it, each one sooner than the last.
 */
export const RubberStamps: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const prs = 10;
  // Each gap shorter than the last: 12, 11, 10… frames.
  const stampAt = (i: number) => r(677.6) + Math.round(i * (12 - i * 0.7));

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 0, right: 0, top: 140, display: "flex", justifyContent: "center", ...rise(frame, r(676.5)) }}>
          <Pill color={C.danger} size={26}>
            late 2025 · burnout
          </Pill>
        </div>
        <div style={{ position: "absolute", left: 170, top: 300, display: "grid", gridTemplateColumns: "repeat(5, 300px)", gap: 30 }}>
          {Array.from({ length: prs }).map((_, i) => {
            const at = stampAt(i);
            const s = ramp(frame, at, 5);
            return (
              <div key={i} style={{ position: "relative", height: 260, borderRadius: 16, background: C.panel, border: `1.5px solid ${C.teal}`, padding: 24, ...rise(frame, r(676.6) + i * 2) }}>
                <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>PR #{1204 + i * 3}</div>
                <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 14 }}>
                  {[0.9, 0.6, 0.8, 0.5].map((w, k) => (
                    <div key={k} style={{ width: `${w * 100}%`, height: 10, borderRadius: 5, background: C.gray, opacity: 0.5 }} />
                  ))}
                </div>
                <div
                  style={{
                    position: "absolute",
                    left: 40,
                    top: 100,
                    padding: "8px 18px",
                    borderRadius: 10,
                    border: `4px solid ${C.neon}`,
                    background: `${C.bgDeep}CC`,
                    fontFamily: F.display,
                    fontSize: 40,
                    color: C.neon,
                    rotate: `${-10 + (i % 3) * 4}deg`,
                    opacity: s,
                    translate: `0px ${(1 - s) * -30}px`,
                  }}
                >
                  APPROVED
                </div>
              </div>
            );
          })}
        </div>
      </Stage>
    </AbsoluteFill>
  );
};
