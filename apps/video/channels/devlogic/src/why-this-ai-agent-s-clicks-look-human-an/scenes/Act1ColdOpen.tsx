import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Chip } from "../../shared/Chip";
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
import { DotsMark } from "../components/DotsMark";
import { FailureTile } from "../components/FailureTile";
import { Head } from "../components/Head";
import { NoteTag } from "../components/NoteTag";
import { PageSkeleton } from "../components/PageSkeleton";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The shop page both opening scenes live on: same window, same button. */
const WIN = { x: 100, y: 210, w: 1060, h: 660 };
const BODY_H = WIN.h - 52;
const TAG = { x: 1250, y: 420, w: 580 };

const kickerAt: React.CSSProperties = { position: "absolute", left: 120, top: 128 };

/** A thread from the clicked button to the tag hanging off it. */
const Thread: React.FC<{ from: [number, number]; to: [number, number]; at: number; color?: string }> = ({
  from,
  to,
  at,
  color = C.teal,
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 20], [0, 1], { ...clamp, easing: EASE });
  const [x1, y1] = from;
  const [x2, y2] = to;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      <path
        d={`M ${x1} ${y1} C ${x1 + 160} ${y1}, ${x2 - 180} ${y2}, ${x2} ${y2}`}
        fill="none"
        stroke={color}
        strokeWidth={3}
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={1 - t}
        opacity={0.8}
      />
      <circle cx={x1} cy={y1} r={7} fill={color} opacity={t} />
    </svg>
  );
};

/**
 * Cold open. A click, and the tag the browser hangs on it. The one-word slot
 * is on screen before the word is: first empty, then flickering between the
 * two answers, then asking about the person — the viewer is holding the
 * question when the next scene names the property.
 */
export const NoteOnClick: SceneComponent = ({ start }) => {
  const r = rel(start);
  const btn: [number, number] = [560, 470];
  return (
    <AbsoluteFill>
      <AppWindow
        url="shop.example.com"
        width={WIN.w}
        height={WIN.h}
        delay={r(0.1)}
        style={{ position: "absolute", left: WIN.x, top: WIN.y }}
      >
        <PageSkeleton opacity={0.7} />
        <PointerPath
          from={[180, 150]}
          to={btn}
          moveAt={r(0.7)}
          travel={40}
          wobble={0.5}
          ticks={false}
          pressAt={r(2.2)}
          target={{ label: "Buy now", width: 300, height: 96 }}
          width={WIN.w}
          height={BODY_H}
          style={{ position: "absolute", left: 0, top: 0 }}
        />
      </AppWindow>
      <Thread
        from={[WIN.x + btn[0] + 150, WIN.y + 52 + btn[1]]}
        to={[TAG.x + 46, TAG.y + 118]}
        at={r(3.3)}
      />
      <NoteTag
        event="click"
        slotAt={r(6.18)}
        optionsAt={r(6.86)}
        askAt={r(8.28)}
        width={TAG.w}
        delay={r(3.8)}
        style={{ position: "absolute", left: TAG.x, top: TAG.y }}
      />
    </AbsoluteFill>
  );
};

const PROPS: { icon: IconName; label: string; at: number; strike?: string }[] = [
  { icon: "layers", label: "on every event", at: 15.6 },
  { icon: "eye", label: "page can read it", at: 17.7 },
  { icon: "lock", label: "scripts can't forge it", at: 18.9, strike: "e.isTrusted = true" },
];

