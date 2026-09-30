import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CanaryPings } from "../../shared/CanaryPings";
import { ChatUI } from "../../shared/ChatUI";
import { ConsentBanner } from "../../shared/ConsentBanner";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { BrandInline, BrandTile, Mark, type BrandId } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";
import { PARKINSON_TITLE } from "./Act1ColdOpen";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const PROMPT = "What are the early symptoms of Parkinson's disease?";

const rand = (i: number) => {
  const s = Math.sin(i * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
};

// ── 237.19 · Reject all, and the trackers stay ───────────────────
const TrackerField: React.FC<{ cols: number; rows: number; at: number; offRatio: number; offAt: number }> = ({
  cols,
  rows,
  at,
  offRatio,
  offAt,
}) => {
  const frame = useCurrentFrame();
  const n = cols * rows;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 34px)`, gap: 10 }}>
      {Array.from({ length: n }).map((_, i) => {
        const e = interpolate(frame, [at + rand(i) * 16, at + rand(i) * 16 + 6], [0, 1], clamp);
        const goesOff = rand(i + 500) < offRatio;
        const off = goesOff && frame >= offAt + rand(i + 900) * 24;
        return (
          <div
            key={i}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: off ? C.panel : C.danger,
              boxShadow: off ? "none" : `0 0 8px ${C.danger}66`,
              opacity: e * (off ? 0.6 : 0.95),
            }}
          />
        );
      })}
    </div>
  );
};

const STILL_ADS: { id: BrandId; at: number }[] = [
  { id: "perplexity", at: 247.4 },
  { id: "deepseek", at: 248.2 },
  { id: "gemini", at: 248.8 },
  { id: "copilot", at: 249.4 },
  { id: "chatgpt", at: 250.0 },
  { id: "claude", at: 250.7 },
];

export const RejectAll: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const converge = interpolate(frame, [r(251.4), r(252.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const tileW = 260;
  const rowX = (i: number) => 960 + (i - 2.5) * tileW;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(240.78)}>
        <ConsentBanner choice="reject" pressAt={r(238.7)} delay={r(237.3)} width={1300} />
      </Phase>

      <Phase from={r(240.78)} to={r(247.3)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
            <Reveal delay={r(240.8)}>
              <div
                style={{
                  alignSelf: "flex-start",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 24px",
                  borderRadius: 999,
                  border: `2px solid ${C.neon}`,
                  fontFamily: F.bold,
                  fontSize: 28,
                  color: C.neon,
                }}
              >
                <Icon name="check" size={28} color={C.neon} strokeWidth={2.4} />
                Reject all
              </div>
            </Reveal>
            <TrackerField cols={20} rows={10} at={r(241.0)} offRatio={0.18} offAt={r(242.6)} />
          </div>
          <StatCard value="80%+" label="trackers still active" accent={C.danger} delay={r(244.4)} size={170} align="flex-start" />
        </div>
      </Phase>

      <Phase from={r(247.3)} to={r(253.66) + 20}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {STILL_ADS.map((b, i) => (
            <line
              key={b.id}
              x1={rowX(i)}
              y1={420}
              x2={rowX(i) + (960 - rowX(i)) * converge}
              y2={420 + 320 * converge}
              stroke={C.danger}
              strokeWidth={4}
              opacity={0.8}
            />
          ))}
        </svg>
        <div style={{ position: "absolute", top: 250, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          {STILL_ADS.map((b) => (
            <div key={b.id} style={{ width: tileW, display: "flex", justifyContent: "center" }}>
              <BrandTile id={b.id} size={110} nameSize={32} delay={r(b.at)} />
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 960, top: 800, translate: "-50% -50%" }}>
          <Reveal delay={r(252.3)}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "26px 44px",
                borderRadius: 24,
                border: `3px solid ${C.danger}`,
                background: "rgba(14,17,21,0.96)",
                boxShadow: glow(C.danger, 1),
              }}
            >
              <BrandInline id="googleads" size={70} nameSize={52} />
            </div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(247.4)} accent={C.danger}>after Reject all</Kicker>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 253.66 · Where rejecting works ───────────────────────────────
export const SometimesHelps: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 36 }}>
      <Reveal delay={r(253.8)}>
        <div style={{ display: "flex", alignItems: "center", gap: 30, marginBottom: 20 }}>
          <Mark id="claude" size={110} delay={r(253.8)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontFamily: F.bold, fontSize: 60, color: C.white }}>Claude</div>
            <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.neon }}>AFTER REJECT ALL</div>
          </div>
        </div>
      </Reveal>
      <ToggleRow
        label={
          <span style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark id="meta" size={50} />
            Meta pixel
          </span>
        }
        flipAt={r(257.5)}
        delay={r(256.2)}
        width={1200}
      />
      <ToggleRow
        label="Server relay · 11 ad platforms"
        icon="server"
        flipAt={r(259.2)}
        delay={r(256.6)}
        width={1200}
      />
    </AbsoluteFill>
  );
};

// ── 260.62 · Paying doesn't help, phones don't ask ───────────────
const TierPanel: React.FC<{ title: string; icon: "user" | "sparkle"; at: number; dark?: number }> = ({ title, icon, at, dark }) => (
  <Reveal delay={at}>
    <div
      style={{
        width: 560,
        padding: 44,
        boxSizing: "border-box",
        borderRadius: 28,
        border: `2px solid ${icon === "sparkle" ? C.neon : C.panel}`,
        background: "rgba(14,17,21,0.92)",
        display: "flex",
        flexDirection: "column",
        gap: 34,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.bold, fontSize: 50, color: C.white }}>
        <Icon name={icon} size={52} color={icon === "sparkle" ? C.neon : C.gray} />
        {title}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18 }}>
        {Array.from({ length: 12 }).map((_, i) => {
          const off = i === dark;
          return (
            <div
              key={i}
              style={{
                height: 90,
                borderRadius: 18,
                border: `2px solid ${off ? C.panel : C.danger}`,
                background: off ? "transparent" : `${C.danger}1c`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="eye" size={44} color={off ? C.panel : C.danger} />
            </div>
          );
        })}
      </div>
    </div>
  </Reveal>
);

export const NoWayOut: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const noBanner = interpolate(frame, [r(266.2), r(266.2) + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(265.74)}>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          <TierPanel title="Free" icon="user" at={r(262.4)} />
          <Reveal delay={r(263.6)}>
            <div style={{ fontFamily: F.bold, fontSize: 140, color: C.danger, textShadow: textGlow(C.danger, 1) }}>≈</div>
          </Reveal>
          <TierPanel title="Premium" icon="sparkle" at={r(260.8)} dark={7} />
        </div>
      </Phase>

      <Phase from={r(265.74)} to={r(271.12) + 20}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "20px 34px",
              borderRadius: 20,
              border: `2px dashed ${C.gray}88`,
              opacity: noBanner,
              translate: `${(1 - noBanner) * -20}px 0px`,
            }}
          >
            <div style={{ position: "relative" }}>
              <Icon name="cookie" size={64} color={C.gray} />
              <div style={{ position: "absolute", left: -6, right: -6, top: "50%", height: 5, background: C.danger, rotate: "-35deg", borderRadius: 3 }} />
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>No cookie banner</div>
          </div>

          <Reveal delay={r(265.8)} y={30}>
            <div
              style={{
                width: 440,
                height: 820,
                boxSizing: "border-box",
                padding: "70px 30px 40px",
                borderRadius: 60,
                border: `10px solid ${C.panel}`,
                background: C.bgDeep,
                display: "flex",
                flexDirection: "column",
                gap: 22,
                boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
              }}
            >
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Terms of Service</div>
              {[100, 94, 88, 97, 72, 90, 84, 60].map((w, i) => (
                <div key={i} style={{ height: 14, width: `${w}%`, borderRadius: 7, background: `${C.gray}33` }} />
              ))}
              <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 18 }}>
                <Reveal delay={r(268.4)}>
                  <div
                    style={{
                      height: 84,
                      borderRadius: 18,
                      background: C.neon,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.bold,
                      fontSize: 34,
                      color: C.bgDeep,
                    }}
                  >
                    Accept
                  </div>
                </Reveal>
                <Reveal delay={r(269.4)}>
                  <div
                    style={{
                      height: 84,
                      borderRadius: 18,
                      border: `2px solid ${C.gray}66`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.bold,
                      fontSize: 30,
                      color: C.gray,
                    }}
                  >
                    or no app
                  </div>
                </Reveal>
              </div>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 271.12 · The share button ────────────────────────────────────
const EyeBadge: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -50%",
        width: 84,
        height: 84,
        borderRadius: 42,
        background: C.danger,
        boxShadow: glow(C.danger, 1),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: e,
        scale: String(0.6 + e * 0.4),
      }}
    >
      <Icon name="eye" size={48} color={C.bgDeep} strokeWidth={2.4} />
    </div>
  );
};

const Courier: React.FC<{ at: number; dx: number; dy: number; children: React.ReactNode }> = ({ at, dx, dy, children }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 30], [0, 1], { ...clamp, easing: EASE_IO });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        translate: `${t * dx}px ${t * dy}px`,
        opacity: interpolate(frame, [at - 6, at], [0, 1], clamp),
      }}
    >
      {children}
    </div>
  );
};

export const ShareButton: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const flash = interpolate(frame, [r(281.2), r(281.3), r(281.9)], [0, 0.85, 0], clamp);
  // Nine trackers around the shared page.
  const ring = Array.from({ length: 9 }, (_, i) => {
    const a = (-90 + (i * 360) / 9) * (Math.PI / 180);
    return { x: 700 + Math.cos(a) * 640, y: 540 + Math.sin(a) * 440 };
  });

  const shot = (
    <div
      style={{
        width: 180,
        height: 124,
        borderRadius: 14,
        border: `3px solid ${C.white}`,
        background: C.bgDeep,
        padding: 14,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
      }}
    >
      <Icon name="image" size={30} color={C.white} />
      {[90, 70, 80].map((w, i) => (
        <div key={i} style={{ height: 10, width: `${w}%`, borderRadius: 5, background: `${C.gray}66` }} />
      ))}
    </div>
  );
  const promptChip = (
    <div
      style={{
        width: 460,
        padding: "14px 20px",
        boxSizing: "border-box",
        borderRadius: 14,
        border: `2px solid ${C.danger}`,
        background: "rgba(14,17,21,0.96)",
        fontFamily: F.mono,
        fontSize: 21,
        lineHeight: 1.35,
        color: C.white,
      }}
    >
      "{PROMPT}"
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(279.9)}>
        <div style={{ position: "absolute", left: 700, top: 540, translate: "-50% -50%" }}>
          <ChatUI
            brand="Chatbot"
            titles={["Weekend trip ideas"]}
            newTitle={PARKINSON_TITLE}
            titleAt={0}
            cps={400}
            url="chat.example/share/9f3c…"
            urlAt={r(272.8)}
            shareAt={r(271.7)}
            messages={[
              { role: "user", text: PROMPT, at: 0 },
              { role: "assistant", lines: 5, at: 0 },
            ]}
            width={1140}
            height={660}
            sidebar={330}
            delay={r(271.2)}
          />
        </div>
        {ring.map((p, i) => (
          <EyeBadge key={i} at={r(276.9) + i * 4} x={p.x} y={p.y} />
        ))}
        <div style={{ position: "absolute", left: 1500, top: 300, display: "flex", flexDirection: "column", gap: 60 }}>
          <Reveal delay={r(273.4)}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 14,
                padding: "16px 28px",
                borderRadius: 999,
                border: `3px solid ${C.danger}`,
                fontFamily: F.bold,
                fontSize: 34,
                color: C.white,
              }}
            >
              <Icon name="unlock" size={38} color={C.danger} strokeWidth={2} />
              No login
            </div>
          </Reveal>
          <StatCard value="9" label="trackers on shared pages" accent={C.danger} delay={r(277.2)} size={160} align="flex-start" />
        </div>
      </Phase>

      <Phase from={r(279.9)} to={r(287.28) + 20}>
        <div style={{ position: "absolute", left: 120, top: 250 }}>
          <ChatUI
            brand="Grok"
            titles={[]}
            newTitle={PARKINSON_TITLE}
            titleAt={0}
            cps={400}
            url="grok.com/share/c2hhcmQ…"
            shareAt={0}
            messages={[
              { role: "user", text: PROMPT, at: 0 },
              { role: "assistant", lines: 4, at: 0 },
            ]}
            width={720}
            height={580}
            sidebar={0}
            delay={r(279.95)}
          />
          <div style={{ position: "absolute", inset: 0, borderRadius: 26, background: C.white, opacity: flash }} />
        </div>

        {/* receivers */}
        {(
          [
            { id: "tiktok", y: 260 },
            { id: "meta", y: 640 },
          ] as { id: BrandId; y: number }[]
        ).map((d) => (
          <div key={d.id} style={{ position: "absolute", left: 1330, top: d.y, width: 470 }}>
            <Reveal delay={r(280.4)} x={20} y={0}>
              <div
                style={{
                  height: 180,
                  boxSizing: "border-box",
                  padding: "0 34px",
                  borderRadius: 24,
                  border: `3px solid ${C.danger}`,
                  background: "rgba(14,17,21,0.96)",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <BrandInline id={d.id} size={70} nameSize={46} />
              </div>
            </Reveal>
          </div>
        ))}

        {/* screenshot → TikTok */}
        <div style={{ position: "absolute", left: 420, top: 400 }}>
          <Courier at={r(281.8)} dx={1195} dy={-110}>
            {shot}
          </Courier>
        </div>
        {/* latest prompt, word for word → TikTok and Meta */}
        <div style={{ position: "absolute", left: 300, top: 560 }}>
          <Courier at={r(284.2)} dx={550} dy={-270}>
            {promptChip}
          </Courier>
        </div>
        <div style={{ position: "absolute", left: 300, top: 560 }}>
          <Courier at={r(284.5)} dx={550} dy={110}>
            {promptChip}
          </Courier>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 287.28 · The traps, on Grok ──────────────────────────────────
const Plant: React.FC<{ icon: "chat" | "file"; label: string; at: number }> = ({ icon, label, at }) => (
  <Reveal delay={at} y={24}>
    <div
      style={{
        width: 520,
        height: 420,
        borderRadius: 30,
        background: "rgba(14,17,21,0.92)",
        border: `2px solid ${C.panel}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 34,
      }}
    >
      <Icon name={icon} size={140} color={C.gray} strokeWidth={1.2} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 24px",
          borderRadius: 14,
          border: `2px solid ${C.neon}`,
          boxShadow: glow(C.neon, 0.7),
          fontFamily: F.mono,
          fontSize: 28,
          color: C.neon,
        }}
      >
        <Icon name="link" size={30} color={C.neon} strokeWidth={2} />
        trap link
      </div>
      <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{label}</div>
    </div>
  </Reveal>
);

