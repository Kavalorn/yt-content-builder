import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Phase } from "../../shared/Scene";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { StackedBars } from "../../shared/StackedBars";
import { Kicker } from "../../shared/Type";
import { C, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { WEEKLY, WEEKLY_MONTHS, WEEKLY_SHARE } from "../components/data";
import { Brand, GIT, GIT_LIGHT, GitTag, ScionMark, ramp } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const CLAUDE = "#D97757";

export const TheyHadHelp: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const blink = Math.floor(frame / 15) % 2 === 0 ? 1 : 0;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(303.79)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40, marginTop: 30 }}>
          <StackedBars
            values={WEEKLY}
            share={WEEKLY_SHARE}
            kinds={[
              { label: "Pull requests", color: GIT },
              { label: "Antique change requests", color: C.neon },
            ]}
            max={1800}
            yTicks={[0, 400, 800, 1200, 1600]}
            format={(v) => v.toLocaleString("en-US")}
            xTicks={WEEKLY_MONTHS}
            title="Changes to Scion + Antique per week"
            source="Anthropic engineering blog · redrawn"
            drawAt={r(299.7)}
            drawDuration={40}
            callouts={[{ index: WEEKLY.length - 1, label: "12,257", sub: "changes since January", at: r(301.0), dx: -360, dy: 20 }]}
            width={1600}
            height={600}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 10 }}>
            {Array.from({ length: 7 }, (_, i) => {
              const o = ramp(frame, r(300.3) + i * 2, 8);
              return (
                <div key={i} style={{ opacity: o }}>
                  <PersonGlyph size={56} color={C.neon} />
                </div>
              );
            })}
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white, marginLeft: 14, opacity: ramp(frame, r(300.8)) }}>7</span>
          </div>
        </div>
      </Phase>

      <Phase from={r(303.79)} to={r(313.35)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <Brand name="claude" size={110} delay={r(303.9)} />
            <div style={{ opacity: ramp(frame, r(304.3)) }}>
              <div style={{ fontFamily: F.bold, fontSize: 72, color: C.white }}>Claude Mythos Preview</div>
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, marginTop: 6 }}>early internal build</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <div
              style={{
                padding: "28px 36px",
                borderRadius: 20,
                border: `2px solid ${GIT_LIGHT}`,
                background: C.panelSoft,
                display: "flex",
                alignItems: "center",
                gap: 20,
                opacity: ramp(frame, r(308.0)),
              }}
            >
              <Icon name="keyboard" size={54} color={GIT_LIGHT} />
              <div>
                <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>ingestion pipeline</div>
                <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 6 }}>git → Scion · handwritten</div>
              </div>
            </div>
            <svg width={160} height={40} style={{ opacity: ramp(frame, r(309.2)) }}>
              <path d="M4,20 H140 M124,6 L144,20 L124,34" fill="none" stroke={CLAUDE} strokeWidth={4} strokeLinecap="round" />
            </svg>
            <div
              style={{
                padding: "28px 36px",
                borderRadius: 20,
                border: `2px dashed ${CLAUDE}`,
                display: "flex",
                alignItems: "center",
                gap: 20,
                opacity: ramp(frame, r(309.5)),
              }}
            >
              <Icon name="sparkle" size={54} color={CLAUDE} />
              <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>rewrite</div>
            </div>
          </div>

          <div
            style={{
              width: 760,
              padding: "20px 28px",
              borderRadius: 16,
              background: C.bgDeep,
              border: `1.5px solid ${C.panel}`,
              opacity: ramp(frame, r(311.3)),
            }}
          >
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>further instructions</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, height: 40 }}>
              <span style={{ fontFamily: F.mono, fontSize: 30, color: C.teal }}>›</span>
              <div style={{ width: 16, height: 34, background: C.white, opacity: blink }} />
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const Rewrite: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const voters = 7;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(320.55)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 60, marginTop: 20 }}>
          <SpeedupBars
            rows={[
              { label: "memory", before: 20, after: 1, beforeLabel: "handwritten", afterLabel: "rewrite", factor: "20× less", focus: true, at: r(313.5), collapseAt: r(315.3) },
              { label: "run time", before: 4, after: 1, beforeLabel: "handwritten", afterLabel: "rewrite", factor: "4× faster", focus: true, at: r(313.7), collapseAt: r(317.2) },
            ]}
            title="Ingestion pipeline"
            beforeName="handwritten"
            afterName="Claude Mythos Preview"
            beforeColor={GIT}
            afterColor={C.neon}
            width={1600}
            rowHeight={120}
            badgeWidth={240}
            delay={r(313.4)}
          />
          <div style={{ display: "flex", gap: 30 }}>
            {[
              { t: "hidden ordering rules", at: r(318.3) },
              { t: "data-structure invariants", at: r(318.9) },
            ].map((k) => {
              const o = ramp(frame, k.at);
              return (
                <div
                  key={k.t}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 18,
                    padding: "22px 30px",
                    borderRadius: 16,
                    border: `2px solid ${C.neon}`,
                    background: `${C.neon}10`,
                    opacity: o,
                    translate: `0px ${(1 - o) * 14}px`,
                  }}
                >
                  <Icon name="lock" size={40} color={C.neon} />
                  <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{k.t}</span>
                  <span style={{ marginLeft: "auto" }}>
                    <Icon name="check" size={44} color={C.neon} strokeWidth={2.6} />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Phase>

      <Phase from={r(320.55)} to={r(325.23)}>
        <div style={{ position: "relative", width: 1500, height: 720 }}>
          <svg width={1500} height={720} style={{ position: "absolute", inset: 0 }}>
            {Array.from({ length: voters }, (_, i) => {
              const x = 150 + i * 200;
              const t = ramp(frame, r(321.6) + i * 4, 12);
              return (
                <line
                  key={i}
                  x1={x}
                  y1={520}
                  x2={x + (750 - x) * t}
                  y2={520 + (210 - 520) * t}
                  stroke={CLAUDE}
                  strokeWidth={3}
                  strokeOpacity={0.8}
                />
              );
            })}
          </svg>
          <div style={{ position: "absolute", left: 750 - 80, top: 50, width: 160, display: "flex", justifyContent: "center" }}>
            <Brand name="claude" size={150} delay={r(320.7)} />
          </div>
          {Array.from({ length: voters }, (_, i) => (
            <div
              key={i}
              style={{ position: "absolute", left: 150 + i * 200 - 45, top: 530, opacity: ramp(frame, r(320.8) + i * 2) }}
            >
              <PersonGlyph size={90} color={C.neon} />
            </div>
          ))}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 660,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 44,
              color: C.white,
              opacity: ramp(frame, r(323.4)),
            }}
          >
            7 / 7 <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>engineers</span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A change card sliding from Claude to the reviewer and, on "no", back. */
