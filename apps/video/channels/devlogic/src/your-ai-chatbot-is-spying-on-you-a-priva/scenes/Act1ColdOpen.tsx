import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CanaryPings } from "../../shared/CanaryPings";
import { ChatUI } from "../../shared/ChatUI";
import { ConsentBanner } from "../../shared/ConsentBanner";
import { Icon } from "../../shared/Icons";
import { MirrorFork } from "../../shared/MirrorFork";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { BrandInline, type BrandId } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const PARKINSON_TITLE = "Early Parkinson's Disease Symptoms";
const OLD_CHATS = ["Weekend trip ideas", "Fix my resume bullets", "Pasta for two"];

// ── 0.00 · The app writes the title ──────────────────────────────
export const ChatTitle: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const tag = interpolate(frame, [r(6.3), r(6.3) + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ChatUI
        brand="Grok"
        titles={OLD_CHATS}
        draft="What are the early symptoms of Parkinson's disease?"
        draftAt={r(0.7)}
        sendAt={r(3.1)}
        messages={[
          { role: "user", text: "What are the early symptoms of Parkinson's disease?", at: r(3.1) },
          { role: "assistant", lines: 6, at: r(3.7) },
        ]}
        newTitle={PARKINSON_TITLE}
        titleAt={r(4.9)}
        width={1600}
        height={820}
        sidebar={470}
      />
      {/* the one thing the app did on its own */}
      <div
        style={{
          position: "absolute",
          left: 160 + 24,
          top: 130 - 64,
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "10px 22px",
          borderRadius: 999,
          background: C.neon,
          fontFamily: F.bold,
          fontSize: 26,
          color: C.bgDeep,
          opacity: tag,
          translate: `0px ${(1 - tag) * 12}px`,
          boxShadow: glow(C.neon, 1),
        }}
      >
        <Icon name="sparkle" size={26} color={C.bgDeep} strokeWidth={2.2} />
        Named by the AI
      </div>
    </AbsoluteFill>
  );
};