export const TrapsReturn: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(293.32)}>
        <div style={{ display: "flex", gap: 80 }}>
          <Plant icon="chat" label="In chats" at={r(287.6)} />
          <Plant icon="file" label="In uploaded documents" at={r(290.9)} />
        </div>
      </Phase>

      <Phase from={r(293.32)} to={r(303.96) + 20}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <CanaryPings
              token="trap link · Grok"
              tokenSub="chats sent from Europe"
              tokenSubAt={r(299.82)}
              hits={70}
              from={r(293.9)}
              to={r(298.6)}
              groups={[
                { label: "United States", tag: "2/3 of hits", share: 2, x: 0.17, y: 0.5 },
                { label: "Elsewhere", share: 1, x: 0.83, y: 0.5, accent: C.danger },
              ]}
              focus={0}
              focusAt={r(301.4)}
              strip={["sent", "hours", "days"]}
              width={1260}
              height={600}
              delay={r(293.4)}
              seed={11}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 60, width: 360 }}>
            <StatCard value="48" label="networks" accent={C.danger} delay={r(296.4)} size={120} align="flex-start" />
            <StatCard value="4" label="continents" accent={C.danger} delay={r(297.9)} size={120} align="flex-start" />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 303.96 · Nobody knows who ────────────────────────────────────
