import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ContribCalendar } from "../../shared/ContribCalendar";
import { HourGrid } from "../../shared/HourGrid";
import { Icon } from "../../shared/Icons";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { C, F, glow, textGlow } from "../../shared/theme";
import { BrandMark, Pill, ramp, rise, Stage, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const LOG = [
  { hash: "a3f9c1e", msg: "fix: retry on 429", when: "Tue 10:42", out: false },
  { hash: "7be2d04", msg: "feat: export to csv", when: "Tue 14:17", out: false },
  { hash: "c91e5aa", msg: "chore: bump deps", when: "Tue 21:48", out: true },
  { hash: "04d7f3b", msg: "fix: flaky auth test", when: "Wed 07:12", out: true },
  { hash: "e5a8b20", msg: "refactor: split service", when: "Wed 11:31", out: false },
  { hash: "9d0c6f1", msg: "feat: agent prompt tweak", when: "Sat 16:05", out: true },
  { hash: "2f61b7a", msg: "docs: update README", when: "Sun 22:30", out: true },
];

/**
 * Why this is the easy mechanism to measure: the commit log already carries
 * the time of every change. The timestamp column gets a frame of its own and
 * the out-of-hours entries turn red.
 */
export const Timestamps: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const col = ramp(frame, r(260.6), 14);
  const red = ramp(frame, r(261.6), 12);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 1500, borderRadius: 20, background: C.bgDeep, border: `1.5px solid ${C.teal}`, overflow: "hidden", ...rise(frame, r(256.0)) }}>
        <div style={{ height: 60, background: C.panel, display: "flex", alignItems: "center", gap: 10, padding: "0 24px" }}>
          {[C.danger, C.qwen, C.neon].map((c) => (
            <div key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c, opacity: 0.7 }} />
          ))}
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginLeft: 16 }}>$ git log --format=&quot;%h %s %ad&quot;</div>
        </div>
        <div style={{ position: "relative", padding: "26px 40px" }}>
          <div
            style={{
              position: "absolute",
              right: 26,
              top: 14,
              bottom: 14,
              width: 300,
              borderRadius: 14,
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.8),
              opacity: col,
            }}
          >
            <Tag size={18} color={C.neon} style={{ position: "absolute", top: -34, right: 0 }}>
              timestamp
            </Tag>
          </div>
          {LOG.map((l, i) => (
            <div key={l.hash} style={{ display: "flex", alignItems: "center", height: 70, fontFamily: F.mono, fontSize: 30, ...rise(frame, r(256.6) + i * 7, 10) }}>
              <div style={{ width: 200, color: C.qwen }}>{l.hash}</div>
              <div style={{ flex: 1, color: C.white }}>{l.msg}</div>
              <div style={{ width: 270, textAlign: "right", color: l.out && red > 0.5 ? C.danger : C.white, textShadow: l.out && red > 0.5 ? textGlow(C.danger, 0.6) : "none" }}>
                {l.when}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Multitudes' two lines, told on one punch card: first the in-hours dots
 * swell with the merged-PR gain, then activity spills out of the working
 * band in red — the line in the report that turns the win into a warning.
 */
export const MultitudesData: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const win = ramp(frame, r(275.3), 12);
  const turn = ramp(frame, r(280.17), 12);

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 130, top: 150, display: "flex", alignItems: "center", gap: 26, ...rise(frame, r(263.8)) }}>
          <BrandMark name="multitudes" size={96} delay={r(263.8)} />
          <div>
            <div style={{ fontFamily: F.bold, fontSize: 50, color: C.white }}>Multitudes</div>
            <Tag size={20} style={{ marginTop: 6 }}>
              New Zealand · team analytics
            </Tag>
          </div>
        </div>

        <div style={{ position: "absolute", left: 130, top: 330, width: 560, display: "flex", flexDirection: "column", gap: 44 }}>
          <div style={rise(frame, r(266.6))}>
            <div style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>500+</div>
            <Tag size={20}>developers</Tag>
          </div>
          <div style={rise(frame, r(270.3))}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div style={{ fontFamily: F.display, fontSize: 92, color: C.neon, textShadow: textGlow(C.neon, 0.7) }}>+27.2%</div>
              <div style={{ opacity: win * (1 - turn) }}>
                <Icon name="check" size={56} color={C.neon} strokeWidth={2.6} />
              </div>
            </div>
            <Tag size={20}>merged pull requests</Tag>
          </div>
          <div style={rise(frame, r(280.17))}>
            <div style={{ fontFamily: F.display, fontSize: 92, color: C.danger, textShadow: textGlow(C.danger, 0.7) }}>+19.6%</div>
            <Tag size={20}>commits outside working hours</Tag>
          </div>
        </div>

        <HourGrid
          cell={44}
          grow={1}
          growAt={r(270.6)}
          spill={1}
          spillAt={r(280.4)}
          delay={r(264.8)}
          style={{ position: "absolute", left: 760, top: 330 }}
        />
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * Lauren Peate's warning in her own words, then the honest caveat drawn as a
 * diagram: the dashed arrow from AI to longer hours is the one the data
 * cannot prove; the solid route underneath — interviews, pressure, longer
 * hours — is the one the engineers described.
 */
export const PeateQuote: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const split = r(296.17);
  const dash = ramp(frame, r(297.0), 22);
  const stamp = ramp(frame, r(298.6), 10);
  const solid = ramp(frame, r(304.0), 22);

  const node = (label: string, icon: "cpu" | "chat" | "bolt" | "clock", color: string, at: number, x: number, y: number) => (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 380,
        height: 130,
        borderRadius: 20,
        background: C.bgDeep,
        border: `2px solid ${color}`,
        boxShadow: glow(color, 0.5),
        display: "flex",
        alignItems: "center",
        gap: 22,
        padding: "0 28px",
        ...rise(frame, at),
      }}
    >
      <Icon name={icon} size={52} color={color} strokeWidth={1.8} />
      <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, lineHeight: 1.1 }}>{label}</div>
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={split}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <QuoteBlock source="Lauren Peate · founder & CEO, Multitudes" delay={r(285.7)} size={68}>
            If that out-of-hours work is going up, it&apos;s not good for the person. It can lead to burnout.
          </QuoteBlock>
        </AbsoluteFill>
      </Phase>
      <Phase from={split} to={r(309.39)}>
        <Stage>
          {node("AI", "cpu", C.neon, split + 2, 180, 250)}
          {node("longer hours", "clock", C.danger, split + 8, 1360, 470)}
          {node("interviews", "chat", C.white, r(301.6), 180, 690)}
          {node("pressure to get more done", "bolt", C.qwen, r(302.8), 770, 690)}
          <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
            <path
              d="M 560 315 C 900 315, 1100 420, 1360 520"
              fill="none"
              stroke={C.gray}
              strokeWidth={4}
              strokeDasharray="14 12"
              opacity={dash}
            />
            <path d="M 560 755 L 770 755" fill="none" stroke={C.white} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ramp(frame, r(303.0), 14)} />
            <path d="M 1150 720 C 1250 680, 1290 620, 1360 580" fill="none" stroke={C.danger} strokeWidth={5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - solid} style={{ filter: `drop-shadow(0 0 8px ${C.danger})` }} />
          </svg>
          <div
            style={{
              position: "absolute",
              left: 880,
              top: 300,
              rotate: "-6deg",
              opacity: stamp,
              translate: `0px ${(1 - stamp) * -16}px`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 24px", borderRadius: 12, border: `3px solid ${C.gray}`, background: C.bgDeep }}>
              <BrandMark name="multitudes" size={40} />
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>not proven</div>
            </div>
          </div>
        </Stage>
      </Phase>
    </AbsoluteFill>
  );
};