// ── 8.62 · The title is real ─────────────────────────────────────
export const RealTitle: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stamp = interpolate(frame, [r(8.9), r(8.9) + 8], [0, 1], { ...clamp, easing: EASE });
  const out = interpolate(frame, [r(13.0), r(15.0)], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <Reveal delay={r(8.7)} y={14}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.mono, fontSize: 26, letterSpacing: 5, color: C.gray }}>
            <Icon name="chat" size={30} color={C.gray} />
            CHAT TITLE · GROK
          </div>
        </Reveal>
        <Reveal delay={r(8.7)} y={24}>
          <div
            style={{
              padding: "56px 80px",
              borderRadius: 32,
              background: "rgba(14,17,21,0.92)",
              border: `3px solid ${C.neon}`,
              boxShadow: glow(C.neon, 1.2),
              fontFamily: F.bold,
              fontSize: 104,
              lineHeight: 1.08,
              color: C.white,
              textAlign: "center",
              maxWidth: 1500,
            }}
          >
            {PARKINSON_TITLE}
          </div>
        </Reveal>
        <Reveal delay={r(10.6)} y={14}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.regular, fontSize: 32, color: C.gray }}>
            <Icon name="file" size={34} color={C.teal} />
            Recorded in a privacy study · IMDEA Networks
          </div>
        </Reveal>

        {/* stamp */}
        <div
          style={{
            position: "absolute",
            right: -40,
            top: 20,
            padding: "10px 28px",
            border: `5px solid ${C.danger}`,
            borderRadius: 12,
            fontFamily: F.bold,
            fontSize: 54,
            letterSpacing: 8,
            color: C.danger,
            rotate: "-9deg",
            opacity: stamp,
            scale: String(1.25 - stamp * 0.25),
            textShadow: textGlow(C.danger, 0.6),
            background: "rgba(14,17,21,0.85)",
          }}
        >
          REAL
        </div>

        {/* copies of it leaving to the right */}
        {[0, 1, 2, 3, 4].map((i) => {
          const t = interpolate(frame, [r(13.0) + i * 7, r(13.0) + i * 7 + 28], [0, 1], clamp);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: "100%",
                top: 170 + (i - 2) * 46,
                width: 18,
                height: 18,
                borderRadius: 9,
                background: C.danger,
                boxShadow: glow(C.danger, 1),
                translate: `${t * 520 - 60}px 0px`,
                opacity: out * Math.min(1, t * 6, (1 - t) * 6),
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── 15.16 · Accept, and seven trackers get the title ─────────────
const Slot: React.FC<{ id?: BrandId; at: number; index: number }> = ({ id, at, index }) => {
  const frame = useCurrentFrame();
  const named = id !== undefined && frame >= at;
  const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  if (named && id) {
    return (
      <div style={{ opacity: e, translate: `${(1 - e) * 10}px 0px` }}>
        <BrandInline id={id} size={50} nameSize={32} />
      </div>
    );
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.bold, fontSize: 28, color: C.gray }}>
      <div
        style={{
          width: 50,
          height: 50,
          borderRadius: 11,
          border: `2px dashed ${C.gray}66`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.mono,
          fontSize: 22,
        }}
      >
        {index + 1}
      </div>
      Tracker
    </div>
  );
};

export const SevenTrackers: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cookie = interpolate(frame, [r(28.56), r(28.56) + 12], [0, 1], { ...clamp, easing: EASE });
  const named: { id?: BrandId; at: number }[] = [
    { id: "meta", at: r(25.82) },
    { id: "tiktok", at: r(26.28) },
    { id: "twitter", at: r(26.94) },
    { id: "googleads", at: r(27.44) },
    { at: 0 },
    { at: 0 },
    { at: 0 },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(19.2)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Kicker delay={r(15.2)}>grok.com</Kicker>
          <ConsentBanner choice="accept" pressAt={r(16.5)} delay={r(15.2)} width={1300} />
        </div>
      </Phase>

      <Phase from={r(19.2)} to={r(32.76) + 20}>
        <MirrorFork
          source="Chat title + link"
          sourceSub="after Accept all"
          width={1680}
          height={800}
          sourceWidth={400}
          nodeWidth={640}
          flowAt={r(22.4)}
          delay={r(19.4)}
          accent={C.danger}
          targets={named.map((n, i) => ({
            node: <Slot id={n.id} at={n.at} index={i} />,
            y: (i + 0.5) / 7,
            at: r(21.0) + i * 5,
            accent: n.id ? C.danger : C.gray,
            shadow: !n.id,
            tag:
              i === 0 ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "6px 16px",
                    borderRadius: 999,
                    background: C.danger,
                    fontFamily: F.bold,
                    fontSize: 22,
                    color: C.bgDeep,
                    opacity: cookie,
                    translate: `${(1 - cookie) * 12}px 0px`,
                    whiteSpace: "nowrap",
                  }}
                >
                  <Icon name="cookie" size={24} color={C.bgDeep} strokeWidth={2.2} />
                  your Meta profile
                </div>
              ) : undefined,
          }))}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 32.76 · The link is public ───────────────────────────────────
