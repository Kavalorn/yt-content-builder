import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { RaceLanes } from "../../shared/RaceLanes";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { C, F, glow, textGlow } from "../../shared/theme";
import { CoinSplit } from "../components/CoinSplit";
import { BrandMark, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { Stopwatch } from "../components/Stopwatch";
import { rel, type SceneComponent } from "../timeline";

/**
 * Back to the cracked card: METR named, then its 2025 trial as the design
 * it was — each task sent by a coin to "AI allowed" or "AI disallowed".
 */
export const BackToTheLab: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(510.12);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 34 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
            <Stopwatch size={260} runAt={-200} breakAt={-100} delay={r(502.3)} />
            <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
              <BrandMark name="metr" size={190} delay={r(505.06)} />
              <div style={{ fontFamily: F.display, fontSize: 190, color: C.white, lineHeight: 1, ...rise(frame, r(505.1)) }}>METR</div>
            </div>
          </div>
          <Tag size={24} color={C.neon} style={rise(frame, r(506.6))}>
            measures what AI can actually do
          </Tag>
        </AbsoluteFill>
      </Phase>
      <Phase from={split} to={r(522.1)}>
        <Stage>
          <div style={{ position: "absolute", left: 0, right: 0, top: 120, display: "flex", justifyContent: "center", gap: 22 }}>
            {[
              { l: "early 2025", at: split + 2 },
              { l: "experienced open-source devs", at: r(513.0) },
              { l: "their own repos", at: r(515.6) },
            ].map((c) => (
              <div key={c.l} style={rise(frame, c.at)}>
                <Pill color={C.teal} size={24}>
                  {c.l}
                </Pill>
              </div>
            ))}
          </div>
          <CoinSplit t0={r(516.4)} every={10} count={16} delay={r(516.0)} />
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The first result as a race both lanes start together: the AI lane is
 * still running when the other one has finished. Over it, the developers'
 * own belief — "faster" — which the race contradicts.
 */
export const NineteenPercent: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const felt = ramp(frame, r(525.6), 12);
  const wrong = ramp(frame, r(527.6), 12);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
        <RaceLanes
          startAt={r(522.4)}
          unitFrames={84}
          width={1600}
          laneHeight={130}
          labelWidth={330}
          lanes={[
            { label: "AI disallowed", time: 1, display: "baseline", accent: C.gray },
            { label: "AI allowed", sub: "CI +2% to +39%", time: 1.19, display: "+19% longer", accent: C.danger },
          ]}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: felt, translate: `0px ${(1 - felt) * 14}px` }}>
          <Tag size={22}>developers felt</Tag>
          <div style={{ position: "relative" }}>
            <Pill color={C.neon} size={30}>
              <Icon name="bolt" size={30} color={C.neon} />
              faster
            </Pill>
            <div style={{ position: "absolute", left: -10, right: -10, top: "50%", height: 5, borderRadius: 3, background: C.danger, scale: `${wrong} 1`, transformOrigin: "left center" }} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const DEVS = 57;
