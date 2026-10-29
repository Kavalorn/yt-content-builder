import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { ToggleRow } from "../../shared/ToggleRow";
import { C, F, glow, textGlow } from "../../shared/theme";
import { BrandMark, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { SourceRow } from "../components/SourceRow";
import { ToolChart } from "../components/ToolChart";
import { WorkStack } from "../components/WorkStack";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const card: React.CSSProperties = {
  position: "absolute",
  borderRadius: 24,
  background: `${C.panel}CC`,
  border: `1.5px solid ${C.neon}`,
  padding: "40px 46px",
};

/**
 * Keep the tool, rebuild the limits. The AI switch stays on; Khare's first
 * two rules arrive as instruments — a 30-minute ring that runs out into a
 * choice, and three attempts against a 70 % usable line.
 */
export const RebuildLimits: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const ringAt = r(693.4);
  const ring = interpolate(frame, [ringAt, ringAt + 90], [1, 0], clamp);
  const mins = Math.ceil(ring * 30);
  const ringDone = frame >= ringAt + 90;
  const R = 120;
  const tries = [
    { at: r(700.6), v: 0.38 },
    { at: r(701.8), v: 0.52 },
    { at: r(703.0), v: 0.61 },
  ];
  const shown = tries.filter((t) => frame >= t.at);
  const usable = shown.length ? shown[shown.length - 1].v : 0;
  const byHand = ramp(frame, r(704.0), 12);

  return (
    <AbsoluteFill>
      <Stage>
        <ToggleRow label="AI tools" sub="keep using them" icon="sparkle" on onColor={C.neon} width={1000} delay={r(682.8)} style={{ position: "absolute", left: 460, top: 140 }} />
        <Tag size={22} color={C.neon} style={{ position: "absolute", left: 160, top: 330, ...rise(frame, r(689.9)) }}>
          Khare&apos;s rules
        </Tag>

        <div style={{ ...card, left: 160, top: 390, width: 770, height: 520, ...rise(frame, r(692.8)) }}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>per AI session</div>
          <div style={{ display: "flex", alignItems: "center", gap: 50, marginTop: 34 }}>
            <svg width={2 * R + 30} height={2 * R + 30}>
              <circle cx={R + 15} cy={R + 15} r={R} fill="none" stroke={C.bgDeep} strokeWidth={22} />
              <circle
                cx={R + 15}
                cy={R + 15}
                r={R}
                fill="none"
                stroke={ringDone ? C.danger : C.neon}
                strokeWidth={22}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={`${ring} 1`}
                transform={`rotate(-90 ${R + 15} ${R + 15})`}
                style={{ filter: `drop-shadow(0 0 8px ${ringDone ? C.danger : C.neon})` }}
              />
              <text x={R + 15} y={R + 30} textAnchor="middle" fill={C.white} fontFamily={F.display} fontSize={64}>
                {ringDone ? "0" : mins}
              </text>
              <text x={R + 15} y={R + 70} textAnchor="middle" fill={C.gray} fontFamily={F.mono} fontSize={20}>
                min
              </text>
            </svg>
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              {[
                { l: "ship what you have", icon: "download" as IconName },
                { l: "write the rest yourself", icon: "keyboard" as IconName },
              ].map((o, i) => (
                <div key={o.l} style={rise(frame, ringAt + 92 + i * 6)}>
                  <Pill color={C.white} size={24}>
                    <Icon name={o.icon} size={26} color={C.white} />
                    {o.l}
                  </Pill>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ ...card, left: 990, top: 390, width: 770, height: 520, ...rise(frame, r(699.5)) }}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>per task</div>
          <div style={{ display: "flex", gap: 20, marginTop: 34 }}>
            {tries.map((t, i) => {
              const on = frame >= t.at;
              return (
                <div key={i} style={{ width: 100, height: 100, borderRadius: 20, border: `2px solid ${on ? C.neon : `${C.gray}55`}`, background: on ? `${C.neon}22` : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.display, fontSize: 48, color: on ? C.white : C.gray }}>
                  {i + 1}
                </div>
              );
            })}
            <Tag size={20} style={{ alignSelf: "center", marginLeft: 16 }}>
              attempts
            </Tag>
          </div>
          <div style={{ marginTop: 50, position: "relative", height: 50, borderRadius: 12, background: C.bgDeep }}>
            <div style={{ height: "100%", width: `${usable * 100}%`, borderRadius: 12, background: C.teal }} />
            <div style={{ position: "absolute", left: "70%", top: -18, width: 4, height: 86, background: C.white, boxShadow: glow(C.white, 0.6) }} />
            <div style={{ position: "absolute", left: "70%", top: -54, translate: "-50% 0px", fontFamily: F.bold, fontSize: 26, color: C.white }}>70% usable</div>
          </div>
          <div style={{ marginTop: 40, ...rise(frame, r(704.0)) }}>
            <Pill color={C.qwen} size={26} style={{ opacity: byHand }}>
              <Icon name="keyboard" size={30} color={C.qwen} />
              by hand
            </Pill>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

const WEEKENDS = ["Sat", "Sat", "Sat", "Sat"];

/**
 * Two more of Khare's rules. The day splits at noon — thinking without AI,
 * then AI-assisted execution. And instead of a new tool every weekend, one
 * assistant whose "depth" bar keeps growing.
 */
export const OneAssistant: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const depth = ramp(frame, r(712.6), 60);

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 160, top: 170, width: 1600, height: 210, display: "flex", gap: 12 }}>
          <div style={{ flex: 1, borderRadius: 20, border: `2px solid ${C.white}`, background: `${C.white}12`, padding: "30px 36px", ...rise(frame, r(705.7)) }}>
            <Tag size={20}>morning</Tag>
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 18 }}>
              <Icon name="user" size={50} color={C.white} />
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>think · no AI</div>
            </div>
          </div>
          <div style={{ flex: 1, borderRadius: 20, border: `2px solid ${C.neon}`, background: `${C.neon}14`, boxShadow: glow(C.neon, 0.5), padding: "30px 36px", ...rise(frame, r(707.4)) }}>
            <Tag size={20} color={C.neon}>
              afternoon
            </Tag>
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 18 }}>
              <Icon name="sparkle" size={50} color={C.neon} />
              <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>execute with AI</div>
            </div>
          </div>
        </div>

        <Tag size={20} style={{ position: "absolute", left: 160, top: 470, ...rise(frame, r(711.0)) }}>
          a new tool every weekend
        </Tag>
        <div style={{ position: "absolute", left: 160, top: 520, display: "flex", gap: 20 }}>
          {WEEKENDS.map((w, i) => {
            const struck = ramp(frame, r(713.0) + i * 5, 10);
            return (
              <div key={i} style={{ position: "relative", width: 170, height: 170, borderRadius: 18, border: `1.5px dashed ${C.gray}88`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, ...rise(frame, r(711.2) + i * 4), opacity: ramp(frame, r(711.2) + i * 4, 14) * (1 - struck * 0.5) }}>
                <Icon name={(["chat", "terminal", "code", "cpu"] as IconName[])[i]} size={54} color={C.gray} />
                <Tag size={16}>{w}</Tag>
                <div style={{ position: "absolute", left: 14, right: 14, top: "50%", height: 5, borderRadius: 3, background: C.danger, rotate: "-20deg", scale: `${struck} 1` }} />
              </div>
            );
          })}
        </div>

        <div style={{ ...card, left: 1000, top: 470, width: 760, height: 420, ...rise(frame, r(711.8)) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div style={{ width: 90, height: 90, borderRadius: 22, background: `${C.neon}22`, border: `2px solid ${C.neon}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="terminal" size={52} color={C.neon} />
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>one main assistant</div>
          </div>
          <Tag size={20} style={{ marginTop: 50 }}>
            how well you know it
          </Tag>
          <div style={{ marginTop: 18, height: 46, borderRadius: 12, background: C.bgDeep }}>
            <div style={{ height: "100%", width: `${8 + depth * 90}%`, borderRadius: 12, background: C.neon, boxShadow: glow(C.neon, 0.8) }} />
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * Berkeley's "AI practice" on one working day: outputs fall from above but
 * collect in a tray and land together in one slot instead of interrupting;
 * two focus windows lock; and a dashed pause sits in front of the decision.
 */
export const AiPractice: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const X0 = 160;
  const W = 1600;
  const px = (t: number) => X0 + t * W;
  const lockAt = r(722.9);
  const pauseAt = r(725.7);
  const deliver = ramp(frame, r(722.0), 14);
  const outputs = Array.from({ length: 9 }).map((_, i) => ({
    x: 0.06 + ((i * 0.37) % 0.7) * 1.1,
    at: r(719.5) + i * 6,
  }));

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 160, top: 120, display: "flex", alignItems: "center", gap: 26, ...rise(frame, r(716.4)) }}>
          <BrandMark name="haas" size={86} delay={r(716.4)} />
          <div>
            <div style={{ fontFamily: F.display, fontSize: 70, color: C.white, lineHeight: 1 }}>
              an AI <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.7) }}>practice</span>
            </div>
            <Tag size={18} style={{ marginTop: 8 }}>
              UC Berkeley Haas
            </Tag>
          </div>
        </div>

        {/* The tray that batches outputs. */}
        <div style={{ position: "absolute", left: px(0.38), width: px(0.5) - px(0.38), top: 380, height: 70, borderRadius: 12, border: `2px solid ${C.white}88`, opacity: ramp(frame, r(719.4), 12) }}>
          <Tag size={16} style={{ position: "absolute", top: -30, left: 0 }}>
            batch
          </Tag>
        </div>
        {outputs.map((o, i) => {
          const fallT = ramp(frame, o.at, 14);
          const sx = px(Math.min(0.95, o.x));
          const tx = px(0.39) + (i % 5) * 36 + 10;
          const ty = 395 + Math.floor(i / 5) * 0;
          const x = interpolate(fallT, [0, 1], [sx, tx]);
          const y = interpolate(fallT, [0, 1], [250, ty]) + deliver * 200;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: y, width: 26, height: 26, borderRadius: 13, background: C.neon, boxShadow: glow(C.neon, 0.8), opacity: ramp(frame, o.at, 6) * (1 - ramp(frame, r(722.4), 10)) }} />
          );
        })}

        <div style={{ position: "absolute", left: X0, width: W, top: 600, height: 120, borderRadius: 16, background: C.bgDeep, border: `1.5px solid ${C.gray}55`, ...rise(frame, r(716.8)) }} />
        {[
          { from: 0.02, to: 0.36 },
          { from: 0.52, to: 0.8 },
        ].map((w, i) => {
          const e = ramp(frame, lockAt + i * 6, 14);
          return (
            <div key={i} style={{ position: "absolute", left: px(w.from), width: px(w.to) - px(w.from), top: 612, height: 96, borderRadius: 12, background: `${C.teal}66`, border: `2px solid ${e > 0.5 ? C.neon : C.teal}`, boxShadow: glow(C.neon, 0.6 * e), display: "flex", alignItems: "center", justifyContent: "center", gap: 14, opacity: ramp(frame, r(717.0), 12) }}>
              <Icon name={e > 0.5 ? "lock" : "unlock"} size={40} color={e > 0.5 ? C.neon : C.gray} />
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>focus</div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: px(0.38), width: px(0.5) - px(0.38), top: 612, height: 96, borderRadius: 12, background: `${C.neon}33`, border: `2px solid ${C.neon}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.bold, fontSize: 28, color: C.white, opacity: deliver }}>
          results
        </div>
        <div style={{ position: "absolute", left: px(0.83), width: px(0.9) - px(0.83), top: 612, height: 96, borderRadius: 12, border: `2.5px dashed ${C.qwen}`, display: "flex", alignItems: "center", justifyContent: "center", opacity: ramp(frame, pauseAt, 12) }}>
          <Icon name="clock" size={40} color={C.qwen} />
        </div>
        <div style={{ position: "absolute", left: px(0.93) - 50, top: 610, width: 100, height: 100, rotate: "45deg", borderRadius: 14, border: `3px solid ${C.white}`, background: `${C.white}14`, opacity: ramp(frame, pauseAt + 6, 12) }} />
        <Tag size={18} color={C.qwen} style={{ position: "absolute", left: px(0.83), top: 740, opacity: ramp(frame, pauseAt, 12) }}>
          pause
        </Tag>
        <Tag size={18} color={C.white} style={{ position: "absolute", left: px(0.93) - 60, width: 120, textAlign: "center", top: 740, opacity: ramp(frame, pauseAt + 6, 12) }}>
          decision
        </Tag>

        <div style={{ position: "absolute", left: 0, right: 0, top: 840, display: "flex", justifyContent: "center", gap: 30 }}>
          {[
            { l: "batch outputs", icon: "layers" as IconName, at: r(720.0) },
            { l: "protect focus", icon: "lock" as IconName, at: lockAt },
            { l: "pause before deciding", icon: "clock" as IconName, at: pauseAt },
          ].map((p) => (
            <div key={p.l} style={rise(frame, p.at)}>
              <Pill color={C.neon} size={24}>
                <Icon name={p.icon} size={26} color={C.neon} />
                {p.l}
              </Pill>
            </div>
          ))}
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * BCG's two notes for managers: brain fry falls where people get training
 * and support (direction only — the survey gives no figure for it), and the
 * tool curve gets its ceiling at three.
 */
export const ManagersMatter: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const down = ramp(frame, r(732.6), 30);

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 140, top: 150, display: "flex", alignItems: "center", gap: 24, ...rise(frame, r(728.2)) }}>
          <BrandMark name="bcg" size={90} delay={r(728.2)} />
          <div>
            <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>for managers</div>
            <Tag size={18}>Boston Consulting Group</Tag>
          </div>
        </div>
        <div style={{ ...card, left: 140, top: 330, width: 620, height: 560, border: `1.5px solid ${C.teal}`, ...rise(frame, r(731.6)) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="users" size={50} color={C.neon} />
            <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, lineHeight: 1.15 }}>training + support</div>
          </div>
          <Tag size={20} style={{ marginTop: 50 }}>
            brain fry
          </Tag>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 40, height: 250, marginTop: 20 }}>
            <div style={{ width: 150, height: 230, borderRadius: "12px 12px 0 0", background: C.danger, opacity: 0.85 }} />
            <div style={{ width: 150, height: interpolate(down, [0, 1], [230, 120]), borderRadius: "12px 12px 0 0", background: C.neon, boxShadow: glow(C.neon, 0.6) }} />
            <div style={{ fontFamily: F.display, fontSize: 90, color: C.neon, opacity: down }}>↓</div>
          </div>
          <div style={{ display: "flex", gap: 40, marginTop: 12 }}>
            <Tag size={16} style={{ width: 150, textAlign: "center" }}>
              without
            </Tag>
            <Tag size={16} color={C.neon} style={{ width: 150, textAlign: "center" }}>
              with
            </Tag>
          </div>
        </div>
        <div style={{ position: "absolute", left: 860, top: 230, ...rise(frame, r(734.6)) }}>
          <ToolChart at={r(734.6)} cliffAt={r(735.6)} capAt={r(736.6)} width={900} height={480} />
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * The six again, all at once, wiring into the same verdict as in the cold
 * open. Then where the bill lands: review queues, evenings, attention.
 */
