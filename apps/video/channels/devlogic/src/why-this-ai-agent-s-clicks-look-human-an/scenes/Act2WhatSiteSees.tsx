import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { EventLog, eventBurst, type LogEvent } from "../../shared/EventLog";
import { Icon, type IconName } from "../../shared/Icons";
import { Keystrokes } from "../../shared/Keystrokes";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { PointerPath } from "../../shared/PointerPath";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { Head } from "../components/Head";
import { PageSkeleton } from "../components/PageSkeleton";
import { ProbeRow } from "../components/ProbeRow";
import { TELLS } from "../components/tells";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const kickerAt: React.CSSProperties = { position: "absolute", left: 120, top: 128 };

const card = (accent: string, lit: number): React.CSSProperties => ({
  width: 440,
  height: 440,
  borderRadius: 30,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 30,
  background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
  border: `2px solid ${accent}${lit > 0.5 ? "" : "66"}`,
  boxShadow: lit > 0 ? glow(accent, lit * 0.8) : "none",
});

/**
 * The premise as an equation: an agent is a model plus a browser. The model
 * swaps colour on the flag; then the website arrives on the right, and its
 * line of sight lands on the browser and stops short of the model.
 */
export const TwoThings: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const swapAt = r(79.0);
  const swaps = [C.teal, C.qwen, C.ai, C.minimax, C.teal];
  const step = Math.max(0, Math.min(swaps.length - 1, Math.floor((frame - swapAt) / 11)));
  const sees = interpolate(frame, [r(81.2), r(81.2) + 18], [0, 1], { ...clamp, easing: EASE });
  const blind = interpolate(frame, [r(82.2), r(82.2) + 12], [0, 1], clamp);
  const bracket = interpolate(frame, [r(74.9), r(74.9) + 16], [0, 1], { ...clamp, easing: EASE });
  const Y = 360;

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(72.7)}>dots · the premise</Kicker>
      </div>

      <div
        style={{
          position: "absolute",
          left: 140,
          top: Y - 90,
          width: 1000,
          height: 40,
          borderTop: `3px solid ${C.neon}`,
          borderLeft: `3px solid ${C.neon}`,
          borderRight: `3px solid ${C.neon}`,
          borderRadius: "16px 16px 0 0",
          opacity: bracket,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -34,
            left: "50%",
            translate: "-50% 0px",
            padding: "6px 26px",
            background: C.bg,
            fontFamily: F.bold,
            fontSize: 40,
            color: C.neon,
            whiteSpace: "nowrap",
          }}
        >
          AI agent
        </div>
      </div>

      <Reveal delay={r(75.4)} style={{ position: "absolute", left: 140, top: Y }}>
        <div style={{ ...card(C.teal, 0), opacity: 1 - blind * 0.5 }}>
          <div style={{ position: "relative", width: 190, height: 190 }}>
            {swaps.map((c, i) => (
              <div key={i} style={{ position: "absolute", inset: 0, opacity: i === step ? 1 : 0 }}>
                <VoiceOrb size={190} accent={c} />
              </div>
            ))}
          </div>
          <span style={{ fontFamily: F.bold, fontSize: 54, color: C.white }}>model</span>
          <Reveal delay={swapAt - 4} y={10}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "8px 22px",
                borderRadius: 999,
                border: `2px solid ${C.teal}`,
                fontFamily: F.mono,
                fontSize: 30,
                color: C.neon,
              }}
            >
              <Icon name="repeat" size={30} color={C.neon} />1 flag
            </div>
          </Reveal>
        </div>
      </Reveal>

      <Reveal delay={r(76.0)} y={0} style={{ position: "absolute", left: 594, top: Y + 170 }}>
        <span style={{ fontFamily: F.display, fontSize: 90, color: C.gray }}>+</span>
      </Reveal>

      <Reveal delay={r(76.4)} style={{ position: "absolute", left: 700, top: Y }}>
        <div style={card(C.neon, sees)}>
          <div
            style={{
              width: 190,
              height: 190,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: `3px solid ${C.neon}`,
              background: `${C.neon}12`,
            }}
          >
            <Icon name="globe" size={110} color={C.neon} />
          </div>
          <span style={{ fontFamily: F.bold, fontSize: 54, color: C.white }}>browser</span>
          <div style={{ height: 48 }} />
        </div>
      </Reveal>

      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <line
          x1={1400}
          y1={Y + 220}
          x2={1400 - 250 * sees}
          y2={Y + 220}
          stroke={C.neon}
          strokeWidth={4}
          strokeDasharray="14 10"
          opacity={sees}
        />
        <path
          d={`M 1440 ${Y + 330} C 1100 ${Y + 560}, 700 ${Y + 540}, 470 ${Y + 450}`}
          fill="none"
          stroke={C.gray}
          strokeWidth={3}
          strokeDasharray="6 12"
          opacity={blind * 0.6}
        />
        <g opacity={blind} transform={`translate(830 ${Y + 490})`}>
          <circle r={28} fill={C.bgDeep} stroke={C.danger} strokeWidth={4} />
          <path d="M-11 -11 L11 11 M11 -11 L-11 11" stroke={C.danger} strokeWidth={5} strokeLinecap="round" />
        </g>
      </svg>

      <Reveal delay={r(80.9)} x={30} y={0} style={{ position: "absolute", left: 1420, top: Y + 40 }}>
        <div
          style={{
            width: 360,
            height: 360,
            borderRadius: 30,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 26,
            background: `${C.bgDeep}EE`,
            border: `2px solid ${C.gray}66`,
          }}
        >
          <Icon name="eye" size={120} color={C.white} />
          <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>website</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const NOT_SENT: { icon: IconName; label: string; at: number }[] = [
  { icon: "chat", label: "your prompt", at: 86.7 },
  { icon: "sparkle", label: "model smarts", at: 87.9 },
];

