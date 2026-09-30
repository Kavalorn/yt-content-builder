import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { HashJoin } from "../../shared/HashJoin";
import { IdBundle } from "../../shared/IdBundle";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ServerSideRelay } from "../../shared/ServerSideRelay";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { C, EASE, EASE_IO, F, glow } from "../../shared/theme";
import { BrandInline, BrandTile, Mark, type BrandId } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";
import { PARKINSON_TITLE } from "./Act1ColdOpen";
import { MORTGAGE_TITLE } from "./Act2TheStudy";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ── 160.46 · A clue becomes a profile ────────────────────────────
const Tie: React.FC<{ icon: IconName; label: string; at: number }> = ({ icon, label, at }) => (
  <Reveal delay={at} x={20} y={0}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "16px 26px",
        borderRadius: 16,
        border: `2px solid ${C.danger}`,
        background: `${C.danger}14`,
        fontFamily: F.bold,
        fontSize: 32,
        color: C.white,
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={icon} size={36} color={C.danger} strokeWidth={2} />
      {label}
    </div>
  </Reveal>
);

export const ClueToProfile: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const tied = interpolate(frame, [r(162.7), r(163.5)], [0, 1], { ...clamp, easing: EASE_IO });
  const chip = (text: string, at: number) => (
    <Reveal delay={at} x={-20} y={0}>
      <div
        style={{
          padding: "18px 28px",
          borderRadius: 16,
          background: "rgba(14,17,21,0.92)",
          border: `2px solid ${C.neon}`,
          fontFamily: F.bold,
          fontSize: 28,
          color: C.white,
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 30, alignItems: "flex-end", width: 700 }}>
          {chip(PARKINSON_TITLE, r(160.9))}
          {chip(MORTGAGE_TITLE, r(163.6))}
        </div>
        <div style={{ width: 120, height: 4, background: C.danger, scale: `${tied} 1`, transformOrigin: "left" }} />
        <div
          style={{
            width: 330,
            height: 360,
            borderRadius: 30,
            border: `3px solid ${tied > 0.5 ? C.danger : C.gray + "55"}`,
            background: "rgba(14,17,21,0.94)",
            boxShadow: glow(C.danger, tied),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            opacity: interpolate(frame, [r(161.2), r(161.2) + 12], [0.25, 1], clamp),
          }}
        >
          <Icon name="user" size={150} color={tied > 0.5 ? C.danger : C.gray} strokeWidth={1.3} />
          <div style={{ fontFamily: F.bold, fontSize: 44, color: tied > 0.5 ? C.white : C.gray }}>
            {tied > 0.5 ? "Profile" : "?"}
          </div>
        </div>
        <div style={{ width: 120, height: 4, background: C.danger, scale: `${tied} 1`, transformOrigin: "left" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 22, width: 400 }}>
          <Tie icon="mail" label="Email" at={r(165.4)} />
          <Tie icon="fingerprint" label="Advertising ID" at={r(165.8)} />
          <Tie icon="user" label="User ID" at={r(166.2)} />
          <Tie icon="cookie" label="Ad cookies" at={r(166.6)} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 167.68 · Hashed, then not even hashed ────────────────────────
export const HashedEmail: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const plain = interpolate(frame, [r(183.4), r(183.4) + 16], [0, 1], { ...clamp, easing: EASE_IO });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(182.5)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <Reveal delay={r(172.92)}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 30,
                padding: "26px 44px",
                borderRadius: 22,
                border: `2px solid ${C.danger}`,
                background: "rgba(14,17,21,0.94)",
              }}
            >
              <div style={{ fontFamily: F.bold, fontSize: 54, color: C.danger, letterSpacing: 4 }}>FTC</div>
              <div style={{ width: 2, height: 70, background: C.panel }} />
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>Hashing ≠ anonymous</div>
                <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray }}>
                  U.S. FEDERAL TRADE COMMISSION
                </div>
              </div>
            </div>
          </Reveal>
          <HashJoin
            input="you@mail.com"
            digest="5e8f1b…a91c"
            fn="hash()"
            top={{ owner: <BrandTile id="perplexity" size={64} nameSize={26} delay={r(167.8)} />, ownerSub: "→ Singular", at: r(167.8) }}
            bottom={{
              owner: (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <Icon name="users" size={60} color={C.gray} />
                  <div style={{ fontFamily: F.bold, fontSize: 26, color: C.white }}>Anyone</div>
                </div>
              ),
              ownerSub: "has your email",
              at: r(178.2),
            }}
            matchAt={r(180.3)}
            width={1640}
            delay={r(167.8)}
          />
        </div>
      </Phase>

      <Phase from={r(182.5)} to={r(188.6) + 20}>
        <div style={{ position: "relative", width: 1600, height: 560 }}>
          <div style={{ position: "absolute", left: 0, top: 280, translate: "0 -50%" }}>
            <Reveal delay={r(182.6)}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                <BrandTile id="grok" size={110} nameSize={36} />
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>
                  <Icon name="phone" size={24} color={C.gray} />
                  ANDROID
                </div>
              </div>
            </Reveal>
          </div>
          <svg width={1600} height={560} style={{ position: "absolute", inset: 0 }}>
            {[150, 410].map((y, i) => (
              <path
                key={y}
                d={`M 800 280 C 980 280, 980 ${y}, 1120 ${y}`}
                fill="none"
                stroke={C.danger}
                strokeWidth={4}
                strokeDasharray="600"
                strokeDashoffset={600 * (1 - interpolate(frame, [r(185.2) + i * 8, r(185.2) + i * 8 + 18], [0, 1], clamp))}
              />
            ))}
            <line x1={250} y1={280} x2={380} y2={280} stroke={C.danger} strokeWidth={4} opacity={plain} />
          </svg>
          <div style={{ position: "absolute", left: 380, top: 280, translate: "0 -50%" }}>
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: "100%",
                translate: "-50% -18px",
                padding: "8px 22px",
                borderRadius: 12,
                border: `2px solid ${C.gray}`,
                fontFamily: F.mono,
                fontSize: 26,
                color: C.gray,
                textDecoration: plain > 0.5 ? "line-through" : "none",
                opacity: 1 - plain * 0.5,
              }}
            >
              hash()
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "22px 34px",
                borderRadius: 18,
                border: `3px solid ${C.danger}`,
                background: `${C.danger}1c`,
                boxShadow: glow(C.danger, plain),
                fontFamily: F.mono,
                fontSize: 40,
                color: C.white,
                opacity: plain,
              }}
            >
              <Icon name="mail" size={44} color={C.danger} />
              you@mail.com
            </div>
          </div>
          {(
            [
              { id: "tiktok", y: 150, label: undefined, at: r(185.6) },
              { id: "twitter", y: 410, label: "Twitter analytics", at: r(186.0) },
            ] as { id: BrandId; y: number; label?: string; at: number }[]
          ).map((d) => (
            <div key={d.id} style={{ position: "absolute", left: 1120, top: d.y, translate: "0 -50%" }}>
              <Reveal delay={d.at} x={16} y={0}>
                <div
                  style={{
                    width: 480,
                    boxSizing: "border-box",
                    padding: "22px 28px",
                    borderRadius: 20,
                    border: `3px solid ${C.danger}`,
                    background: "rgba(14,17,21,0.94)",
                  }}
                >
                  <BrandInline id={d.id} size={56} nameSize={34} label={d.label} />
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 188.60 · The ID you are allowed to reset ─────────────────────
const AdIdCard: React.FC<{ at: number; resetAt: number }> = ({ at, resetAt }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const press = interpolate(frame, [resetAt - 3, resetAt, resetAt + 6], [0, 1, 0], clamp);
  const swap = interpolate(frame, [resetAt, resetAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 1000,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 28,
        padding: "22px 34px",
        borderRadius: 22,
        border: `2px solid ${C.neon}`,
        background: "rgba(14,17,21,0.94)",
        opacity: e,
        translate: `0px ${(1 - e) * 16}px`,
      }}
    >
      <Icon name="phone" size={54} color={C.neon} />
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Advertising ID</div>
        <div style={{ position: "relative", height: 34, fontFamily: F.mono, fontSize: 28, color: C.gray }}>
          <div style={{ position: "absolute", inset: 0, opacity: 1 - swap }}>3f2a-81c4-…</div>
          <div style={{ position: "absolute", inset: 0, opacity: swap, color: C.neon }}>9c71-0be2-…</div>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "16px 30px",
          borderRadius: 14,
          background: press > 0.1 || frame >= resetAt ? C.neon : "transparent",
          border: `2px solid ${C.neon}`,
          fontFamily: F.bold,
          fontSize: 30,
          color: frame >= resetAt ? C.bgDeep : C.neon,
          scale: String(1 - press * 0.06),
        }}
      >
        <Icon name="repeat" size={30} color={frame >= resetAt ? C.bgDeep : C.neon} strokeWidth={2.2} />
        Reset
      </div>
    </div>
  );
};

