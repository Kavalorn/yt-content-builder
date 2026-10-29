import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Phase } from "../../shared/Scene";
import { ShareStrip } from "../../shared/ShareStrip";
import { C, F, glow, textGlow } from "../../shared/theme";
import { BrandMark, type MarkName, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const TOOLS: { mark: MarkName; label: string }[] = [
  { mark: "copilot", label: "GitHub Copilot" },
  { mark: "cursor", label: "Cursor" },
  { mark: "claude", label: "Claude Code" },
];

/**
 * "Where does the extra code go?" — lines of code pour into a box with a
 * question mark, then the dataset that answers it: Harvard on Jellyfish's
 * platform, its scale as four figures, and the tools it covers.
 */
export const JellyfishData: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(344.48);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          {Array.from({ length: 16 }).map((_, i) => {
            const lane = i % 6;
            const t0 = i * 4;
            const x = interpolate(frame, [t0, t0 + 40], [120, 1180], clamp);
            const w = 120 + ((i * 53) % 160);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: x,
                  top: 360 + lane * 64,
                  width: w,
                  height: 22,
                  borderRadius: 6,
                  background: i % 4 === 0 ? C.neon : C.teal,
                  opacity: interpolate(x, [120, 200, 1100, 1180], [0, 1, 1, 0], clamp),
                }}
              />
            );
          })}
          <div
            style={{
              position: "absolute",
              left: 1300,
              top: 300,
              width: 420,
              height: 460,
              borderRadius: 24,
              border: `3px dashed ${C.gray}88`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.display,
              fontSize: 220,
              color: C.neon,
              textShadow: textGlow(C.neon, 1),
              ...rise(frame, 4),
            }}
          >
            ?
          </div>
        </Stage>
      </Phase>

      <Phase from={split} to={r(364.32)}>
        <Stage>
          <div style={{ position: "absolute", left: 160, top: 140, display: "flex", alignItems: "center", gap: 26 }}>
            <BrandMark name="harvard" size={100} delay={split + 2} />
            <BrandMark name="jellyfish" size={92} delay={split + 8} />
            <div style={rise(frame, split + 6)}>
              <div style={{ fontFamily: F.bold, fontSize: 54, color: C.white }}>Harvard × Jellyfish</div>
              <Tag size={20} style={{ marginTop: 6 }}>
                engineering analytics data
              </Tag>
            </div>
          </div>

          <div style={{ position: "absolute", left: 160, top: 340, display: "flex", gap: 30 }}>
            {[
              { v: "718", s: "firms", at: r(348.6) },
              { v: "~700K", s: "workers", at: r(350.4) },
              { v: "~300M", s: "work events", at: r(352.4) },
              { v: "5 years", s: "Jan 2021 – Mar 2026", at: r(355.0) },
            ].map((s) => (
              <div
                key={s.s}
                style={{
                  width: 382,
                  height: 230,
                  borderRadius: 20,
                  background: `${C.panel}CC`,
                  border: `1.5px solid ${C.teal}`,
                  padding: "34px 34px",
                  ...rise(frame, s.at),
                }}
              >
                <div style={{ fontFamily: F.display, fontSize: 84, color: C.white, lineHeight: 1, textShadow: textGlow(C.neon, 0.4) }}>{s.v}</div>
                <Tag size={20} style={{ marginTop: 22 }}>
                  {s.s}
                </Tag>
              </div>
            ))}
          </div>

          <Tag size={20} style={{ position: "absolute", left: 160, top: 660, ...rise(frame, r(359.4)) }}>
            tools in the data
          </Tag>
          <div style={{ position: "absolute", left: 160, top: 720, display: "flex", gap: 120 }}>
            {TOOLS.map((t, i) => (
              <BrandMark key={t.mark} name={t.mark} size={100} label={t.label} labelSize={24} delay={r(359.6) + i * 12} />
            ))}
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

type Metric = { label: string; assist: number; assistSig: boolean; agent: number; at: number };

const SCALE = 1040 / 32;

/**
 * Assistants against agents, metric by metric, on one percentage scale.
 * Assistant bars that the study did not find significant are hatched. The
 * last row is the one that matters — resolved work — and the closing beat
 * lifts the two agent figures that make the gap: 30 % more code, 12 % more
 * done.
 */