export const PublicLink: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pub = interpolate(frame, [r(35.24), r(35.24) + 10], [0, 1], { ...clamp, easing: EASE });
  const isPublic = frame >= r(35.24);

  const linkChip = (glowOn: number) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "24px 34px",
        borderRadius: 20,
        background: C.bgDeep,
        border: `3px solid ${C.neon}`,
        boxShadow: glow(C.neon, glowOn),
        fontFamily: F.mono,
        fontSize: 34,
        color: C.white,
        whiteSpace: "nowrap",
      }}
    >
      <Icon name="link" size={40} color={C.neon} strokeWidth={2} />
      grok.com/share/c2hhcmQ…
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(41.32)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 34, width: 640 }}>
            <Reveal delay={r(32.9)}>{linkChip(1)}</Reveal>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "14px 28px",
                borderRadius: 999,
                border: `3px solid ${isPublic ? C.danger : C.gray}`,
                background: isPublic ? `${C.danger}22` : "transparent",
                fontFamily: F.bold,
                fontSize: 34,
                color: isPublic ? C.danger : C.gray,
                opacity: pub,
                translate: `0px ${(1 - pub) * 14}px`,
              }}
            >
              <Icon name="globe" size={38} color={C.danger} strokeWidth={2} />
              Public by default
            </div>
            <Reveal delay={r(38.52)}>
              <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <Reveal key={i} delay={r(38.6) + i * 4} y={10}>
                    <div
                      style={{
                        width: 78,
                        height: 78,
                        borderRadius: 39,
                        background: C.panel,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name="user" size={44} color={C.gray} />
                    </div>
                  </Reveal>
                ))}
                <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, marginLeft: 8 }}>Anyone</div>
              </div>
            </Reveal>
          </div>
          <ChatUI
            brand="Grok"
            titles={[]}
            newTitle={PARKINSON_TITLE}
            titleAt={r(38.9)}
            cps={400}
            url="grok.com/share/c2hhcmQ…"
            urlAt={r(38.9)}
            shareAt={r(38.9)}
            messages={[
              { role: "user", text: "What are the early symptoms of Parkinson's disease?", at: r(39.3) },
              { role: "assistant", lines: 5, at: r(39.8) },
            ]}
            width={940}
            height={700}
            sidebar={300}
            delay={r(38.8)}
          />
        </div>
      </Phase>

      <Phase from={r(41.32)} to={r(47.08) + 20}>
        <div style={{ display: "flex", alignItems: "stretch", gap: 60 }}>
          <Reveal delay={r(41.4)}>
            <div
              style={{
                width: 700,
                height: 520,
                boxSizing: "border-box",
                padding: 48,
                borderRadius: 28,
                border: `2px dashed ${C.gray}66`,
                display: "flex",
                flexDirection: "column",
                gap: 26,
              }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 6, color: C.gray }}>A GUESS</div>
              {["health?", "age 50+?", "wellness?", "insurance?"].map((t, i) => (
                <Reveal key={t} delay={r(41.8) + i * 5} x={-14} y={0}>
                  <div
                    style={{
                      alignSelf: "flex-start",
                      display: "inline-block",
                      padding: "12px 26px",
                      borderRadius: 999,
                      border: `2px solid ${C.gray}55`,
                      fontFamily: F.regular,
                      fontSize: 34,
                      color: C.gray,
                      filter: "blur(1.5px)",
                    }}
                  >
                    {t}
                  </div>
                </Reveal>
              ))}
            </div>
          </Reveal>
          <Reveal delay={r(44.34)}>
            <div
              style={{
                width: 760,
                height: 520,
                boxSizing: "border-box",
                padding: 48,
                borderRadius: 28,
                border: `3px solid ${C.danger}`,
                background: `${C.danger}12`,
                boxShadow: glow(C.danger, 0.8),
                display: "flex",
                flexDirection: "column",
                gap: 30,
              }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 6, color: C.danger }}>THE ADDRESS</div>
              {linkChip(0.6)}
              <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: F.bold, fontSize: 40, color: C.white }}>
                <Icon name="chat" size={48} color={C.danger} />
                What you actually said
              </div>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 47.08 · Nine chatbots, nine talk to trackers ─────────────────
const AppCell: React.FC<{ at: number; hitAt: number }> = ({ at, hitAt }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  const hit = interpolate(frame, [hitAt, hitAt + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "relative",
        width: 190,
        height: 190,
        borderRadius: 38,
        background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
        border: `3px solid ${hit > 0.5 ? C.danger : C.teal}`,
        boxShadow: hit > 0.5 ? glow(C.danger, hit) : "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: e,
        translate: `0px ${(1 - e) * 20}px`,
      }}
    >
      <Icon name="chat" size={92} color={hit > 0.5 ? C.white : C.neon} strokeWidth={1.4} />
      <div
        style={{
          position: "absolute",
          right: -16,
          top: -16,
          width: 60,
          height: 60,
          borderRadius: 30,
          background: C.danger,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: hit,
          scale: String(0.5 + hit * 0.5),
        }}
      >
        <Icon name="eye" size={36} color={C.bgDeep} strokeWidth={2.4} />
      </div>
    </div>
  );
};

export const NineOfNine: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 130 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 190px)", gap: 44 }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <AppCell key={i} at={i === 4 ? r(47.2) : r(49.3) + i * 4} hitAt={r(53.6) + i * 6} />
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 44, alignItems: "flex-start" }}>
          <Reveal delay={r(51.6)}>
            <div style={{ display: "flex", gap: 20 }}>
              {[
                { icon: "globe", label: "Web" },
                { icon: "phone", label: "Android" },
              ].map((t) => (
                <div
                  key={t.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 26px",
                    borderRadius: 999,
                    border: `2px solid ${C.teal}`,
                    fontFamily: F.bold,
                    fontSize: 32,
                    color: C.white,
                  }}
                >
                  <Icon name={t.icon} size={34} color={C.neon} />
                  {t.label}
                </div>
              ))}
            </div>
          </Reveal>
          <StatCard value="9 / 9" label="talked to a tracker" accent={C.danger} delay={r(55.0)} size={190} align="flex-start" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 57.76 · Trap links ───────────────────────────────────────────