/**
 * What actually crosses the wire to a site: not the prompt, not the model —
 * a log of events, landing on the words that name them.
 */
export const EventStream: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const events: LogEvent[] = [
    { type: "pointermove", at: r(91.0), detail: "x:212 y:418", trusted: true },
    ...eventBurst({
      type: "pointermove",
      at: r(92.05),
      every: 4,
      count: 4,
      trusted: true,
      detail: (i) => `x:${236 + i * 29} y:${409 - i * 6}`,
    }),
    { type: "pointerdown", at: r(93.5), detail: "button: 0", trusted: true },
    { type: "pointerup", at: r(94.6), detail: "button: 0", trusted: true },
    { type: "keydown", at: r(95.8), detail: "key: a", trusted: true },
    { type: "keyup", at: r(96.6), detail: "key: a", trusted: true },
  ];

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(83.7)}>What a site receives</Kicker>
      </div>
      <div
        style={{
          position: "absolute",
          left: 120,
          right: 120,
          top: 220,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 40, width: 520 }}>
          {NOT_SENT.map((n) => {
            const struck = interpolate(frame, [r(n.at) + 12, r(n.at) + 26], [0, 1], { ...clamp, easing: EASE });
            return (
              <Reveal key={n.label} delay={r(n.at)} x={-30} y={0}>
                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    gap: 24,
                    padding: "30px 36px",
                    borderRadius: 24,
                    background: `${C.panel}AA`,
                    border: `2px solid ${C.gray}44`,
                    opacity: 1 - struck * 0.5,
                  }}
                >
                  <Icon name={n.icon} size={56} color={C.gray} />
                  <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>{n.label}</span>
                  <div
                    style={{
                      position: "absolute",
                      left: 24,
                      right: 24,
                      top: "50%",
                      height: 5,
                      borderRadius: 3,
                      background: C.danger,
                      scale: `${struck} 1`,
                      transformOrigin: "left center",
                    }}
                  />
                </div>
              </Reveal>
            );
          })}
        </div>
        <EventLog
          events={events}
          width={1080}
          maxRows={9}
          rowHeight={66}
          size={34}
          delay={r(89.23)}
          title="what the site receives"
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The same move twice. A hand leaves a trail of samples bunched where it
 * slows; automation leaves a press with nothing before it, and a counter that
 * never leaves zero.
 */
