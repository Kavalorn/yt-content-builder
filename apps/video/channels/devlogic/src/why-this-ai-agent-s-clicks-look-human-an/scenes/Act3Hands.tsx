import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { ChapterCard } from "../../shared/ChapterCard";
import { EventLog, type LogEvent } from "../../shared/EventLog";
import { Icon } from "../../shared/Icons";
import { Keystrokes } from "../../shared/Keystrokes";
import { PointerPath } from "../../shared/PointerPath";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { DotsMark } from "../components/DotsMark";
import { Head } from "../components/Head";
import { NoteTag } from "../components/NoteTag";
import { PageSkeleton } from "../components/PageSkeleton";
import { ProbeRow } from "../components/ProbeRow";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const kickerAt: React.CSSProperties = { position: "absolute", left: 120, top: 128 };

/**
 * Chapter plate, then the thing dots refuses to do: a pre-built `click`
 * parcel heading for the page stops halfway and is crossed out.
 */
export const NoFinishedClick: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const go = interpolate(frame, [r(150.3), r(151.9)], [0, 1], { ...clamp, easing: EASE });
  const stop = interpolate(frame, [r(152.5), r(152.5) + 10], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(149.74)}>
        <ChapterCard index="03" kicker="How it works" title="The hands" />
      </Phase>
      <Phase from={r(149.74)} to={D + 10}>
        <div style={{ position: "absolute", left: 150, top: 470 }}>
          <DotsMark size={120} delay={r(149.8)} />
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          <line
            x1={560}
            y1={540}
            x2={1150}
            y2={540}
            stroke={C.gray}
            strokeWidth={3}
            strokeDasharray="12 12"
            opacity={0.5}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            left: 520 + go * 250,
            top: 470,
            padding: "26px 34px",
            borderRadius: 20,
            background: C.bgDeep,
            border: `2px solid ${stop > 0.5 ? C.danger : C.gray}`,
            fontFamily: F.mono,
            fontSize: 40,
            color: C.white,
            opacity: interpolate(frame, [r(150.0), r(150.3)], [0, 1], clamp) * (1 - stop * 0.5),
          }}
        >
          {"{ type: \"click\" }"}
        </div>
        <div
          style={{
            position: "absolute",
            left: 520 + 250 + 190,
            top: 540,
            translate: "-50% -50%",
            width: 120,
            height: 120,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `${C.bgDeep}EE`,
            border: `4px solid ${C.danger}`,
            boxShadow: glow(C.danger, 0.6),
            opacity: stop,
          }}
        >
          <Icon name="cross" size={70} color={C.danger} strokeWidth={3} />
        </div>
        <div style={{ position: "absolute", left: 1180, top: 330 }}>
          <AppWindow url="page" width={620} height={420} delay={r(149.9)}>
            <PageSkeleton opacity={0.6} />
          </AppWindow>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const FROM: [number, number] = [120, 110];
const TO: [number, number] = [790, 450];

/**
 * The pointer journey at full length: every sample of the path lands as a
 * trusted `pointermove` row in the log beside it, and only after arrival come
 * the press and the release.
 */
export const PointerJourney: SceneComponent = ({ start }) => {
  const r = rel(start);
  const moveAt = r(154.5);
  const travel = r(162.3) - moveAt;
  const every = 6;
  const count = Math.floor(travel / every);
  const moves: LogEvent[] = Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / count;
    const e = t * t * (3 - 2 * t);
    return {
      type: "pointermove",
      at: moveAt + (i + 1) * every,
      detail: `x:${Math.round(FROM[0] + (TO[0] - FROM[0]) * e + Math.sin(i * 1.7) * 6)} y:${Math.round(
        FROM[1] + (TO[1] - FROM[1]) * e + Math.cos(i * 1.3) * 5,
      )}`,
      trusted: true,
    };
  });
  const events: LogEvent[] = [
    ...moves,
    { type: "pointerdown", at: r(164.6), detail: "#search", trusted: true },
    { type: "pointerup", at: r(165.8), detail: "#search", trusted: true },
    { type: "click", at: r(166.1), detail: "#search", trusted: true },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 100, top: 190 }}>
        <AppWindow url="flights.example.com" width={1080} height={720} delay={r(154.2)}>
          <PageSkeleton opacity={0.55} />
          <PointerPath
            from={FROM}
            to={TO}
            moveAt={moveAt}
            travel={travel}
            wobble={0.8}
            curve={0.25}
            tickEvery={every}
            pressAt={r(164.6)}
            counter="pointermove"
            target={{ label: "Search", width: 280, height: 92 }}
            width={1080}
            height={640}
            seed={5}
            style={{ position: "absolute", left: 0, top: 0 }}
          />
        </AppWindow>
      </div>
      <div style={{ position: "absolute", left: 1230, top: 190 }}>
        <EventLog events={events} width={600} maxRows={10} rowHeight={60} size={27} delay={r(155.3)} />
      </div>
    </AbsoluteFill>
  );
};