/** The property gets its name, then the three facts that make it matter. */
export const IsTrusted: SceneComponent = ({ start }) => {
  const r = rel(start);
  const { durationInFrames: D } = useVideoConfig();
  const events: LogEvent[] = [
    ...eventBurst({
      type: "pointermove",
      at: r(15.5),
      every: 5,
      count: 5,
      trusted: true,
      detail: (i) => `x:${412 + i * 37} y:${300 + i * 11}`,
    }),
    { type: "pointerdown", at: r(17.2), detail: "#buy", trusted: true },
    { type: "pointerup", at: r(17.6), detail: "#buy", trusted: true },
    { type: "click", at: r(17.9), detail: "#buy", trusted: true },
    { type: "keydown", at: r(18.7), detail: "key: L", trusted: true },
    { type: "keyup", at: r(19.0), detail: "key: L", trusted: true },
    { type: "scroll", at: r(19.8), detail: "y: +120", trusted: true },
  ];
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(15.32)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
          <Kicker delay={r(12.4)}>DOM event property</Kicker>
          <NoteTag event="click" field="isTrusted" fieldAt={r(14.54)} optionsAt={0} askAt={0} width={900} />
        </div>
      </Phase>
      <Phase from={r(15.32)} to={D + 10}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <EventLog events={events} width={960} maxRows={8} rowHeight={64} size={32} delay={r(15.32)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 58, width: 660 }}>
            {PROPS.map((p) => (
              <Reveal key={p.label} delay={r(p.at)} x={-30} y={0}>
                <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
                  <div
                    style={{
                      width: 104,
                      height: 104,
                      borderRadius: 26,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: `2px solid ${C.neon}88`,
                      background: `${C.neon}12`,
                      boxShadow: glow(C.neon, 0.35),
                    }}
                  >
                    <Icon name={p.icon} size={58} color={C.neon} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <span style={{ fontFamily: F.bold, fontSize: 50, color: C.white }}>{p.label}</span>
                    {p.strike ? (
                      <span
                        style={{
                          fontFamily: F.mono,
                          fontSize: 32,
                          color: C.danger,
                          textDecoration: "line-through",
                          textDecorationThickness: 3,
                        }}
                      >
                        {p.strike}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The cheap click: a script injected into the page calls `.click()` on the
 * button. No cursor ever appears — the button just reacts — and the tag
 * records where the event came from before it prints the verdict.
 */
export const CheapClick: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const code = `document.querySelector("#buy").click()`;
  const typed = Math.round(interpolate(frame, [r(24.4), r(26.6)], [0, code.length], clamp));
  const fire = r(27.4);
  const hit = interpolate(frame, [fire, fire + 4, fire + 18], [0, 1, 0], clamp);
  const ripple = interpolate(frame, [fire, fire + 24], [0, 1], { ...clamp, easing: EASE });
  const wire = interpolate(frame, [fire - 12, fire], [0, 1], clamp);
  const script = interpolate(frame, [r(23.56), r(23.56) + 14], [0, 1], { ...clamp, easing: EASE });
  const btn = { x: 540, y: 170, w: 300, h: 96 };

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(21.35)} accent={C.danger}>
          AI agents · the cheap click
        </Kicker>
      </div>
      <AppWindow
        url="shop.example.com"
        width={WIN.w}
        height={WIN.h}
        delay={r(21.6)}
        style={{ position: "absolute", left: WIN.x, top: WIN.y }}
      >
        <PageSkeleton opacity={0.45} />
        <div
          style={{
            position: "absolute",
            left: btn.x - btn.w / 2,
            top: btn.y - btn.h / 2,
            width: btn.w,
            height: btn.h,
            borderRadius: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: 34,
            color: hit > 0.5 ? C.bgDeep : C.white,
            background: hit > 0.5 ? C.danger : C.panel,
            border: `2px solid ${C.danger}88`,
            boxShadow: hit > 0 ? glow(C.danger, hit) : "none",
          }}
        >
          Buy now
        </div>
        <svg width={WIN.w} height={BODY_H} style={{ position: "absolute", left: 0, top: 0 }}>
          <path
            d={`M 300 330 C 300 260, ${btn.x - 60} 300, ${btn.x} ${btn.y + btn.h / 2 + 8}`}
            fill="none"
            stroke={C.danger}
            strokeWidth={3}
            strokeDasharray="8 8"
            opacity={wire}
          />
          {ripple > 0 && ripple < 1 ? (
            <circle
              cx={btn.x}
              cy={btn.y}
              r={60 + ripple * 120}
              fill="none"
              stroke={C.danger}
              strokeWidth={3}
              opacity={1 - ripple}
            />
          ) : null}
        </svg>
        <div
          style={{
            position: "absolute",
            left: 50,
            top: 340,
            width: WIN.w - 100,
            height: 200,
            borderRadius: 18,
            border: `2px dashed ${C.danger}AA`,
            background: `${C.bgDeep}F0`,
            padding: "22px 30px",
            display: "flex",
            flexDirection: "column",
            gap: 22,
            opacity: script,
            translate: `0px ${(1 - script) * 24}px`,
          }}
        >
          <Head icon="code" color={C.danger} size={28}>
            {"<script>  injected into the page"}
          </Head>
          <div style={{ fontFamily: F.mono, fontSize: 36, color: C.white }}>
            {code.slice(0, typed)}
            <span style={{ color: C.danger, opacity: typed < code.length ? 1 : 0 }}>▍</span>
          </div>
        </div>
      </AppWindow>
      <Thread
        from={[WIN.x + btn.x + btn.w / 2, WIN.y + 52 + btn.y]}
        to={[TAG.x + 46, TAG.y - 40 + 170]}
        at={r(29.0)}
        color={C.danger}
      />
      <NoteTag
        event="click"
        field="isTrusted"
        fieldAt={r(29.3)}
        origin="origin: page script"
        originAt={r(30.0)}
        value={false}
        valueAt={r(31.3)}
        width={TAG.w}
        delay={r(29.16)}
        style={{ position: "absolute", left: TAG.x, top: TAG.y - 40 }}
      />
    </AbsoluteFill>
  );
};

/**
 * Agents that skip the script trap still move like ghosts: the pointer is
 * nowhere, then on the exact centre; the field is empty, then full. The two
 * counters stuck at zero are the tell.
 */
export const Ghosts: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(33.1)} accent={C.danger}>
          Ghost input
        </Kicker>
      </div>
      <div
        style={{
          position: "absolute",
          left: 110,
          right: 110,
          top: 210,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <Panel width={830} height={660} delay={r(33.3)} accent={C.danger}>
          <Head icon="pointer">pointer</Head>
          <PointerPath
            from={null}
            to={[375, 260]}
            mode="teleport"
            moveAt={r(38.3)}
            pressAt={r(39.4)}
            crosshair
            counter="pointermove"
            target={{ label: "Buy now", width: 280, height: 90 }}
            width={750}
            height={500}
            accent={C.neon}
            trailColor={C.danger}
            style={{ marginTop: 20 }}
          />
        </Panel>
        <Panel width={830} height={660} delay={r(40.26)} accent={C.danger}>
          <Head icon="keyboard">keyboard</Head>
          <Keystrokes
            text="Lisbon"
            mode="paste"
            typeAt={r(41.7)}
            placeholder="city"
            cap={88}
            width={700}
            style={{ marginTop: 70 }}
          />
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

const HUMAN_TRAIL: LogEvent[] = [
  ...eventBurst({
    type: "pointermove",
    at: 0,
    every: 3,
    count: 8,
    trusted: true,
    detail: (i) => `x:${120 + i * 52 + (i % 3) * 7} y:${140 + i * 30 - (i % 2) * 9}`,
  }),
  { type: "pointerdown", at: 27, detail: "#search", trusted: true },
  { type: "pointerup", at: 32, detail: "#search", trusted: true },
  { type: "click", at: 34, detail: "#search", trusted: true },
  ...["M", "i", "l", "a", "n"].flatMap((k, i) => [
    { type: "keydown", at: 42 + i * 8, detail: `key: ${k}`, trusted: true },
    { type: "keyup", at: 46 + i * 8, detail: `key: ${k}`, trusted: true },
  ]),
];

/**
 * dots enters. Same two panels as the ghosts, now with a journey and with
 * keys, then the full event log — every row trusted — set against the mark
 * your own hand gets.
 */
export const MeetDots: SceneComponent = ({ start }) => {
  const r = rel(start);
  const { durationInFrames: D } = useVideoConfig();
  const logAt = r(52.5);
  const events = HUMAN_TRAIL.map((e) => ({ ...e, at: e.at + logAt }));

  const verdict = (who: React.ReactNode, at: number) => (
    <Reveal delay={at} x={30} y={0}>
      <div
        style={{
          width: 560,
          padding: "30px 36px",
          borderRadius: 24,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: `linear-gradient(160deg, ${C.panel}EE, ${C.bgDeep}F2)`,
          border: `2px solid ${C.neon}77`,
          boxShadow: glow(C.neon, 0.4),
        }}
      >
        {who}
        <span
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontFamily: F.mono,
            fontSize: 44,
            color: C.neon,
          }}
        >
          <Icon name="check" size={42} color={C.neon} strokeWidth={2.6} />
          true
        </span>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(46.26)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <DotsMark size={240} delay={r(43.7)} />
          <div style={{ display: "flex", gap: 22 }}>
            <Chip delay={r(44.6)} size={34}>
              open source
            </Chip>
            <Chip delay={r(44.9)} size={34}>
              web agent
            </Chip>
          </div>
        </div>
      </Phase>

      <Phase from={r(46.26)} to={r(52.38)}>
        <div style={{ position: "absolute", left: 120, top: 112 }}>
          <DotsMark size={64} delay={r(46.3)} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            top: 230,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <Panel width={830} height={660} delay={r(46.3)}>
            <Head icon="pointer" color={C.neon}>
              pointer
            </Head>
            <PointerPath
              from={[70, 90]}
              to={[520, 350]}
              moveAt={r(46.9)}
              travel={56}
              wobble={1}
              tickEvery={3}
              pressAt={r(49.0)}
              counter="pointermove"
              target={{ label: "Search", width: 260, height: 88 }}
              width={750}
              height={490}
              style={{ marginTop: 20 }}
            />
          </Panel>
          <Panel width={830} height={660} delay={r(49.52)}>
            <Head icon="keyboard" color={C.neon}>
              keyboard
            </Head>
            <Keystrokes text="Milan" typeAt={r(49.9)} every={7} placeholder="city" cap={96} width={700} style={{ marginTop: 70 }} />
          </Panel>
        </div>
      </Phase>

      <Phase from={r(52.38)} to={D + 10}>
        <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
          <EventLog events={events} width={1000} maxRows={9} rowHeight={62} size={32} title="what the page received" />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
            {verdict(
              <span style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <Icon name="user" size={58} color={C.white} />
                <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>you</span>
              </span>,
              r(55.3),
            )}
            <Reveal delay={r(55.6)} y={0}>
              <span style={{ fontFamily: F.display, fontSize: 70, color: C.neon }}>=</span>
            </Reveal>
            {verdict(<DotsMark size={62} />, r(55.8))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const FAILS: { icon: IconName; label: string; kind: "load" | "challenge" | "login" | "miss"; at: number }[] = [
  { icon: "globe", label: "Page won't load", kind: "load", at: 62.88 },
  { icon: "shield", label: "Challenge", kind: "challenge", at: 63.9 },
  { icon: "lock", label: "Login expired", kind: "login", at: 65.38 },
  { icon: "target", label: "Click missed", kind: "miss", at: 66.48 },
];

/**
 * Where web agents actually fail: four browser-side failures fill the frame,
 * the model waits off to the side, and the bracket closes around the four as
 * "browser" while the model never gets its turn.
 */
export const WhereAgentsFail: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bracket = interpolate(frame, [r(67.98), r(67.98) + 16], [0, 1], { ...clamp, easing: EASE });
  const line = interpolate(frame, [r(68.3), r(69.3)], [0, 1], { ...clamp, easing: EASE });
  const blocked = interpolate(frame, [r(69.3), r(69.3) + 10], [0, 1], clamp);
  const idle = interpolate(frame, [r(69.6), r(70.3)], [0, 1], clamp);
  const ok = interpolate(frame, [r(60.8), r(60.8) + 12], [0, 1], clamp);
  const grid = { x: 150, y: 196, tile: 360, h: 330, gap: 30 };
  const gw = grid.tile * 2 + grid.gap;
  const gh = grid.h * 2 + grid.gap;

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(57.7)}>Where web agents fail</Kicker>
      </div>

      <div
        style={{
          position: "absolute",
          left: grid.x,
          top: grid.y,
          display: "grid",
          gridTemplateColumns: `${grid.tile}px ${grid.tile}px`,
          gap: grid.gap,
        }}
      >
        {FAILS.map((f) => (
          <FailureTile key={f.label} icon={f.icon} label={f.label} kind={f.kind} at={r(f.at)} width={grid.tile} />
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          left: grid.x - 22,
          top: grid.y - 22,
          width: gw + 44,
          height: gh + 44,
          borderRadius: 34,
          border: `2px solid ${C.neon}`,
          boxShadow: glow(C.neon, 0.4),
          opacity: bracket,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -30,
            left: 40,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "8px 22px",
            borderRadius: 999,
            background: C.bgDeep,
            border: `2px solid ${C.neon}`,
            fontFamily: F.bold,
            fontSize: 32,
            color: C.neon,
          }}
        >
          <Icon name="globe" size={32} color={C.neon} />
          browser
        </div>
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <line
          x1={grid.x + gw + 40}
          y1={grid.y + gh / 2}
          x2={grid.x + gw + 40 + 250 * line}
          y2={grid.y + gh / 2}
          stroke={C.gray}
          strokeWidth={4}
          strokeDasharray="12 12"
          opacity={line > 0 ? 0.8 : 0}
        />
        <g opacity={blocked} transform={`translate(${grid.x + gw + 310} ${grid.y + gh / 2})`}>
          <circle r={30} fill={C.bgDeep} stroke={C.danger} strokeWidth={4} />
          <path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke={C.danger} strokeWidth={5} strokeLinecap="round" />
        </g>
      </svg>

      <Reveal
        delay={r(59.32)}
        style={{ position: "absolute", left: 1290, top: grid.y + gh / 2 - 250 }}
      >
        <div
          style={{
            width: 480,
            height: 500,
            borderRadius: 30,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 30,
            background: `linear-gradient(160deg, ${C.panel}DD, ${C.bgDeep}EE)`,
            border: `2px solid ${C.teal}88`,
            opacity: 1 - idle * 0.55,
          }}
        >
          <VoiceOrb size={190} accent={C.teal} speed={1 - idle * 0.9} />
          <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>model</span>
          <div style={{ position: "relative", height: 56, width: 360 }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                fontFamily: F.mono,
                fontSize: 32,
                color: C.neon,
                opacity: ok * (1 - idle),
              }}
            >
              <Icon name="check" size={34} color={C.neon} strokeWidth={2.4} />
              rarely the cause
            </div>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                fontFamily: F.mono,
                fontSize: 32,
                color: C.gray,
                opacity: idle,
              }}
            >
              <Icon name="clock" size={34} color={C.gray} />
              never reached
            </div>
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