export const CodeVsDone: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const metrics: Metric[] = [
    { label: "lines of code", assist: 12, assistSig: false, agent: 30, at: r(366.9) },
    { label: "commits", assist: 9, assistSig: true, agent: 20, at: r(369.4) },
    { label: "pull requests", assist: 5, assistSig: false, agent: 23, at: r(370.9) },
    { label: "resolved work", assist: 0, assistSig: true, agent: 12, at: r(381.6) },
  ];
  const focus = ramp(frame, r(384.66), 14);
  const resolvedRow = ramp(frame, r(374.7), 14);

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 160, top: 130, display: "flex", gap: 22, ...rise(frame, r(364.4)) }}>
          <Pill color={C.gray} size={24}>
            coding assistants
          </Pill>
          <div style={rise(frame, r(366.8))}>
            <Pill color={C.neon} size={24}>
              agents
            </Pill>
          </div>
        </div>

        {metrics.map((m, i) => {
          const top = 250 + i * 175;
          const rowIn = i === 3 ? resolvedRow : ramp(frame, r(364.5) + i * 5, 12);
          const ga = i === 3 ? ramp(frame, r(380.64), 18) : ramp(frame, r(364.8) + i * 5, 20);
          const gb = ramp(frame, m.at, 22);
          const lit = i === 0 || i === 3;
          const dim = 1 - focus * (lit ? 0 : 0.7);
          return (
            <div key={m.label} style={{ position: "absolute", left: 160, top, width: 1640, height: 150, opacity: rowIn * dim, translate: `0px ${(1 - rowIn) * 16}px` }}>
              <div style={{ position: "absolute", left: 0, top: 46, width: 330, fontFamily: F.bold, fontSize: 36, color: i === 3 ? C.neon : C.white }}>{m.label}</div>
              <div style={{ position: "absolute", left: 360, top: 18, width: 1280, height: 40, display: "flex", alignItems: "center", gap: 18 }}>
                <div
                  style={{
                    width: Math.max(6, m.assist * SCALE),
                    height: 34,
                    borderRadius: 8,
                    background: m.assistSig
                      ? C.gray
                      : `repeating-linear-gradient(135deg, ${C.gray}99 0 8px, transparent 8px 16px)`,
                    border: `1.5px solid ${C.gray}`,
                    scale: `${ga} 1`,
                    transformOrigin: "left center",
                    opacity: m.assist === 0 ? 0.5 : 1,
                  }}
                />
                <div style={{ fontFamily: F.bold, fontSize: 28, color: C.gray, opacity: ga }}>
                  {m.assist === 0 ? "no rise" : `+${m.assist}%`}
                </div>
                {!m.assistSig ? (
                  <Tag size={16} style={{ opacity: ga * 0.8 }}>
                    not significant
                  </Tag>
                ) : null}
              </div>
              <div style={{ position: "absolute", left: 360, top: 72, width: 1280, height: 60, display: "flex", alignItems: "center", gap: 20 }}>
                <div
                  style={{
                    width: m.agent * SCALE,
                    height: 54,
                    borderRadius: 10,
                    background: C.neon,
                    boxShadow: glow(C.neon, lit ? 0.6 + focus : 0.5),
                    scale: `${gb} 1`,
                    transformOrigin: "left center",
                  }}
                />
                <div style={{ fontFamily: F.display, fontSize: 50, color: C.neon, opacity: gb, textShadow: textGlow(C.neon, 0.5) }}>+{m.agent}%</div>
              </div>
            </div>
          );
        })}

        <div
          style={{
            position: "absolute",
            left: 520 + 12 * SCALE + 210,
            top: 860,
            opacity: focus,
            translate: `0px ${(1 - focus) * 12}px`,
          }}
        >
          <Pill color={C.white} size={26}>
            18-point gap
          </Pill>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * The gap is the rest of the job. The pipeline names its stages; the strip
 * under it is an engineer's time, where writing code is a 30–40 % slice and
 * everything around it is the bigger part — the part that got heavier.
 */