export const SixTogether: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(744.66);
  const t = r(739.0);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          <SourceRow
            compact
            top={170}
            ats={[t, t + 4, t + 8, t + 12, t + 16, t + 20]}
            convergeAt={r(740.6)}
            verdict={
              <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "22px 48px", borderRadius: 999, background: C.bgDeep, border: `2px solid ${C.neon}`, boxShadow: glow(C.neon, 1.1) }}>
                <Icon name="clock" size={44} color={C.gray} />
                <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
                  time back <span style={{ color: C.danger }}>✕</span>
                </div>
                <div style={{ width: 2, height: 40, background: `${C.gray}55` }} />
                <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>more work</div>
              </div>
            }
          />
        </Stage>
      </Phase>
      <Phase from={split} to={r(751.92)}>
        <Stage>
          <div style={{ position: "absolute", left: 0, right: 0, top: 190, display: "flex", justifyContent: "center", alignItems: "center", gap: 20, ...rise(frame, split + 2) }}>
            <Icon name="file" size={54} color={C.white} />
            <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white }}>the bill</div>
            <Pill color={C.danger} size={22}>
              arrives later
            </Pill>
          </div>
          <div style={{ position: "absolute", left: 160, right: 160, top: 400, display: "flex", justifyContent: "space-between" }}>
            {[
              { l: "review queues", icon: "eye" as IconName, at: r(748.8) },
              { l: "evenings", icon: "clock" as IconName, at: r(749.8) },
              { l: "attention", icon: "target" as IconName, at: r(750.6) },
            ].map((b) => (
              <div key={b.l} style={{ width: 500, height: 360, borderRadius: 24, background: `${C.panel}CC`, border: `1.5px solid ${C.danger}`, boxShadow: glow(C.danger, 0.4), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30, ...rise(frame, b.at) }}>
                <Icon name={b.icon} size={110} color={C.danger} strokeWidth={1.4} />
                <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>{b.l}</div>
              </div>
            ))}
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

const FINAL_CARDS = [
  "review PR #512",
  "agent: tests",
  "side idea",
  "fix lint",
  "agent: refactor",
  "review PR #517",
  "new endpoint",
  "bug you'd skip",
  "agent: docs",
  "prototype",
  "review PR #520",
  "one more prompt",
];

/**
 * The film's opening pile, back and overflowing — and the one move the
 * film argues for: a stop line drawn across it. Cards above the line stay
 * on screen as ghosts; the work is still there, it just is not started.
 */
export const KnowWhenToStop: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 100, top: 300, width: 900 }}>
          <QuoteBlock source="Siddhant Khare" delay={r(755.8)} size={76} maxWidth={900}>
            It&apos;s knowing when to stop.
          </QuoteBlock>
        </div>
        <WorkStack
          cards={FINAL_CARDS}
          at={r(752.1)}
          every={4}
          width={420}
          limit={{ index: 6, at: r(755.2), label: "stop" }}
          style={{ position: "absolute", left: 1220, top: 1000 - FINAL_CARDS.length * 66 }}
        />
      </Stage>
    </AbsoluteFill>
  );
};