const QuietService: React.FC<{ at: number; pingAt?: number }> = ({ at, pingAt }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  const ping = pingAt === undefined ? 0 : interpolate(frame, [pingAt, pingAt + 4, pingAt + 24], [0, 1, 0], clamp);
  const pinged = pingAt !== undefined && frame >= pingAt;
  return (
    <div
      style={{
        width: 150,
        height: 170,
        borderRadius: 26,
        background: "rgba(14,17,21,0.9)",
        border: `2px solid ${ping > 0.2 ? C.danger : C.panel}`,
        boxShadow: glow(C.danger, ping),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        opacity: e,
      }}
    >
      <Icon name="link" size={56} color={C.neon} strokeWidth={1.8} />
      <div style={{ fontFamily: F.bold, fontSize: 34, color: pinged ? C.danger : C.gray }}>{pinged ? "1" : "0"}</div>
    </div>
  );
};

export const TrapLinks: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const opened = interpolate(frame, [r(62.4), r(63.2)], [0, 1], clamp);
  const bell = interpolate(frame, [r(63.2), r(63.3), r(64.2)], [0, 1, 0.3], clamp);

  return (
    <AbsoluteFill>
      {/* planting */}
      <Phase from={0} to={r(65.32)}>
        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
          <Reveal delay={r(57.9)}>
            <div
              style={{
                width: 760,
                padding: "34px 40px",
                boxSizing: "border-box",
                borderRadius: 28,
                borderBottomRightRadius: 8,
                background: C.panel,
                display: "flex",
                flexDirection: "column",
                gap: 22,
              }}
            >
              <div style={{ height: 16, width: "88%", borderRadius: 8, background: `${C.gray}44` }} />
              <div style={{ height: 16, width: "64%", borderRadius: 8, background: `${C.gray}44` }} />
              <Reveal delay={r(59.6)} y={12}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "14px 24px",
                  borderRadius: 14,
                  background: C.bgDeep,
                  border: `2px solid ${C.neon}`,
                  boxShadow: glow(C.neon, 0.8),
                  fontFamily: F.mono,
                  fontSize: 30,
                  color: C.neon,
                }}
              >
                <Icon name="link" size={34} color={C.neon} strokeWidth={2} />
                trap link
              </div>
              </Reveal>
            </div>
          </Reveal>
          <div style={{ position: "relative", width: 330, height: 6 }}>
            <div style={{ position: "absolute", inset: 0, background: C.panel, borderRadius: 3 }} />
            <div
              style={{
                position: "absolute",
                left: `${opened * 100}%`,
                top: -9,
                width: 24,
                height: 24,
                borderRadius: 12,
                background: C.danger,
                boxShadow: glow(C.danger, 1),
                opacity: opened > 0 && opened < 1 ? 1 : 0,
              }}
            />
          </div>
          <Reveal delay={r(61.0)}>
            <div
              style={{
                width: 330,
                height: 260,
                borderRadius: 28,
                background: "rgba(14,17,21,0.92)",
                border: `3px solid ${bell > 0.2 ? C.danger : C.teal}`,
                boxShadow: glow(C.danger, bell),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
              }}
            >
              <Icon name="bell" size={96} color={bell > 0.2 ? C.danger : C.neon} strokeWidth={1.6} style={{ rotate: `${Math.sin(frame * 1.3) * 14 * bell}deg` }} />
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>Researchers</div>
            </div>
          </Reveal>
        </div>
      </Phase>

      {/* a few, once */}
      <Phase from={r(65.32)} to={r(68.16)}>
        <div style={{ display: "flex", gap: 30 }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <QuietService key={i} at={r(65.4) + i * 2} pingAt={[1, 4, 6].includes(i) ? r(66.0) + i * 3 : undefined} />
          ))}
        </div>
      </Phase>

      {/* one service that would not stop */}
      <Phase from={r(68.16)} to={r(76.67) + 20}>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          <CanaryPings
            token="trap link"
            tokenSub="one service"
            hits={70}
            from={r(68.5)}
            to={r(71.8)}
            travel={12}
            strip={["sent", "hours", "days"]}
            width={1180}
            height={640}
            delay={r(68.2)}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 56, width: 400 }}>
            <StatCard value="70" label="addresses" accent={C.danger} delay={r(71.9)} size={120} align="flex-start" />
            <StatCard value="14" label="countries" accent={C.danger} delay={r(74.08)} size={120} align="flex-start" />
            <Reveal delay={r(75.36)}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <Icon name="clock" size={70} color={C.danger} strokeWidth={1.8} />
                <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>days</span>
              </div>
            </Reveal>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