export const AroundTheCode: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 0, right: 0, top: 190, display: "flex", justifyContent: "center" }}>
          <FlowChain
            delay={r(388.8)}
            stagger={5}
            nodeWidth={270}
            nodes={[
              { label: "plan", accent: C.gray },
              { label: "write", accent: C.neon },
              { label: "review", accent: C.gray },
              { label: "test", accent: C.gray },
              { label: "deploy", accent: C.gray },
            ]}
          />
        </div>
        <div style={{ position: "absolute", left: 160, top: 560 }}>
          <ShareStrip
            width={1600}
            height={150}
            title="an engineer's time"
            delay={r(391.2)}
            stagger={20}
            focus={1}
            focusAt={r(397.6)}
            slices={[
              { label: "writing code", value: 35, display: "30–40%", accent: C.neon },
              { label: "planning · review · testing · deployment", value: 65, display: "60–70%", accent: C.white },
            ]}
          />
        </div>
        <div style={{ position: "absolute", left: 160 + 1600 * 0.35 + 30, top: 820, display: "flex", alignItems: "center", gap: 16, ...rise(frame, r(397.8)) }}>
          <Icon name="alert" size={36} color={C.danger} />
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.danger }}>heavier, not faster</div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * The bottleneck as a pipe. PR cards leave the writer far faster than the
 * reviewer can take them, so a queue grows in front of review while "done"
 * ticks up slowly. Under it, the five review figures on their own sentences.
 */
const ReviewPipe: React.FC<{ t0: number }> = ({ t0 }) => {
  const frame = useCurrentFrame();
  const spawnEvery = 12;
  const spawnN = 22;
  const serveEvery = 32;
  const firstServe = t0 + 24;
  const writerX = 330;
  const gateX = 1290;
  const doneX = 1650;
  const pitch = 54;
  const served = Math.max(0, Math.floor((frame - firstServe) / serveEvery) + 1);
  const spawned = Math.max(0, Math.min(spawnN, Math.floor((frame - t0) / spawnEvery) + 1));
  const done = Math.max(0, Math.min(served, Math.floor((frame - firstServe - 22) / serveEvery) + 1));

  return (
    <>
      <div style={{ position: "absolute", left: writerX - 230, top: 260, width: 210, height: 180, borderRadius: 20, background: C.bgDeep, border: `2px solid ${C.neon}`, boxShadow: glow(C.neon, 0.7), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
        <Icon name="code" size={58} color={C.neon} />
        <Tag size={18} color={C.neon}>
          write
        </Tag>
      </div>
      <div style={{ position: "absolute", left: gateX, top: 250, width: 200, height: 200, borderRadius: 20, background: C.bgDeep, border: `2px solid ${C.danger}`, boxShadow: glow(C.danger, 0.6), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, zIndex: 2 }}>
        <Icon name="eye" size={58} color={C.danger} />
        <Tag size={18} color={C.danger}>
          review
        </Tag>
      </div>
      <div style={{ position: "absolute", left: doneX - 20, top: 260, width: 190, height: 180, borderRadius: 20, border: `2px solid ${C.white}66`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <div style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>{done}</div>
        <Tag size={18}>done</Tag>
      </div>
      <div style={{ position: "absolute", left: writerX, width: gateX - writerX, top: 345, height: 10, borderRadius: 5, background: `${C.panel}` }} />
      <Tag size={18} color={C.danger} style={{ position: "absolute", left: writerX + 20, top: 470, opacity: ramp(frame, t0 + 60, 12) }}>
        queue: {Math.max(0, spawned - served)}
      </Tag>
      {Array.from({ length: spawnN }).map((_, k) => {
        const s = t0 + k * spawnEvery;
        if (frame < s) return null;
        const v = firstServe + k * serveEvery;
        let x: number;
        let o = 1;
        if (frame >= v) {
          x = gateX + 60 + (frame - v) * 14;
          if (x > doneX + 40) return null;
          o = interpolate(x, [doneX - 40, doneX + 40], [1, 0], clamp);
        } else {
          const j = k - Math.min(served, k);
          const target = gateX - 60 - j * pitch;
          x = Math.min(writerX + (frame - s) * 28, target);
        }
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: x,
              top: 312,
              width: 44,
              height: 76,
              borderRadius: 8,
              background: C.panel,
              border: `1.5px solid ${C.neon}`,
              opacity: o,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              padding: 7,
            }}
          >
            {[0.9, 0.6, 0.8, 0.5].map((w, q) => (
              <div key={q} style={{ width: `${w * 100}%`, height: 5, borderRadius: 3, background: q === 0 ? C.neon : C.gray, opacity: 0.8 }} />
            ))}
          </div>
        );
      })}
    </>
  );
};

export const ReviewQueue: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const stats = [
    { v: "+49%", s: "time to review a PR", at: r(401.6) },
    { v: "+53%", s: "comments per PR", at: r(404.6) },
    { v: "2×", s: "PRs sent back for changes", at: r(407.4) },
    { v: "+14%", s: "engineers doing reviews", at: r(411.3) },
  ];
  const aiNo = ramp(frame, r(414.4), 12);

  return (
    <AbsoluteFill>
      <Stage>
        <ReviewPipe t0={r(401.4)} />
        <div style={{ position: "absolute", left: 100, top: 610, display: "flex", gap: 24 }}>
          {stats.map((s) => (
            <div key={s.s} style={{ width: 330, height: 220, borderRadius: 20, background: `${C.panel}CC`, border: `1.5px solid ${C.danger}88`, padding: "30px 28px", ...rise(frame, s.at) }}>
              <div style={{ fontFamily: F.display, fontSize: 76, color: C.danger, lineHeight: 1, textShadow: textGlow(C.danger, 0.5) }}>{s.v}</div>
              <div style={{ fontFamily: F.regular, fontSize: 25, color: C.white, marginTop: 18, lineHeight: 1.2 }}>{s.s}</div>
            </div>
          ))}
          <div style={{ width: 330, height: 220, borderRadius: 20, border: `2px dashed ${C.gray}88`, padding: "30px 28px", position: "relative", ...rise(frame, r(414.4)) }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Icon name="sparkle" size={48} color={C.gray} />
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.gray }}>AI review</div>
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, marginTop: 24, opacity: aiNo }}>no improvement</div>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * The last two claims of the act. The PRs did not grow: two cards of the
 * same size, before and after. And the bottleneck moved: the red ring that
 * marks it slides from the person writing to the person reading.
 */