const devRnd = (i: number) => {
  const x = Math.sin(i * 7.77 + 1.3) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * The bigger round and how it hollowed out. Its scale first; then the 57
 * developers, some greying out as they decline, while the disallowed pile
 * empties task by task. The one developer who finished none of it gets a
 * card of their own.
 */
export const FellApart: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(539.58);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center", ...rise(frame, r(529.7)) }}>
            <Pill color={C.neon} size={26}>
              round 2 · from Aug 2025
            </Pill>
          </div>
          <div style={{ position: "absolute", left: 160, top: 330, display: "flex", gap: 30 }}>
            {[
              { v: "57", s: "developers", at: r(532.6) },
              { v: "800+", s: "tasks", at: r(533.8) },
              { v: "143", s: "repos", at: r(534.6) },
            ].map((s) => (
              <div key={s.s} style={{ width: 380, height: 250, borderRadius: 20, background: `${C.panel}CC`, border: `1.5px solid ${C.teal}`, padding: 36, ...rise(frame, s.at) }}>
                <div style={{ fontFamily: F.display, fontSize: 100, color: C.white, lineHeight: 1 }}>{s.v}</div>
                <Tag size={22} style={{ marginTop: 20 }}>
                  {s.s}
                </Tag>
              </div>
            ))}
            <div style={{ width: 440, height: 250, borderRadius: 20, background: `${C.panel}CC`, border: `1.5px solid ${C.neon}`, padding: 36, ...rise(frame, r(535.6)) }}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <BrandMark name="claude" size={60} delay={r(535.6)} />
                <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Claude Code</div>
              </div>
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white, marginTop: 18 }}>Codex</div>
              <Tag size={20} style={{ marginTop: 16 }}>
                newest agents
              </Tag>
            </div>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 690, display: "flex", justifyContent: "center", alignItems: "center", gap: 16, ...rise(frame, r(537.4)) }}>
            <Icon name="alert" size={40} color={C.danger} />
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.danger }}>experiment: broken</div>
          </div>
        </Stage>
      </Phase>

      <Phase from={split} to={r(555.56)}>
        <Stage>
          <Tag size={22} style={{ position: "absolute", left: 120, top: 210, ...rise(frame, split + 2) }}>
            developers
          </Tag>
          <div style={{ position: "absolute", left: 120, top: 260, width: 780, display: "grid", gridTemplateColumns: "repeat(12, 58px)", gap: 8 }}>
            {Array.from({ length: DEVS }).map((_, i) => {
              const leaves = devRnd(i) < 0.3;
              const out = leaves ? ramp(frame, r(540.4) + devRnd(i + 50) * 120, 12) : 0;
              const one = i === 20;
              const lit = one && frame >= r(551.6);
              return (
                <div key={i} style={{ opacity: ramp(frame, split + i * 0.6, 8) * (1 - out * 0.75) }}>
                  <PersonGlyph size={58} color={lit ? C.danger : out > 0.5 ? C.gray : C.neon} fill={out > 0.5 ? 0 : 0.6} />
                </div>
              );
            })}
          </div>
          <div style={{ position: "absolute", left: 120, top: 640, display: "flex", alignItems: "center", gap: 18, ...rise(frame, r(541.0)) }}>
            <PersonGlyph size={40} color={C.gray} fill={0} />
            <Tag size={20}>declined to take part</Tag>
          </div>

          <CoinSplit t0={-2000} count={16} pileXs={[980, 1420]} showCoin={false} hollowAt={r(546.6)} hollowEvery={12} floor={860} delay={split} />
          <div style={{ position: "absolute", left: 1420, top: 900, width: 360, textAlign: "center", ...rise(frame, r(545.4)) }}>
            <div style={{ fontFamily: F.display, fontSize: 58, color: C.danger }}>30–50%</div>
            <Tag size={17}>of devs held tasks back</Tag>
          </div>

          <div style={{ position: "absolute", left: 120, top: 760, display: "flex", alignItems: "center", gap: 24, padding: "22px 30px", borderRadius: 18, background: C.bgDeep, border: `2px solid ${C.danger}`, boxShadow: glow(C.danger, 0.6), ...rise(frame, r(551.6)) }}>
            <PersonGlyph size={64} color={C.danger} fill={0.6} />
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>1 developer</div>
              <Tag size={19} style={{ marginTop: 6 }}>
                no-AI tasks finished: <span style={{ color: C.danger }}>0</span>
              </Tag>
            </div>
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * A developer's reason, as the two durations it compares, and the pay cut
 * that sat behind the whole round.
 */
