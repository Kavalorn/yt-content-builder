import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { PeopleGrid, PersonGlyph } from "../../shared/PeopleGrid";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Waveform } from "../../shared/Waveform";
import { BrandMark, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { ToolChart } from "../components/ToolChart";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * BCG's oversight numbers as three columns over a common baseline: the dashed
 * line is the low-oversight level, and each column rises above it by the
 * reported increase.
 */
export const OversightCost: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const gauges = [
    { label: "mental effort", v: 14, at: r(442.4) },
    { label: "mental fatigue", v: 12, at: r(443.9) },
    { label: "information overload", v: 19, at: r(445.6) },
  ];
  const baseH = 300;
  const unit = 13;
  const floor = 860;

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 140, top: 150, display: "flex", alignItems: "center", gap: 26, ...rise(frame, r(425.8)) }}>
          <BrandMark name="bcg" size={100} delay={r(425.8)} />
          <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white, lineHeight: 1.1 }}>
            Boston
            <br />
            Consulting Group
          </div>
        </div>
        <div style={{ position: "absolute", left: 140, top: 430, ...rise(frame, r(432.9)) }}>
          <div style={{ fontFamily: F.display, fontSize: 150, color: C.white, lineHeight: 1, textShadow: textGlow(C.neon, 0.5) }}>1,488</div>
          <Tag size={22} style={{ marginTop: 14 }}>
            full-time US workers
          </Tag>
          <Tag size={17} style={{ marginTop: 34, opacity: 0.8 }}>
            reported by Fortune · Mar 2026
          </Tag>
        </div>

        <div style={{ position: "absolute", left: 860, top: 180, display: "flex", alignItems: "center", gap: 16, ...rise(frame, r(437.4)) }}>
          <Icon name="eye" size={40} color={C.danger} />
          <Tag size={22} color={C.danger}>
            heavy AI oversight
          </Tag>
        </div>
        <div style={{ position: "absolute", left: 830, width: 960, top: floor - baseH, borderTop: `2px dashed ${C.gray}`, opacity: ramp(frame, r(438.6), 12) * 0.7 }} />
        <Tag size={16} style={{ position: "absolute", left: 830, top: floor - baseH + 10, opacity: ramp(frame, r(438.6), 12) }}>
          light oversight
        </Tag>
        {gauges.map((g, i) => {
          const x = 900 + i * 300;
          const enter = ramp(frame, r(438.8) + i * 5, 16);
          const up = ramp(frame, g.at, 20);
          const h = baseH + g.v * unit * up;
          return (
            <div key={g.label} style={{ position: "absolute", left: x, top: 0, width: 220, height: 1080, opacity: enter }}>
              <div style={{ position: "absolute", top: floor - baseH, width: 220, height: baseH, background: `${C.teal}55` }} />
              <div style={{ position: "absolute", top: floor - h, width: 220, height: h - baseH, borderRadius: "14px 14px 0 0", background: C.danger, boxShadow: glow(C.danger, 0.6 * up) }} />
              <div style={{ position: "absolute", top: floor - h - 84, width: 220, textAlign: "center", fontFamily: F.display, fontSize: 64, color: C.danger, opacity: up, textShadow: textGlow(C.danger, 0.6) }}>+{g.v}%</div>
              <div style={{ position: "absolute", top: floor + 18, width: 220, textAlign: "center", fontFamily: F.bold, fontSize: 26, color: C.white, lineHeight: 1.15 }}>{g.label}</div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 830, width: 960, top: floor, height: 2, background: `${C.gray}66` }} />
      </Stage>
    </AbsoluteFill>
  );
};

const CODE = [0.82, 0.6, 0.74, 0.45, 0.9, 0.66, 0.52, 0.78, 0.4];

/**
 * What brain fry feels like, without a word of it on screen: the editor
 * blurs, a buzz sits over it, the person steps back from the desk, and small
 * mistakes start stacking in the gutter. Then the name researchers gave it.
 */