/** 27 October 2026 as a cell index on a Sunday-first 2026 calendar (1 Jan is a Thursday). */
const OCT_27 = 303;

/**
 * Orestis's calendar again, read for the empty weekdays. A 2022–2025 year
 * has 40 to 46 of them, outlined; then the grid becomes 2026 to 27 October
 * and they fill in one by one until 18 are left, while the ordinary days get
 * darker. The note under it keeps the honest reading: empty means no
 * recorded activity, not a day off.
 */
export const EmptyDays: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const now = r(321.15);
  const fillOver = 70;
  const left = Math.round(interpolate(frame, [now + 6, now + 6 + fillOver], [44, 18], clamp));
  const is26 = frame >= now;

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: 160, top: 140, display: "flex", alignItems: "center", gap: 22, ...rise(frame, r(309.6)) }}>
          <BrandMark name="github" size={64} delay={r(309.6)} />
          <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>contribution calendar</div>
          <div style={{ marginLeft: 30, position: "relative", height: 50, width: 400 }}>
            <div style={{ position: "absolute", left: 0, top: 4, opacity: ramp(frame, r(313.4), 12) * (1 - ramp(frame, now, 10)) }}>
              <Pill color={C.gray} size={22}>
                2022 – 2025 · each year
              </Pill>
            </div>
            <div style={{ position: "absolute", left: 0, top: 4, opacity: ramp(frame, now, 10) }}>
              <Pill color={C.neon} size={22}>
                2026 · to Oct 27
              </Pill>
            </div>
          </div>
        </div>

        <ContribCalendar
          empty={44}
          emptyTo={18}
          fillAt={now + 6}
          fillOver={fillOver}
          until={OCT_27}
          untilAt={now}
          heat={0.15}
          heatTo={0.6}
          heatAt={r(324.6)}
          cell={24}
          gap={5}
          delay={r(310.0)}
          style={{ position: "absolute", left: 140, top: 270 }}
        />

        <div style={{ position: "absolute", left: 160, top: 620, display: "flex", gap: 120 }}>
          <div style={rise(frame, r(313.6))}>
            <Tag size={20}>weekdays with zero activity</Tag>
            <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginTop: 10 }}>
              <div style={{ fontFamily: F.display, fontSize: 110, color: is26 ? C.neon : C.danger, lineHeight: 1, textShadow: textGlow(is26 ? C.neon : C.danger, 0.6) }}>
                {is26 ? left : "40–46"}
              </div>
            </div>
          </div>
          <div style={rise(frame, r(324.41))}>
            <Tag size={20}>typical weekday</Tag>
            <div style={{ display: "flex", alignItems: "baseline", gap: 26, marginTop: 10 }}>
              <div style={{ fontFamily: F.display, fontSize: 110, color: C.gray, lineHeight: 1 }}>3–4</div>
              <div style={{ fontFamily: F.display, fontSize: 70, color: C.gray }}>→</div>
              <div style={{ fontFamily: F.display, fontSize: 110, color: C.white, lineHeight: 1, textShadow: textGlow(C.neon, 0.6) }}>7</div>
            </div>
            <Tag size={18} style={{ marginTop: 10 }}>
              contributions
            </Tag>
          </div>
        </div>

        <div style={{ position: "absolute", left: 160, top: 900, ...rise(frame, r(328.4)) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 26, height: 26, borderRadius: 5, border: `2px solid ${C.danger}`, background: C.bgDeep }} />
            <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
              empty <span style={{ color: C.gray }}>= no recorded activity, not a day off</span>
            </div>
          </div>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};