export const BottleneckMoved: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const move = ramp(frame, r(421.4), 26);
  const ringX = interpolate(move, [0, 1], [560, 1360]);

  const pr = (label: string, at: number) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, ...rise(frame, at) }}>
      <div style={{ width: 200, height: 250, borderRadius: 14, background: C.panel, border: `1.5px solid ${C.teal}`, padding: 22, display: "flex", flexDirection: "column", gap: 14 }}>
        {[0.9, 0.7, 0.85, 0.5, 0.75, 0.6].map((w, i) => (
          <div key={i} style={{ width: `${w * 100}%`, height: 10, borderRadius: 5, background: i === 0 ? C.neon : C.gray, opacity: 0.7 }} />
        ))}
      </div>
      <Tag size={20}>{label}</Tag>
    </div>
  );

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 0, right: 0, top: 110, display: "flex", justifyContent: "center", alignItems: "center", gap: 60 }}>
          {pr("PR before", r(417.6))}
          <div style={{ fontFamily: F.display, fontSize: 110, color: C.white, ...rise(frame, r(418.4)) }}>=</div>
          {pr("PR after", r(418.0))}
        </div>

        {[
          { x: 560, label: "writes the code", icon: "code" as const },
          { x: 1360, label: "has to read it", icon: "eye" as const },
        ].map((p) => (
          <div key={p.label} style={{ position: "absolute", left: p.x - 150, top: 590, width: 300, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, ...rise(frame, r(419.9)) }}>
            <div style={{ width: 200, height: 200, borderRadius: 100, background: C.bgDeep, border: `2px solid ${C.gray}66`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <PersonGlyph size={120} color={C.white} fill={0.2} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Icon name={p.icon} size={30} color={C.gray} />
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{p.label}</div>
            </div>
          </div>
        ))}
        <div style={{ position: "absolute", left: 720, width: 480, top: 688, height: 4, background: `${C.gray}55`, opacity: ramp(frame, r(420.0), 12) }} />
        <div
          style={{
            position: "absolute",
            left: ringX - 128,
            top: 562,
            width: 256,
            height: 256,
            borderRadius: 128,
            border: `5px solid ${C.danger}`,
            boxShadow: glow(C.danger, 1.2),
            opacity: ramp(frame, r(420.2), 12),
          }}
        />
        <Tag size={22} color={C.danger} style={{ position: "absolute", left: ringX - 150, width: 300, textAlign: "center", top: 530, opacity: ramp(frame, r(420.2), 12) }}>
          bottleneck
        </Tag>
      </Stage>
    </AbsoluteFill>
  );
};