export const Fog: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(459.23);
  const fog = interpolate(frame, [r(451.2), r(453.6)], [0, 7], clamp);
  const walk = ramp(frame, r(453.8), 22);
  const errors = [1, 3, 4, 6, 8];

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          <div style={{ position: "absolute", left: 160, top: 200, width: 960, height: 640, borderRadius: 20, background: C.bgDeep, border: `1.5px solid ${C.teal}`, overflow: "hidden", ...rise(frame, r(451.0)) }}>
            <div style={{ height: 54, background: C.panel, display: "flex", alignItems: "center", gap: 10, padding: "0 22px" }}>
              {[C.danger, C.qwen, C.neon].map((c) => (
                <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c, opacity: 0.7 }} />
              ))}
              <Tag size={18} style={{ marginLeft: 14 }}>
                model output · to review
              </Tag>
            </div>
            <div style={{ padding: "30px 40px", display: "flex", flexDirection: "column", gap: 26, filter: `blur(${fog}px)` }}>
              {CODE.map((w, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 20 }}>
                  <div style={{ width: 40, fontFamily: F.mono, fontSize: 20, color: C.gray }}>{i + 1}</div>
                  <div style={{ width: `${w * 80}%`, height: 16, borderRadius: 8, background: i % 3 === 0 ? C.neon : C.gray, opacity: 0.6 }} />
                </div>
              ))}
            </div>
            {errors.map((row, k) => (
              <div key={row} style={{ position: "absolute", right: 40, top: 54 + 30 + row * 42 - 6, ...rise(frame, r(456.6) + k * 8, 8) }}>
                <Icon name="cross" size={36} color={C.danger} strokeWidth={2.6} />
              </div>
            ))}
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 30, display: "flex", justifyContent: "center", opacity: ramp(frame, r(451.8), 14) * 0.85 }}>
              <Waveform bars={48} width={820} height={90} color={C.danger} amplitude={1} speed={2.4} robotic seed="buzz" />
            </div>
          </div>
          <div style={{ position: "absolute", left: 1220, top: 380, translate: `${walk * 360}px 0px`, opacity: ramp(frame, r(451.0), 12) }}>
            <PersonGlyph size={240} color={C.white} fill={0.2} />
          </div>
          <div style={{ position: "absolute", left: 1200, top: 680, opacity: walk }}>
            <Tag size={20}>away from the screen</Tag>
          </div>
        </Stage>
      </Phase>
      <Phase from={split} to={r(465.33)}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 40 }}>
          <div style={{ fontFamily: F.display, fontSize: 170, color: C.white, lineHeight: 1, ...rise(frame, split + 2) }}>
            AI <span style={{ color: C.danger, textShadow: textGlow(C.danger, 1) }}>brain fry</span>
          </div>
          <div style={{ display: "flex", gap: 30, marginTop: 40 }}>
            {(["chat", "code", "terminal", "sparkle", "cpu"] as IconName[]).map((n, i) => (
              <div key={n} style={{ width: 110, height: 110, borderRadius: 24, background: C.panel, border: `1.5px solid ${C.teal}`, display: "flex", alignItems: "center", justifyContent: "center", ...rise(frame, r(462.2) + i * 4) }}>
                <Icon name={n} size={54} color={C.neon} />
              </div>
            ))}
          </div>
          <Tag size={20} style={rise(frame, r(462.6))}>
            your toolchain
          </Tag>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

/** The toolchain finding at full size: up with each tool to three, then the cliff. */
export const ToolCliff: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <ToolChart at={r(465.5)} cliffAt={r(469.3)} />
    </AbsoluteFill>
  );
};

/** Julie Bedard, in her own words. */
export const BedardQuote: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <QuoteBlock source="Julie Bedard · managing director & partner, BCG" delay={r(471.5)} size={60} maxWidth={1560}>
        People were using the tool and getting a lot more done, but also feeling like they were reaching the limits
        of their brain power, like there were too many decisions to make.
      </QuoteBlock>
    </AbsoluteFill>
  );
};

/**
 * Intent to quit as two hundred-person grids, so 34 against 25 is counted
 * rather than compared as two numbers. Then the cost leaving the one head:
 * three ripples out to decisions, errors and people walking out.
 */
export const QuitIntent: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(493.67);
  const ripple = (frame - split) % 45;

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <Stage>
          <div style={{ position: "absolute", left: 0, right: 0, top: 130, display: "flex", justifyContent: "center", alignItems: "center", gap: 18, ...rise(frame, r(483.2)) }}>
            <Icon name="alert" size={40} color={C.qwen} />
            <Tag size={24} color={C.qwen}>
              active intention to quit
            </Tag>
          </div>
          {[
            { label: "with brain fry", v: 34, color: C.danger, x: 220, at: r(486.6) },
            { label: "without", v: 25, color: C.white, x: 1020, at: r(489.8) },
          ].map((g) => (
            <div key={g.label} style={{ position: "absolute", left: g.x, top: 250, width: 680, ...rise(frame, g.at - 6) }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginBottom: 26 }}>
                <div style={{ fontFamily: F.display, fontSize: 110, color: g.color, lineHeight: 1, textShadow: textGlow(g.color, 0.5) }}>{g.v}%</div>
                <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{g.label}</div>
              </div>
              <PeopleGrid cols={10} rows={10} cell={50} gap={8} legend={false} sweep={24} delay={g.at - 6} groups={[{ count: g.v, color: g.color, fill: 0.85, at: g.at }]} />
            </div>
          ))}
        </Stage>
      </Phase>
      <Phase from={split} to={r(501.52)}>
        <Stage>
          <div style={{ position: "absolute", left: 960 - 160, top: 300, width: 320, height: 320, borderRadius: 160, background: C.bgDeep, border: `2px solid ${C.danger}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: glow(C.danger, 0.6), ...rise(frame, split + 2) }}>
            <PersonGlyph size={200} color={C.white} fill={0.2} />
          </div>
          {[0, 15, 30].map((o) => {
            const p = ((ripple + o) % 45) / 45;
            return (
              <div
                key={o}
                style={{
                  position: "absolute",
                  left: 960 - 160 - p * 220,
                  top: 300 - p * 220,
                  width: 320 + p * 440,
                  height: 320 + p * 440,
                  borderRadius: "50%",
                  border: `2px solid ${C.danger}`,
                  opacity: (1 - p) * 0.5 * ramp(frame, split + 6, 12),
                }}
              />
            );
          })}
          {[
            { label: "worse decisions", icon: "target" as const, x: 170, y: 760, at: r(497.6) },
            { label: "more errors", icon: "cross" as const, x: 760, y: 820, at: r(498.6) },
            { label: "good people leave", icon: "users" as const, x: 1350, y: 760, at: r(499.6) },
          ].map((c) => (
            <div key={c.label} style={{ position: "absolute", left: c.x, top: c.y, ...rise(frame, c.at) }}>
              <Pill color={C.danger} size={34}>
                <Icon name={c.icon} size={40} color={C.danger} strokeWidth={2} />
                {c.label}
              </Pill>
            </div>
          ))}
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};