/**
 * No announcement, just the gaps going. The official hours stay a dashed
 * box that never moves; quick prompts land around it one at a time until the
 * day's activity runs from early morning to near midnight.
 */
export const GapsFilled: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);
  const X0 = 210;
  const W = 1500;
  const h0 = 6;
  const h1 = 24;
  const hx = (h: number) => X0 + ((h - h0) / (h1 - h0)) * W;
  const blips = Array.from({ length: 34 }).map((_, i) => {
    const s = Math.sin(i * 91.7) * 43758.5;
    const f = s - Math.floor(s);
    const h = i % 3 === 0 ? 6.6 + f * 2.2 : i % 3 === 1 ? 18.2 + f * 5.2 : 12 + f * 1.1;
    return { h, at: r(337.6) + i * 3 };
  });

  return (
    <AbsoluteFill>
      <Stage>
        <div style={{ position: "absolute", left: hx(9), width: hx(18) - hx(9), top: 380, height: 220, borderRadius: 18, border: `2.5px dashed ${C.white}88`, ...rise(frame, r(335.3)) }}>
          <Tag size={20} color={C.white} style={{ position: "absolute", left: 20, top: -40 }}>
            official hours
          </Tag>
        </div>
        <div style={{ position: "absolute", left: hx(9) + 14, width: hx(18) - hx(9) - 28, top: 450, height: 80, borderRadius: 12, background: `${C.teal}66`, ...rise(frame, r(335.6)) }} />
        {blips.map((b, i) => {
          const e = ramp(frame, b.at, 6);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: hx(b.h) - 9,
                top: 450,
                width: 18,
                height: 80,
                borderRadius: 6,
                background: C.neon,
                boxShadow: glow(C.neon, 0.8),
                opacity: e,
                scale: `1 ${e}`,
              }}
            />
          );
        })}
        <div style={{ position: "absolute", left: X0, width: W, top: 640, height: 2, background: `${C.gray}66` }} />
        {[6, 9, 12, 15, 18, 21, 24].map((h) => (
          <div key={h} style={{ position: "absolute", left: hx(h) - 40, width: 80, top: 660, textAlign: "center", fontFamily: F.mono, fontSize: 22, color: C.gray }}>
            {`${String(h).padStart(2, "0")}:00`}
          </div>
        ))}
        <div style={{ position: "absolute", left: 0, right: 0, top: 790, display: "flex", justifyContent: "center", ...rise(frame, r(337.8)) }}>
          <Pill color={C.neon} size={26}>
            <Icon name="chat" size={28} color={C.neon} />
            {blips.filter((b) => frame >= b.at).length} prompts
          </Pill>
        </div>
      </Stage>
    </AbsoluteFill>
  );
};