export const Journey: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 110,
          right: 110,
          top: 180,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <Panel width={830} height={720} delay={r(98.0)} accent={C.neon}>
          <Head icon="user" color={C.neon}>
            human
          </Head>
          <PointerPath
            from={[60, 440]}
            to={[560, 150]}
            moveAt={r(98.6)}
            travel={126}
            wobble={1}
            curve={0.32}
            tickEvery={4}
            pressAt={r(103.2)}
            counter="pointermove"
            target={{ label: "Pay", width: 220, height: 84 }}
            width={750}
            height={540}
            seed={3}
            style={{ marginTop: 26 }}
          />
        </Panel>
        <Panel width={830} height={720} delay={r(104.01)} accent={C.danger}>
          <Head icon="terminal" color={C.danger}>
            automation
          </Head>
          <PointerPath
            from={null}
            to={[560, 150]}
            mode="teleport"
            moveAt={r(106.7)}
            pressAt={r(107.3)}
            crosshair
            counter="pointermove"
            target={{ label: "Pay", width: 220, height: 84 }}
            width={750}
            height={540}
            trailColor={C.danger}
            style={{ marginTop: 26 }}
          />
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The site's own view: a checkout button pressed dead centre out of nowhere,
 * with a log whose first row is already the press. Then the form field that
 * fills with no keys behind it.
 */
export const SiteSide: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const press = r(113.9);
  const zero = interpolate(frame, [r(115.79), r(115.79) + 12], [0, 1], { ...clamp, easing: EASE });
  const clicks: LogEvent[] = [
    { type: "pointerdown", at: press, detail: "x:500 y:300", trusted: true },
    { type: "pointerup", at: press + 5, detail: "x:500 y:300", trusted: true },
    { type: "click", at: press + 8, detail: "#checkout", trusted: true },
  ];
  const fill: LogEvent[] = [{ type: "input", at: r(119.6), detail: 'value: "Alex Kim"', trusted: true }];

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(108.6)}>From the site's side</Kicker>
      </div>
      <Phase from={0} to={r(117.17)}>
        <div style={{ position: "absolute", left: 110, top: 220 }}>
          <AppWindow url="shop.example.com/checkout" width={1000} height={660} delay={r(108.8)} accent={C.danger}>
            <PageSkeleton opacity={0.5} />
            <PointerPath
              from={null}
              to={[500, 300]}
              mode="teleport"
              moveAt={r(112.8)}
              pressAt={press}
              crosshair
              target={{ label: "Checkout", width: 320, height: 100 }}
              width={1000}
              height={608}
              trailColor={C.danger}
              style={{ position: "absolute", left: 0, top: 0 }}
            />
          </AppWindow>
        </div>
        <div style={{ position: "absolute", left: 1170, top: 260, display: "flex", flexDirection: "column", gap: 40 }}>
          <EventLog events={clicks} width={650} maxRows={4} rowHeight={64} size={30} delay={r(110.4)} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "22px 30px",
              borderRadius: 20,
              border: `2px solid ${C.danger}`,
              background: `${C.danger}14`,
              boxShadow: glow(C.danger, 0.4),
              fontFamily: F.mono,
              fontSize: 38,
              color: C.danger,
              opacity: zero,
              translate: `0px ${(1 - zero) * 20}px`,
            }}
          >
            <Icon name="alert" size={42} color={C.danger} />
            pointermove ×0 before it
          </div>
        </div>
      </Phase>
      <Phase from={r(117.17)} to={D + 10}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <Panel width={900} height={520} delay={r(117.2)} accent={C.danger}>
            <Head icon="keyboard">form field</Head>
            <Keystrokes
              text="Alex Kim"
              mode="paste"
              typeAt={r(119.6)}
              label="full name"
              placeholder="empty"
              cap={82}
              width={800}
              style={{ marginTop: 30 }}
            />
          </Panel>
          <EventLog events={fill} width={680} maxRows={3} rowHeight={64} size={30} delay={r(117.6)} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The browser's own confessions: three probes a detector runs, each coming
 * back positive on the sentence that names it. Act 4 brings the same rows
 * back and flips them.
 */