const Bounce: React.FC<{ label: string; at: number; hitAt: number }> = ({ label, at, hitAt }) => {
  const frame = useCurrentFrame();
  const go = ramp(frame, at, hitAt - at, EASE_IO);
  const back = ramp(frame, hitAt + 12, 26, EASE_IO);
  const stamp = ramp(frame, hitAt, 6);
  const x = 1000 - go * 660 + back * 660;
  return (
    <div style={{ position: "absolute", left: x, top: 46, opacity: go > 0 ? 1 - back : 0 }}>
      <div
        style={{
          position: "relative",
          width: 420,
          padding: "20px 26px",
          borderRadius: 16,
          border: `2px solid ${stamp > 0 ? C.danger : CLAUDE}`,
          background: C.bgDeep,
          fontFamily: F.mono,
          fontSize: 28,
          color: C.white,
        }}
      >
        {label}
        <div
          style={{
            position: "absolute",
            right: -30,
            top: -34,
            padding: "6px 22px",
            borderRadius: 10,
            border: `4px solid ${C.danger}`,
            fontFamily: F.bold,
            fontSize: 44,
            color: C.danger,
            rotate: "-8deg",
            opacity: stamp,
            background: C.bgDeep,
          }}
        >
          NO
        </div>
      </div>
    </div>
  );
};