const LETTERS = [173.2, 174.75, 175.6, 176.5, 177.1, 177.7];

/**
 * Typing, one cap at a time. The paste shortcut shows up only to be struck;
 * the log arrives on "each letter is its own key" with every down/up pair.
 */
export const KeyByKey: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const times = LETTERS.map((t) => r(t));
  const word = "Lisbon";
  const events: LogEvent[] = word.split("").flatMap((k, i) => [
    { type: "keydown", at: times[i], detail: `key: ${k}`, trusted: true },
    { type: "keyup", at: times[i] + 6, detail: `key: ${k}`, trusted: true },
  ]);
  const struck = interpolate(frame, [r(172.3), r(172.3) + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(167.1)}>Typing</Kicker>
      </div>
      <div style={{ position: "absolute", left: 110, top: 260, width: 900 }}>
        <Reveal delay={r(171.8)} y={14} style={{ display: "flex", justifyContent: "flex-end", marginBottom: 40 }}>
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "14px 28px",
              borderRadius: 16,
              border: `2px solid ${C.danger}88`,
              fontFamily: F.mono,
              fontSize: 34,
              color: C.gray,
              opacity: 1 - struck * 0.4,
            }}
          >
            <Icon name="file" size={34} color={C.gray} />
            paste · Ctrl+V
            <div
              style={{
                position: "absolute",
                left: 16,
                right: 16,
                top: "50%",
                height: 4,
                background: C.danger,
                scale: `${struck} 1`,
                transformOrigin: "left center",
              }}
            />
          </div>
        </Reveal>
        <Keystrokes
          text={word}
          times={times}
          label="search · city"
          placeholder="Where to?"
          cap={110}
          width={860}
          delay={r(168.9)}
        />
      </div>
      <div style={{ position: "absolute", left: 1120, top: 200 }}>
        <EventLog events={events} width={700} maxRows={10} rowHeight={62} size={30} delay={r(176.64)} />
      </div>
    </AbsoluteFill>
  );
};

const MINI = ["pointermove", "pointerdown", "pointerup", "keydown", "keyup"];

/**
 * Where the events come from decides the verdict. Browser-made on the left
 * (trusted, every one of them), script-made on the right (dimmed, false).
 * Then the page's own question in a console, the answer, and the cheapest
 * detector check flipping from "caught" to "passes".
 */