export const Confessions: SceneComponent = ({ start }) => {
  const r = rel(start);
  const at = [124.05, 128.73, 134.05];
  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(121.5)} accent={C.danger}>
          The browser confesses
        </Kicker>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 250,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 50,
        }}
      >
        {TELLS.map((t, i) => (
          <ProbeRow key={t.name} name={t.name} probe={t.probe} found={t.found} at={r(at[i])} width={1600} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The puppet: the smartest model sits on top as the hand, a crossbar under it,
 * and the strings running down to the browser are the three tells. On "plain
 * view" the strings light up and their names appear on them.
 */
export const Puppet: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const puppet = interpolate(frame, [r(138.1), r(138.1) + 16], [0, 1], { ...clamp, easing: EASE });
  const plain = interpolate(frame, [r(144.4), r(144.4) + 14], [0, 1], { ...clamp, easing: EASE });
  const sway = Math.sin(frame / 22) * 6;
  const bar = { y: 390, x1: 640, x2: 1280 };
  const win = { x: 610, y: 620, w: 700, h: 320 };
  const strings = [
    { top: 690, bottom: 700, label: "webdriver" },
    { top: 960, bottom: 960, label: "CDP" },
    { top: 1230, bottom: 1220, label: "globals" },
  ];
  const stringColor = plain > 0.5 ? C.danger : `${C.gray}88`;

  return (
    <AbsoluteFill>
      <Reveal delay={r(139.8)} style={{ position: "absolute", left: 960 - 95, top: 130 }}>
        <VoiceOrb size={190} accent={C.neon} />
      </Reveal>
      <Reveal delay={r(140.3)} x={30} y={0} style={{ position: "absolute", left: 1110, top: 190 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "12px 26px",
            borderRadius: 999,
            border: `2px solid ${C.neon}`,
            background: `${C.neon}14`,
            fontFamily: F.bold,
            fontSize: 38,
            color: C.neon,
          }}
        >
          <Icon name="sparkle" size={36} color={C.neon} />
          smartest model
        </div>
      </Reveal>

      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: puppet }}>
        <line x1={960} y1={320} x2={960} y2={bar.y} stroke={C.teal} strokeWidth={4} />
        <rect
          x={bar.x1 + sway}
          y={bar.y - 9}
          width={bar.x2 - bar.x1}
          height={18}
          rx={9}
          fill={C.panel}
          stroke={C.teal}
          strokeWidth={3}
        />
        {strings.map((s) => (
          <line
            key={s.label}
            x1={s.top + sway}
            y1={bar.y + 9}
            x2={s.bottom}
            y2={win.y}
            stroke={stringColor}
            strokeWidth={plain > 0.5 ? 4 : 2.5}
            style={{ filter: plain > 0.5 ? `drop-shadow(0 0 8px ${C.danger})` : undefined }}
          />
        ))}
      </svg>

      {strings.map((s, i) => {
        const chip = interpolate(frame, [r(144.4) + i * 5, r(144.4) + i * 5 + 12], [0, 1], { ...clamp, easing: EASE });
        return (
          <div
            key={s.label}
            style={{
              position: "absolute",
              left: (s.top + s.bottom) / 2,
              top: (bar.y + win.y) / 2,
              translate: `-50% ${(1 - chip) * 14 - 50}%`,
              padding: "8px 22px",
              borderRadius: 999,
              background: C.bgDeep,
              border: `2px solid ${C.danger}`,
              fontFamily: F.mono,
              fontSize: 30,
              color: C.danger,
              opacity: chip,
              whiteSpace: "nowrap",
            }}
          >
            {s.label}
          </div>
        );
      })}

      <div style={{ position: "absolute", left: win.x, top: win.y, opacity: puppet }}>
        <AppWindow width={win.w} height={win.h} url="browser" accent={C.danger} delay={r(138.1)}>
          <PageSkeleton opacity={0.5} />
        </AppWindow>
      </div>

      <Reveal delay={r(141.8)} x={30} y={0} style={{ position: "absolute", left: 1480, top: win.y + 40 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <Icon name="eye" size={110} color={C.white} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>website</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