export const AdvertisingId: SceneComponent = ({ start }) => {
  const r = rel(start);
  const resetAt = r(200.3);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 56 }}>
      <AdIdCard at={r(188.7)} resetAt={resetAt} />
      <IdBundle
        sender={<BrandTile id="grok" size={64} nameSize={26} delay={r(192.9)} />}
        receiver={<BrandInline id="appsflyer" size={44} nameSize={30} />}
        ids={[
          { label: "Ad ID", value: "3f2a-81c4…", next: "9c71-0be2…", kind: "resettable" },
          { label: "User ID", value: "u_58213…", kind: "permanent" },
        ]}
        sendAt={r(194.0)}
        resetAt={resetAt + 6}
        joinLabel="same user ID"
        delay={r(192.9)}
      />
      <IdBundle
        sender={<BrandTile id="perplexity" size={64} nameSize={26} delay={r(196.2)} />}
        receiver={<BrandInline id="singular" size={44} nameSize={30} />}
        ids={[
          { label: "Ad ID", value: "3f2a-81c4…", next: "9c71-0be2…", kind: "resettable" },
          { label: "User ID", value: "p_7d04…", kind: "permanent" },
          { label: "Install ID", value: "i_2c9e…", kind: "permanent" },
        ]}
        sendAt={r(197.4)}
        resetAt={resetAt + 10}
        joinLabel="same user ID"
        delay={r(196.2)}
      />
    </AbsoluteFill>
  );
};