export const SayingNo: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const q = ramp(frame, r(326.9), 16);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 80 }}>
        <div style={{ maxWidth: 1500, textAlign: "center", opacity: q, translate: `0px ${(1 - q) * 18}px` }}>
          <div style={{ fontFamily: F.bold, fontSize: 60, lineHeight: 1.25, color: C.white }}>
            “Very often, we found that the role of the engineers was to tell Claude{" "}
            <span style={{ color: C.danger, textShadow: textGlow(C.danger, 0.7) }}>‘no.’</span>”
          </div>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 16, marginTop: 30 }}>
            <Brand name="anthropic" size={40} delay={r(327.2)} />
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>Anthropic engineering blog</span>
          </div>
        </div>

        <div style={{ position: "relative", width: 1600, height: 200, opacity: ramp(frame, r(328.3)) }}>
          <div style={{ position: "absolute", left: 60, top: 30, display: "flex", alignItems: "center", gap: 20 }}>
            <PersonGlyph size={110} color={C.neon} />
            <div style={{ width: 6, height: 150, borderRadius: 3, background: C.neon, boxShadow: glow(C.neon, 0.6) }} />
          </div>
          <div style={{ position: "absolute", right: 40, top: 54 }}>
            <Brand name="claude" size={90} delay={r(328.3)} />
          </div>
          <Bounce label="bends a core constraint" at={r(328.6)} hitAt={r(330.0)} />
          <Bounce label="+ paranoid complexity" at={r(333.7)} hitAt={r(335.0)} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const MergeQueue: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const unlock = ramp(frame, r(342.4), 14);
  const flowAt = r(344.0);
  const flowing = frame >= flowAt;
  const testsOn = ramp(frame, r(347.4), 12);
  const claudeOn = ramp(frame, r(349.3), 12);

  const GATE = 780;
  const MAIN_END = 1260;

  // before: one change through the lock at a time, the rest waiting
  const queued = Array.from({ length: 8 }, (_, i) => {
    const passed = Math.max(0, Math.floor((frame - r(340.8)) / 32));
    const k = i - passed;
    const x = k < 0 ? GATE + 40 + (-k) * 70 : GATE - 90 - k * 82;
    return { x, k };
  });

  // after: a continuous stream; tests run on what already landed
  const stream = Array.from({ length: 60 }, (_, k) => {
    const t = frame - (flowAt + k * 5);
    const x = 100 + t * 14;
    const conflict = k % 9 === 4 && frame >= r(349.3);
    return { x, t, conflict };
  });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(340.49)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <PersonGlyph size={150} color={C.neon} />
          <div
            style={{
              width: 900,
              padding: 30,
              borderRadius: 20,
              border: `2px solid ${C.panel}`,
              background: C.panelSoft,
              opacity: ramp(frame, r(337.3)),
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "16px 20px",
                borderRadius: 12,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}12`,
                boxShadow: glow(C.neon, ramp(frame, r(338.0)) * 0.5),
              }}
            >
              <Icon name="target" size={40} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>intent</span>
              <span style={{ marginLeft: "auto", opacity: ramp(frame, r(338.4)) }}>
                <Icon name="check" size={44} color={C.neon} strokeWidth={2.6} />
              </span>
            </div>
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14, opacity: 0.35 }}>
                <span style={{ width: 20, fontFamily: F.mono, fontSize: 20, color: i % 3 === 1 ? C.danger : C.neon }}>
                  {i % 3 === 1 ? "−" : "+"}
                </span>
                <div style={{ height: 12, width: 220 + ((i * 97) % 480), borderRadius: 3, background: GIT_LIGHT }} />
              </div>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={r(340.49)} to={r(353.45)}>
        <div style={{ position: "relative", width: 1720, height: 640 }}>
          <div style={{ position: "absolute", left: 0, top: 0 }}>
            <Kicker delay={r(340.6)} accent={flowing ? C.neon : GIT_LIGHT}>
              {flowing ? "test after merging" : "classic merge queue"}
            </Kicker>
          </div>

          {/* main */}
          <div style={{ position: "absolute", left: GATE, top: 330, width: MAIN_END - GATE, height: 6, borderRadius: 3, background: C.neon, boxShadow: glow(C.neon, 0.5) }} />
          <div style={{ position: "absolute", left: GATE + 10, top: 360, fontFamily: F.mono, fontSize: 26, color: C.neon }}>main</div>

          {/* the global lock */}
          <div
            style={{
              position: "absolute",
              left: GATE - 14,
              top: 230,
              width: 10,
              height: 210,
              borderRadius: 5,
              background: GIT_LIGHT,
              opacity: 1 - unlock,
            }}
          />
          <div style={{ position: "absolute", left: GATE - 40, top: 150, opacity: 1 - unlock * 0.6 }}>
            <Icon name={unlock > 0.5 ? "unlock" : "lock"} size={60} color={unlock > 0.5 ? C.danger : GIT_LIGHT} />
          </div>
          <div style={{ position: "absolute", left: GATE + 40, top: 160, fontFamily: F.mono, fontSize: 24, color: GIT_LIGHT, opacity: 1 - unlock }}>
            global lock
          </div>

          {/* before */}
          {!flowing
            ? queued.map((q, i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: q.x,
                    top: 305,
                    width: 64,
                    height: 56,
                    borderRadius: 10,
                    border: `2px solid ${q.k < 0 ? C.neon : GIT_LIGHT}`,
                    background: C.bgDeep,
                    opacity: ramp(frame, r(340.6) + i * 2) * (q.x > MAIN_END ? 0 : 1),
                  }}
                />
              ))
            : null}

          {/* after */}
          {flowing
            ? stream.map((s, k) => {
                if (s.t < 0 || s.x > MAIN_END + 360) return null;
                const red = s.conflict && s.x > 900 && s.x < 1060;
                const fixed = s.conflict && s.x >= 1060;
                return (
                  <div
                    key={k}
                    style={{
                      position: "absolute",
                      left: s.x,
                      top: 312,
                      width: 40,
                      height: 40,
                      borderRadius: 8,
                      border: `2px solid ${red ? C.danger : C.neon}`,
                      background: red ? `${C.danger}55` : fixed ? `${CLAUDE}55` : `${C.neon}22`,
                      boxShadow: red ? glow(C.danger, 0.8) : "none",
                    }}
                  />
                );
              })
            : null}

          {/* tests run on what already landed */}
          <div
            style={{
              position: "absolute",
              left: MAIN_END + 60,
              top: 250,
              width: 360,
              height: 170,
              boxSizing: "border-box",
              padding: 26,
              borderRadius: 20,
              border: `2px solid ${C.neon}`,
              background: C.panelSoft,
              opacity: testsOn,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Icon name="flask" size={44} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>tests</span>
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, marginTop: 10 }}>after merge</div>
          </div>

          <div
            style={{
              position: "absolute",
              left: 900,
              top: 470,
              display: "flex",
              alignItems: "center",
              gap: 18,
              opacity: claudeOn,
              translate: `0px ${(1 - claudeOn) * 14}px`,
            }}
          >
            <Brand name="claude" size={64} delay={r(349.3)} />
            <span style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>
              conflicts fixed <span style={{ color: CLAUDE }}>in seconds</span>
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const LOGS = [
  "GET blob 9f2c… 200",
  "seed refresh ok",
  "evict tier=memory",
  "changeset landed",
  "merge queue tick",
  "GET tree 3fa9… 200",
  "watcher: 3 edits",
  "cache miss → server",
  "p99 within budget",
  "post-merge tests ok",
];

export const Superfans: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const comps = ["scion-daemon", "scion-cache", "Antique merge queue"];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50, marginTop: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Brand name="claude" size={96} delay={r(353.6)} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 96,
              color: C.white,
              textShadow: textGlow(CLAUDE, 0.6),
              opacity: ramp(frame, r(355.5)),
              translate: `0px ${(1 - ramp(frame, r(355.5))) * 16}px`,
            }}
          >
            Superfans
          </div>
        </div>
        <div style={{ display: "flex", gap: 36 }}>
          {comps.map((name, ci) => {
            const at = r(356.7) + ci * 6;
            const o = ramp(frame, at);
            const shift = ((frame - at) * 1.6 + ci * 40) % (LOGS.length * 40);
            const hot = Math.floor((frame + ci * 23) / 50) % LOGS.length;
            return (
              <div
                key={name}
                style={{
                  width: 520,
                  borderRadius: 22,
                  border: `2px solid ${C.panel}`,
                  background: C.panelSoft,
                  overflow: "hidden",
                  opacity: o,
                  translate: `0px ${(1 - o) * 20}px`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "20px 24px", borderBottom: `1px solid ${C.panel}` }}>
                  <Brand name="claude" size={46} delay={at} />
                  <div>
                    <div style={{ fontFamily: F.mono, fontSize: 26, color: C.white }}># {name}</div>
                  </div>
                  <span style={{ marginLeft: "auto" }}>
                    <Icon name="eye" size={36} color={CLAUDE} />
                  </span>
                </div>
                <div style={{ height: 300, overflow: "hidden", padding: "10px 24px" }}>
                  <div style={{ translate: `0px ${-shift}px` }}>
                    {[...LOGS, ...LOGS, ...LOGS].map((l, i) => (
                      <div
                        key={i}
                        style={{
                          height: 40,
                          display: "flex",
                          alignItems: "center",
                          fontFamily: F.mono,
                          fontSize: 21,
                          color: i % LOGS.length === hot ? C.neon : C.gray,
                          opacity: i % LOGS.length === hot ? 1 : 0.55,
                        }}
                      >
                        {l}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, opacity: ramp(frame, r(358.5)) * 0.85 }}>
          one Claude per component · on Claude Tag
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const NotForYou: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fence = ramp(frame, r(365.7));
  const axis = ramp(frame, r(370.0), 20);
  const ideas = ["always-online clients", "server does the work", "virtual checkouts"];
  const months = 12;
  const span = ramp(frame, r(378.3), 16);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(373.13)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70, marginTop: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: ramp(frame, r(363.4)) }}>
            <Icon name="alert" size={56} color={C.qwen} />
            <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>before you migrate</span>
          </div>

          <div style={{ position: "relative", width: 1600, height: 460 }}>
            {/* Scion, fenced off, sitting over the far end of the size axis */}
            <div
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                width: 560,
                height: 250,
                boxSizing: "border-box",
                borderRadius: 24,
                border: `3px dashed ${C.danger}`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
                opacity: fence,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                <Brand name="anthropic" size={56} delay={r(365.7)} />
                <ScionMark size={60} delay={r(365.9)} />
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.danger }}>not for general use</div>
            </div>

            <div style={{ position: "absolute", left: 0, top: 260, width: 900, display: "flex", alignItems: "center", gap: 20, opacity: axis }}>
              <GitTag size={48} delay={r(370.2)} />
              <span style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>normal teams</span>
              <Icon name="check" size={44} color={C.neon} strokeWidth={2.6} />
            </div>

            <div style={{ position: "absolute", left: 0, right: 0, top: 360, opacity: axis }}>
              <div
                style={{
                  height: 14,
                  borderRadius: 7,
                  background: `linear-gradient(90deg, ${C.teal}, ${C.neon} 60%, ${C.danger})`,
                  scale: `${axis} 1`,
                  transformOrigin: "left center",
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontFamily: F.mono, fontSize: 24, color: C.gray }}>
                <span>repo size →</span>
                <span style={{ color: C.white, opacity: ramp(frame, r(371.0)) }}>truly enormous monorepos</span>
              </div>
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(373.13)} to={r(380.39)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 90 }}>
          <div style={{ position: "relative", width: 1500, height: 300 }}>
            <div style={{ position: "absolute", left: 0, top: 80 }}>
              <ScionMark size={64} delay={r(373.2)} />
            </div>
            <div
              style={{
                position: "absolute",
                right: 0,
                top: 50,
                padding: "26px 34px",
                borderRadius: 20,
                border: `2px solid ${GIT_LIGHT}`,
                background: C.panelSoft,
                display: "flex",
                alignItems: "center",
                gap: 18,
                opacity: ramp(frame, r(373.6)),
              }}
            >
              <Icon name="server" size={52} color={GIT_LIGHT} />
              <GitTag size={40} delay={r(373.6)} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>servers</span>
            </div>
            {ideas.map((idea, i) => {
              const t = ramp(frame, r(374.0) + i * 12, 30, EASE_IO);
              return (
                <div
                  key={idea}
                  style={{
                    position: "absolute",
                    left: 330 + t * 360,
                    top: 10 + i * 90,
                    padding: "10px 22px",
                    borderRadius: 999,
                    border: `2px solid ${C.neon}`,
                    background: C.bgDeep,
                    fontFamily: F.mono,
                    fontSize: 24,
                    color: C.white,
                    whiteSpace: "nowrap",
                    opacity: interpolate(t, [0, 0.1, 1], [0, 1, 1]),
                  }}
                >
                  {idea}
                </div>
              );
            })}
          </div>

          <div style={{ width: 1500, opacity: ramp(frame, r(376.6)) }}>
            <div style={{ position: "relative", display: "flex", gap: 8 }}>
              {Array.from({ length: months + 1 }, (_, m) => {
                const inSpan = m >= 6;
                return (
                  <div
                    key={m}
                    style={{
                      flex: 1,
                      height: 64,
                      borderRadius: 8,
                      background: inSpan ? `rgba(255,107,107,${0.08 + span * 0.3})` : C.panel,
                      border: `2px solid ${inSpan && span > 0 ? C.danger : "transparent"}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.mono,
                      fontSize: 20,
                      color: m === 0 ? C.neon : C.gray,
                    }}
                  >
                    {m === 0 ? "now" : `+${m}`}
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18, opacity: span }}>
              <div style={{ width: `${(7 / 13) * 100}%`, textAlign: "center", fontFamily: F.bold, fontSize: 40, color: C.danger }}>
                6–12 months · the same wall
              </div>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const Bottleneck: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stages = ["review", "merge", "CI", "source control", "deploy"];
  const open = ramp(frame, r(380.6), 20, EASE_IO);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 380,
            height: 60 + open * 140,
            borderRadius: 20,
            border: `3px solid ${C.neon}`,
            background: `${C.neon}18`,
            boxShadow: glow(C.neon, 0.4 + open * 0.4),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            opacity: ramp(frame, r(380.4)),
          }}
        >
          <Icon name="code" size={44} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>writing code</span>
        </div>
        {stages.map((s, i) => {
          const lit = ramp(frame, r(382.8) + i * 4, 10);
          return (
            <div
              key={s}
              style={{
                width: s === "source control" ? 290 : 220,
                height: 110,
                borderRadius: 18,
                border: `3px solid ${lit > 0 ? C.qwen : GIT_LIGHT}`,
                background: lit > 0 ? `rgba(255,178,63,${lit * 0.12})` : C.panelSoft,
                boxShadow: lit > 0 ? glow(C.qwen, lit * 0.6) : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 32,
                color: C.white,
                opacity: ramp(frame, r(380.8) + i * 2),
              }}
            >
              {s}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 200,
          fontFamily: F.mono,
          fontSize: 34,
          color: C.qwen,
          letterSpacing: 4,
          opacity: ramp(frame, r(383.4)),
        }}
      >
        NEXT →
      </div>
    </AbsoluteFill>
  );
};