export const TwoHours: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const unit = 66;
  const a = ramp(frame, r(556.4), 14);
  const b = ramp(frame, r(558.0), 40);
  const strike = ramp(frame, r(562.0), 12);

  return (
    <AbsoluteFill>
      <Stage>
        <Tag size={22} style={{ position: "absolute", left: 160, top: 170, ...rise(frame, r(555.8)) }}>
          the same issue
        </Tag>
        {[
          { label: "with AI", h: 2, g: a, color: C.neon, y: 240 },
          { label: "by hand", h: 20, g: b, color: C.danger, y: 400 },
        ].map((row) => (
          <div key={row.label} style={{ position: "absolute", left: 160, top: row.y, width: 1640, height: 110, display: "flex", alignItems: "center", gap: 26, opacity: ramp(frame, r(555.9), 10) }}>
            <div style={{ width: 200, fontFamily: F.bold, fontSize: 38, color: C.white }}>{row.label}</div>
            <div style={{ width: row.h * unit * row.g, height: 80, borderRadius: 12, background: row.color, boxShadow: glow(row.color, 0.6), display: "flex", alignItems: "center", gap: 6, paddingLeft: 10, overflow: "hidden" }}>
              {Array.from({ length: row.h }).map((_, k) => (
                <div key={k} style={{ width: unit - 6, height: 60, borderRadius: 8, background: `${C.bg}33`, flexShrink: 0 }} />
              ))}
            </div>
            <div style={{ fontFamily: F.display, fontSize: 60, color: row.color, opacity: row.g }}>{row.h} h</div>
          </div>
        ))}
        <Tag size={18} style={{ position: "absolute", left: 160, top: 540, ...rise(frame, r(559.0)) }}>
          a developer in METR&apos;s follow-up
        </Tag>

        <div style={{ position: "absolute", left: 160, top: 680, display: "flex", alignItems: "center", gap: 40, ...rise(frame, r(561.1)) }}>
          <Icon name="dollar" size={64} color={C.gray} />
          <Tag size={22}>pay rate</Tag>
          <div style={{ position: "relative" }}>
            <div style={{ fontFamily: F.display, fontSize: 110, color: C.gray, lineHeight: 1 }}>$150/h</div>
            <div style={{ position: "absolute", left: -10, right: -10, top: "48%", height: 6, borderRadius: 3, background: C.danger, scale: `${strike} 1`, transformOrigin: "left center" }} />
          </div>
          <div style={{ fontFamily: F.display, fontSize: 80, color: C.gray, opacity: strike }}>→</div>
          <div style={{ fontFamily: F.display, fontSize: 110, color: C.white, lineHeight: 1, opacity: strike, textShadow: textGlow(C.danger, 0.5) }}>$50/h</div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * Why the stopwatch failed. While several agent lanes run, the person opens
 * an unrelated task in the wait — the overlap band asks which task the
 * elapsed time belongs to, and the stopwatch goes to dashes. Then METR's own
 * reading: probably faster, and stamped unreliable.
 */
export const NoStopwatch: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(575.82);
  const stamp = ramp(frame, r(580.4), 10);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          <Stopwatch size={300} runAt={r(564.8)} breakAt={r(572.6)} delay={r(564.8)} style={{ position: "absolute", left: 110, top: 260 }} />
          <div style={{ position: "absolute", left: 500, top: 290 }}>
            <ScheduleLanes
              span={10}
              width={1320}
              laneHeight={92}
              labelWidth={260}
              delay={r(567.7)}
              stagger={8}
              overlap={{ from: 3.4, to: 7.2, label: "which task is this time?", at: r(572.0) }}
              lanes={[
                { label: "agent A", accent: C.neon, spans: [{ from: 0, to: 6.5, accent: C.neon, label: "task 1" }] },
                { label: "agent B", accent: C.neon, spans: [{ from: 1.5, to: 8.8, accent: C.neon, label: "task 2" }] },
                { label: "agent C", accent: C.neon, spans: [{ from: 2.6, to: 10, accent: C.neon, label: "task 3" }] },
                { label: "you", spans: [{ from: 3.4, to: 7.2, label: "unrelated task", accent: C.qwen, at: r(569.6) }] },
              ]}
            />
          </div>
        </Stage>
      </Phase>
      <Phase from={split} to={r(583.4)}>
        <Stage>
          <div style={{ position: "absolute", left: 160, top: 170, display: "flex", alignItems: "center", gap: 24, ...rise(frame, split + 2) }}>
            <BrandMark name="metr" size={86} delay={split + 2} />
            <Tag size={24} color={C.white}>
              the lab&apos;s own reading
            </Tag>
          </div>
          <div style={{ position: "absolute", left: 160, top: 330, width: 760, height: 300, borderRadius: 22, background: `${C.panel}CC`, border: `1.5px solid ${C.neon}`, padding: 40, ...rise(frame, r(576.4)) }}>
            <Tag size={20}>per task, vs early 2025</Tag>
            <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 30 }}>
              <Icon name="bolt" size={70} color={C.neon} />
              <div style={{ fontFamily: F.display, fontSize: 86, color: C.white }}>probably faster</div>
            </div>
          </div>
          <div style={{ position: "absolute", left: 1000, top: 330, width: 760, height: 300, borderRadius: 22, background: C.bgDeep, border: `1.5px dashed ${C.gray}88`, padding: 40, ...rise(frame, r(578.6)) }}>
            <Tag size={20}>new data</Tag>
            <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 30 }}>
              {[0.7, 0.45, 0.85].map((w, i) => (
                <div key={i} style={{ width: `${w * 100}%`, height: 30, borderRadius: 8, background: `repeating-linear-gradient(135deg, ${C.gray}66 0 8px, transparent 8px 16px)`, border: `1px solid ${C.gray}66` }} />
              ))}
            </div>
            <div
              style={{
                position: "absolute",
                left: 170,
                top: 100,
                rotate: "-9deg",
                padding: "12px 36px",
                borderRadius: 12,
                border: `5px solid ${C.danger}`,
                fontFamily: F.display,
                fontSize: 72,
                color: C.danger,
                background: `${C.bgDeep}DD`,
                letterSpacing: 4,
                opacity: stamp,
                translate: `0px ${(1 - stamp) * -20}px`,
                textShadow: textGlow(C.danger, 0.5),
              }}
            >
              UNRELIABLE
            </div>
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The real question. One task with a stopwatch is set aside; the day is many
 * threads at once, multiplying across the frame — and that is the picture
 * Berkeley drew from the inside.
 */