// ── 204.80 · Server-side, past the blocker ───────────────────────
const CargoChip: React.FC<{ icon: IconName; label: string; at: number; color?: string }> = ({ icon, label, at, color = C.danger }) => (
  <Reveal delay={at} y={10}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 18px",
        borderRadius: 12,
        border: `2px solid ${color}`,
        background: `${color}18`,
        fontFamily: F.bold,
        fontSize: 26,
        color: C.white,
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={icon} size={28} color={color} strokeWidth={2} />
      {label}
    </div>
  </Reveal>
);

export const ServerSide: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stitch = interpolate(frame, [r(221.2), r(222.2)], [0, 1], { ...clamp, easing: EASE_IO });

  const idCard = (id: BrandId, label: string) => (
    <div
      style={{
        width: 460,
        height: 300,
        borderRadius: 28,
        border: `3px solid ${C.danger}`,
        background: "rgba(14,17,21,0.94)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Mark id={id} size={80} />
        <Icon name="user" size={80} color={C.white} strokeWidth={1.4} />
      </div>
      <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{label}</div>
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(220.56)}>
        <ServerSideRelay
          client={{ node: "Your browser" }}
          blockerLabel="Ad blocker"
          hops={[{ node: "Grok's server" }, { node: "Tag manager", sub: "server-side" }]}
          destinations={[
            { node: <BrandInline id="meta" size={46} nameSize={32} /> },
            { node: <BrandInline id="tiktok" size={46} nameSize={32} /> },
          ]}
          blockAt={r(205.4)}
          relayAt={r(207.3)}
          flowAt={r(211.0)}
          payloadAt={r(210.9)}
          payload={
            <div
              style={{
                width: 640,
                boxSizing: "border-box",
                padding: 22,
                borderRadius: 20,
                border: `2px solid ${C.neon}`,
                background: "rgba(14,17,21,0.96)",
                boxShadow: glow(C.neon, 0.6),
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.mono, fontSize: 24, color: C.neon, whiteSpace: "nowrap" }}>
                <Icon name="bolt" size={30} color={C.neon} strokeWidth={2} />
                event: "sent 3 chat messages"
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <CargoChip icon="link" label="Chat link" at={r(213.2)} />
                <CargoChip icon="chat" label="Title" at={r(213.6)} />
                <CargoChip icon="cookie" label="Meta cookie" at={r(217.3)} />
                <CargoChip icon="cookie" label="TikTok cookie" at={r(217.7)} />
              </div>
            </div>
          }
          width={1680}
          height={760}
          delay={r(204.9)}
        />
      </Phase>

      <Phase from={r(220.56)} to={r(224.08) + 20}>
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 240 }}>
          <Reveal delay={r(220.6)} x={-20} y={0}>
            {idCard("facebook", "Facebook identity")}
          </Reveal>
          <Reveal delay={r(220.6)} x={20} y={0}>
            {idCard("tiktok", "TikTok identity")}
          </Reveal>
          <div
            style={{
              position: "absolute",
              left: 460,
              width: 240,
              top: "50%",
              height: 6,
              translate: "0 -50%",
              background: C.danger,
              boxShadow: glow(C.danger, 1),
              scale: `${stitch} 1`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 580,
              top: "50%",
              translate: "-50% -50%",
              display: "flex",
              gap: 16,
              opacity: stitch,
            }}
          >
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{ width: 6, height: 50, background: C.white, rotate: "20deg", borderRadius: 3 }} />
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 224.08 · Claude relays to eleven platforms ───────────────────
const PLATFORMS: { id?: BrandId; at: number }[] = [
  { id: "facebook", at: 229.9 },
  { id: "linkedin", at: 230.5 },
  { id: "tiktok", at: 231.0 },
  { id: "reddit", at: 231.6 },
  ...Array.from({ length: 7 }, () => ({ at: 0 })),
];