export const WhoReads: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const opened = frame >= r(308.6);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(306.38)}>
        <Reveal delay={r(304.0)}>
          <div style={{ position: "relative", width: 360, height: 360 }}>
            <Icon name="user" size={360} color={C.panel} strokeWidth={1} />
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                paddingBottom: 90,
                fontFamily: F.bold,
                fontSize: 150,
                color: C.danger,
                textShadow: textGlow(C.danger, 1),
              }}
            >
              ?
            </div>
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(306.38)} to={r(311.04) + 20}>
        <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
          <BrandTile id="perplexity" size={150} nameSize={44} delay={r(306.5)} />
          <Reveal delay={r(307.4)}>
            <div
              style={{
                width: 620,
                padding: 40,
                boxSizing: "border-box",
                borderRadius: 28,
                background: C.panel,
                display: "flex",
                flexDirection: "column",
                gap: 24,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.bold, fontSize: 44, color: C.white }}>
                <Icon name="cross" size={44} color={C.neon} strokeWidth={2.4} />
                Don't open links
              </div>
              <div
                style={{
                  alignSelf: "flex-start",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 22px",
                  borderRadius: 14,
                  border: `2px solid ${C.neon}`,
                  fontFamily: F.mono,
                  fontSize: 28,
                  color: C.neon,
                }}
              >
                <Icon name="link" size={30} color={C.neon} strokeWidth={2} />
                trap link
              </div>
            </div>
          </Reveal>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, width: 220 }}>
            <Icon
              name="bell"
              size={120}
              color={opened ? C.danger : C.gray}
              strokeWidth={1.6}
              style={{ rotate: `${opened ? Math.sin(frame * 1.4) * 12 : 0}deg` }}
            />
            <div style={{ fontFamily: F.bold, fontSize: 64, color: C.danger, opacity: opened ? 1 : 0 }}>
              opened
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