export const WrongQuestion: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const strike = ramp(frame, r(588.2), 12);
  const threads = 7;

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 140, top: 380, width: 520, height: 260, borderRadius: 22, background: `${C.panel}CC`, border: `1.5px solid ${C.teal}`, padding: 40, ...rise(frame, r(586.8)), opacity: ramp(frame, r(586.8), 14) * interpolate(strike, [0, 1], [1, 0.45]) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <Icon name="clock" size={64} color={C.neon} />
            <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>1 task</div>
          </div>
          <div style={{ marginTop: 40, height: 30, borderRadius: 10, background: C.neon, width: "70%" }} />
          <div style={{ position: "absolute", left: 20, right: 20, top: "50%", height: 6, borderRadius: 3, background: C.danger, scale: `${strike} 1`, transformOrigin: "left center" }} />
        </div>

        <div style={{ position: "absolute", left: 780, top: 230, width: 1000 }}>
          <Tag size={22} style={{ marginBottom: 22, ...rise(frame, r(590.0)) }}>
            the workday now
          </Tag>
          {Array.from({ length: threads }).map((_, i) => {
            const at = r(590.2) + i * 7;
            const from = ((i * 37) % 30) / 100;
            const len = 0.35 + ((i * 53) % 40) / 100;
            const g = ramp(frame, at, 18);
            return (
              <div key={i} style={{ height: 66, position: "relative", opacity: ramp(frame, at, 8) }}>
                <div style={{ position: "absolute", left: 0, right: 0, top: 30, height: 2, background: `${C.gray}22` }} />
                <div
                  style={{
                    position: "absolute",
                    left: `${from * 100}%`,
                    width: `${Math.min(len, 1 - from) * 100}%`,
                    top: 14,
                    height: 34,
                    borderRadius: 10,
                    background: i === 3 ? C.qwen : C.neon,
                    opacity: 0.8,
                    scale: `${g} 1`,
                    transformOrigin: "left center",
                  }}
                />
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 780, top: 760, display: "flex", alignItems: "center", gap: 20, ...rise(frame, r(594.4)) }}>
          <BrandMark name="haas" size={70} delay={r(594.4)} />
          <div>
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>UC Berkeley Haas</div>
            <Tag size={18}>8 months inside · same picture</Tag>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};