const PlatformSlot: React.FC<{ id?: BrandId; at: number; index: number }> = ({ id, at, index }) => {
  const frame = useCurrentFrame();
  const named = id !== undefined && frame >= at;
  const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 250,
        height: 150,
        borderRadius: 22,
        boxSizing: "border-box",
        border: named ? `3px solid ${C.danger}` : `2px dashed ${C.gray}66`,
        // Opaque, so the fan lines end under the slot rather than through it.
        background: named ? "#221B20" : C.bgDeep,
        boxShadow: named ? glow(C.danger, e * 0.7) : "none",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
      }}
    >
      {named && id ? (
        <div style={{ opacity: e }}>
          <BrandTile id={id} size={62} nameSize={28} />
        </div>
      ) : (
        <div style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>{String(index + 1).padStart(2, "0")}</div>
      )}
    </div>
  );
};

export const ClaudeRelay: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fan = interpolate(frame, [r(228.2), r(229.2)], [0, 1], { ...clamp, easing: EASE_IO });
  const cols = 4;
  const slotW = 250;
  const slotH = 150;
  const gap = 26;
  const gridX = 700;
  const gridY = 540 - (3 * slotH + 2 * gap) / 2;
  const hub = { x: 420, y: 540 };

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {PLATFORMS.map((_, i) => {
          const x = gridX + (i % cols) * (slotW + gap) + slotW / 2;
          const y = gridY + Math.floor(i / cols) * (slotH + gap) + slotH / 2;
          return (
            <line
              key={i}
              x1={hub.x}
              y1={hub.y}
              x2={hub.x + (x - hub.x) * fan}
              y2={hub.y + (y - hub.y) * fan}
              stroke={C.danger}
              strokeWidth={2.5}
              opacity={0.55}
            />
          );
        })}
      </svg>
      <div style={{ position: "absolute", left: hub.x, top: hub.y, translate: "-50% -50%" }}>
        <Reveal delay={r(224.2)}>
          <div
            style={{
              width: 320,
              padding: "34px 0",
              borderRadius: 28,
              border: `3px solid ${C.neon}`,
              background: "rgba(14,17,21,0.96)",
              boxShadow: glow(C.neon, 0.7),
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
            }}
          >
            <BrandTile id="claude" size={100} nameSize={40} />
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.gray }}>
              <Icon name="server" size={28} color={C.gray} />
              OWN SERVERS
            </div>
            <Reveal delay={r(225.2)}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 18px",
                  borderRadius: 999,
                  background: C.neon,
                  fontFamily: F.bold,
                  fontSize: 22,
                  color: C.bgDeep,
                }}
              >
                <Icon name="cookie" size={24} color={C.bgDeep} strokeWidth={2.2} />
                Cookies accepted
              </div>
            </Reveal>
          </div>
        </Reveal>
      </div>
      <div
        style={{
          position: "absolute",
          left: gridX,
          top: gridY,
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${slotW}px)`,
          gap,
        }}
      >
        {PLATFORMS.map((p, i) => (
          <Reveal key={i} delay={r(228.4) + i * 2} y={10}>
            <PlatformSlot id={p.id} at={r(p.at)} index={i} />
          </Reveal>
        ))}
      </div>
      <div style={{ position: "absolute", left: gridX + 3 * (slotW + gap), top: gridY + 2 * (slotH + gap), width: slotW, height: slotH, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Reveal delay={r(228.6)}>
          <div style={{ fontFamily: F.bold, fontSize: 96, color: C.danger, lineHeight: 1 }}>11</div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

// ── 232.06 · Subscribe ───────────────────────────────────────────
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard pressAt={r(233.5)} delay={r(232.1)} />
    </AbsoluteFill>
  );
};