export const BrowserMade: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  const q = "event.isTrusted";
  const typed = Math.round(interpolate(frame, [r(193.1), r(194.2)], [0, q.length], clamp));
  const answer = interpolate(frame, [r(195.3), r(195.3) + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(183.6)}>The part that matters</Kicker>
      </div>

      <Phase from={0} to={r(192.9)}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 80, marginTop: 60 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
            <Head icon="globe" color={C.neon} size={34}>
              made by the browser
            </Head>
            <NoteTag
              event="pointerdown"
              field="isTrusted"
              fieldAt={r(185.6)}
              origin="origin: browser input"
              originAt={r(186.2)}
              originColor={C.neon}
              value
              valueAt={r(189.6)}
              width={760}
              delay={r(185.42)}
            />
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", width: 760 }}>
              {MINI.map((m, i) => (
                <Reveal key={m} delay={r(190.2) + i * 4} y={12}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 18px",
                      borderRadius: 999,
                      border: `2px solid ${C.neon}66`,
                      fontFamily: F.mono,
                      fontSize: 26,
                      color: C.white,
                    }}
                  >
                    {m}
                    <Icon name="check" size={26} color={C.neon} strokeWidth={2.6} />
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 34, opacity: 0.6 }}>
            <Head icon="code" color={C.danger} size={34}>
              made by a page script
            </Head>
            <NoteTag
              event="click"
              field="isTrusted"
              fieldAt={r(187.4)}
              origin="origin: page script"
              originAt={r(187.8)}
              value={false}
              valueAt={r(188.6)}
              width={640}
              delay={r(187.3)}
            />
          </div>
        </div>
      </Phase>

      <Phase from={r(192.9)} to={D + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60, marginTop: 60 }}>
          <Reveal delay={r(193.0)}>
            <div
              style={{
                width: 1600,
                borderRadius: 24,
                background: `${C.bgDeep}F2`,
                border: `1px solid ${C.panel}`,
                boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "16px 28px",
                  background: C.panel,
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: C.gray,
                }}
              >
                page console
              </div>
              <div style={{ padding: "34px 44px", display: "flex", flexDirection: "column", gap: 26 }}>
                <div style={{ fontFamily: F.mono, fontSize: 64, color: C.white }}>
                  <span style={{ color: C.gray }}>{"> "}</span>
                  {q.slice(0, typed)}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 22,
                    fontFamily: F.mono,
                    fontSize: 84,
                    color: C.neon,
                    textShadow: `0 0 26px ${C.neon}88`,
                    opacity: answer,
                    translate: `0px ${(1 - answer) * 16}px`,
                  }}
                >
                  <span style={{ color: C.gray, fontSize: 64 }}>{"< "}</span>
                  true
                  <Icon name="user" size={70} color={C.neon} />
                </div>
              </div>
            </div>
          </Reveal>
          <ProbeRow
            name="Cheapest check"
            probe="if (!e.isTrusted) block()"
            found="script click"
            clean="passes"
            at={r(198.9)}
            cleanAt={r(202.4)}
            width={1600}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The honest cost. Two lanes to the same button: the teleport's time bar is a
 * sliver, the travelling pointer's bar keeps growing until it arrives.
 */
export const Slower: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const moveAt = r(207.4);
  const travel = 78;
  const lanes = [
    { label: "teleport", icon: "terminal" as const, color: C.danger, dur: 2 },
    { label: "travel", icon: "pointer" as const, color: C.neon, dur: travel },
  ];
  const price = interpolate(frame, [r(210.1), r(210.1) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <div style={kickerAt}>
        <Kicker delay={r(205.1)}>The cost</Kicker>
      </div>
      <div
        style={{
          position: "absolute",
          left: 120,
          top: 250,
          display: "flex",
          flexDirection: "column",
          gap: 70,
        }}
      >
        {lanes.map((l, i) => {
          const bar = interpolate(frame, [moveAt, moveAt + l.dur], [0, 1], clamp);
          const w = i === 0 ? 40 : 520;
          return (
            <Reveal key={l.label} delay={r(206.84) + i * 6} y={20}>
              <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
                <div
                  style={{
                    position: "relative",
                    width: 1060,
                    height: 230,
                    borderRadius: 24,
                    background: `${C.panel}88`,
                    border: `2px solid ${l.color}55`,
                  }}
                >
                  <Head icon={l.icon} color={l.color} style={{ position: "absolute", left: 28, top: 20 }}>
                    {l.label}
                  </Head>
                  <PointerPath
                    from={[90, 140]}
                    to={[900, 130]}
                    mode={i === 0 ? "teleport" : "travel"}
                    moveAt={moveAt}
                    travel={travel}
                    wobble={0.5}
                    curve={0.06}
                    tickEvery={4}
                    ticks={i === 1}
                    target={{ label: "Go", width: 150, height: 70 }}
                    width={1060}
                    height={230}
                    trailColor={l.color}
                    style={{ position: "absolute", left: 0, top: 0 }}
                  />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <Icon name="clock" size={44} color={l.color} />
                  <div
                    style={{
                      width: w * bar,
                      height: 30,
                      borderRadius: 15,
                      background: l.color,
                      boxShadow: glow(l.color, 0.5),
                      minWidth: bar > 0 ? 12 : 0,
                    }}
                  />
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: 1230,
          top: 790,
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "14px 28px",
          borderRadius: 999,
          border: `2px solid ${C.neon}`,
          background: `${C.neon}14`,
          fontFamily: F.bold,
          fontSize: 38,
          color: C.neon,
          opacity: price,
          translate: `0px ${(1 - price) * 16}px`,
        }}
      >
        <Icon name="dollar" size={38} color={C.neon} />
        paid in time
      </div>
    </AbsoluteFill>
  );
};

/** The film's one subscribe beat; the reason is spoken, the gesture is shown. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(212.5)} pressAt={r(217.7)} style={{ scale: "1.3" }} />
    </AbsoluteFill>
  );
};
