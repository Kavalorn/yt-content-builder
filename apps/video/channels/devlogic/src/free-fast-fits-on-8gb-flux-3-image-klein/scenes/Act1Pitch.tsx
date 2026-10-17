import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { Reveal } from "../../shared/Reveal";
import { SlotFit } from "../../shared/SlotFit";
import { CountUp } from "../../shared/Stat";
import { Kicker, Mono } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ClaimTrio } from "../components/ClaimTrio";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const col: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

/**
 * The hook is a size, not a name: the whole model as cells you can count,
 * then the bigger predecessor beside it — and the small one standing taller
 * on the score pillar. "Smaller and better" is a height difference on screen
 * before any chart has been introduced.
 */
export const FivePointSix: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const shift = interpolate(frame, [r(4.72), r(4.72) + 22], [0, 1], { ...clamp, easing: EASE });
  const lift = interpolate(frame, [r(6.4), r(7.6)], [0, 1], { ...clamp, easing: EASE });
  const whole = interpolate(frame, [r(3.1), r(3.1) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 170 }}>
        <div style={{ ...col, translate: `${(1 - shift) * 330}px 0px` }}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 168,
              lineHeight: 1,
              color: C.white,
              textShadow: textGlow(C.neon, 1),
              opacity: interpolate(frame, [r(0.82), r(0.82) + 8], [0, 1], clamp),
            }}
          >
            <CountUp to={5.6} decimals={1} suffix="B" delay={r(0.82)} duration={34} />
          </div>
          <Mono delay={r(1.2)} size={26} color={C.gray} style={{ letterSpacing: 6, marginBottom: 26 }}>
            PARAMETERS
          </Mono>
          <div
            style={{
              padding: 18,
              borderRadius: 18,
              border: `2px solid ${C.neon}`,
              borderColor: `rgba(21, 242, 214, ${whole})`,
              boxShadow: whole > 0 ? glow(C.neon, whole * 0.8) : "none",
            }}
          >
            <UnitGrid cols={8} rows={7} cell={30} gap={6} delay={r(0.9)} litOver={34} />
          </div>
          <Pillar height={lift * 190} color={C.neon} />
        </div>

        <div style={{ ...col, opacity: shift }}>
          <div style={{ fontFamily: F.display, fontSize: 120, lineHeight: 1, color: C.gray }}>9B</div>
          <Mono size={24} color={C.gray} style={{ letterSpacing: 5, marginBottom: 26 }}>
            PREVIOUS VERSION
          </Mono>
          <div style={{ padding: 18 }}>
            <UnitGrid cols={10} rows={9} cell={30} gap={6} delay={r(4.8)} litOver={26} accent={C.gray} />
          </div>
          <Pillar height={lift * 70} color={C.gray} />
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 70,
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 4,
          color: C.teal,
          opacity: lift,
        }}
      >
        1 CELL = 100M PARAMETERS · PILLAR = SCORE
      </div>
    </AbsoluteFill>
  );
};

const Pillar: React.FC<{ height: number; color: string }> = ({ height, color }) => (
  <div
    style={{
      width: 200,
      height,
      marginTop: 10,
      borderRadius: "10px 10px 0 0",
      background: `linear-gradient(180deg, ${color}aa, ${color}18)`,
      borderTop: height > 0 ? `3px solid ${color}` : "none",
      boxShadow: height > 0 ? glow(color, 0.5) : "none",
    }}
  />
);

type Rival = { name: string; params: number | null; open: boolean; at: number };

/**
 * The leaderboard as sizes: every row's bar is its parameter count, so the
 * #1 row carrying the shortest bar is the point. The two closed models get a
 * hatched bar with no length claimed — their sizes are not published.
 */
export const OutranksBigger: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const maxW = 640;
  const scale = (p: number) => (p / 12.9) * maxW;
  const medal = interpolate(frame, [r(10.6), r(10.6) + 12], [0, 1], { ...clamp, easing: EASE });

  const rivals: Rival[] = [
    { name: "Qwen-Image 2.1", params: 7, open: true, at: r(11.7) },
    { name: "FLUX.2 [klein]", params: 9, open: true, at: r(12.3) },
    { name: "Krea 2", params: 12.9, open: true, at: r(12.9) },
    { name: "Ideogram V4.5", params: null, open: false, at: r(16.6) },
    { name: "FLUX.2 [pro]", params: null, open: false, at: r(18.4) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1560, display: "flex", flexDirection: "column", gap: 16 }}>
        <Kicker delay={r(8.7)}>Black Forest Labs · own evaluation</Kicker>
        <div style={{ height: 18 }} />
        <Reveal delay={r(9.0)}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              height: 112,
              padding: "0 30px",
              borderRadius: 20,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}12`,
              boxShadow: glow(C.neon, 0.7),
            }}
          >
            <div
              style={{
                width: 120,
                fontFamily: F.display,
                fontSize: 60,
                color: C.neon,
                textShadow: textGlow(C.neon, 1),
                opacity: medal,
                translate: `0px ${(1 - medal) * -20}px`,
              }}
            >
              #1
            </div>
            <div style={{ width: 420, fontFamily: F.bold, fontSize: 40, color: C.white }}>FLUX 3 Image Klein</div>
            <SizeBar width={scale(5.6)} color={C.neon} at={r(9.3)} />
            <div style={{ marginLeft: 22, fontFamily: F.bold, fontSize: 34, color: C.neon }}>5.6B</div>
          </div>
        </Reveal>
        <div
          style={{
            margin: "12px 0 4px 30px",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 4,
            color: C.gray,
            opacity: interpolate(frame, [r(11.4), r(11.4) + 12], [0, 1], clamp),
          }}
        >
          RANKED BELOW IT
        </div>
        {rivals.map((rv) => (
          <Reveal key={rv.name} delay={rv.at} y={16}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                height: 76,
                padding: "0 30px",
                borderRadius: 16,
                background: `${C.panel}aa`,
                border: `1px solid ${C.gray}33`,
              }}
            >
              <div style={{ width: 120 }}>
                <Icon name={rv.open ? "download" : "lock"} size={34} color={rv.open ? C.teal : C.gray} />
              </div>
              <div style={{ width: 420, fontFamily: F.bold, fontSize: 32, color: C.gray }}>{rv.name}</div>
              {rv.params === null ? (
                <div
                  style={{
                    width: maxW * 0.62,
                    height: 34,
                    borderRadius: 8,
                    border: `1px dashed ${C.gray}88`,
                    backgroundImage: `repeating-linear-gradient(135deg, ${C.gray}2a 0 8px, transparent 8px 16px)`,
                    display: "flex",
                    alignItems: "center",
                    paddingLeft: 16,
                    fontFamily: F.mono,
                    fontSize: 18,
                    color: C.gray,
                  }}
                >
                  size undisclosed
                </div>
              ) : (
                <SizeBar width={scale(rv.params)} color={C.gray} at={rv.at + 4} />
              )}
              <div style={{ marginLeft: 22, fontFamily: F.bold, fontSize: 28, color: C.gray, flex: 1 }}>
                {rv.params === null ? "" : `${rv.params}B`}
              </div>
              <div
                style={{
                  padding: "6px 16px",
                  borderRadius: 999,
                  border: `1px solid ${rv.open ? C.teal : C.gray}88`,
                  fontFamily: F.mono,
                  fontSize: 18,
                  letterSpacing: 3,
                  color: rv.open ? C.teal : C.gray,
                }}
              >
                {rv.open ? "OPEN" : "CLOSED"}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const SizeBar: React.FC<{ width: number; color: string; at: number }> = ({ width, color, at }) => {
  const frame = useCurrentFrame();
  const g = interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ width: 640, height: 34, display: "flex", alignItems: "center" }}>
      <div
        style={{
          width: width * g,
          height: 34,
          borderRadius: 8,
          background: `linear-gradient(90deg, ${color}33, ${color}cc)`,
          border: `1px solid ${color}`,
        }}
      />
    </div>
  );
};

/**
 * The name, then the pitch as an actual sticker — a die-cut neon label with
 * the three words slapped on it on the beat of each word.
 */
export const ThePitch: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sticker = interpolate(frame, [r(24.2), r(24.2) + 12], [0, 1], { ...clamp, easing: EASE });
  const words = [
    { text: "FREE", at: r(26.48) },
    { text: "FAST", at: r(26.78) },
    { text: "FITS 8 GB", at: r(27.18) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ ...col, gap: 18 }}>
        <Reveal delay={r(20.6)} y={26}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 128,
              lineHeight: 1,
              color: C.white,
              letterSpacing: 2,
              whiteSpace: "nowrap",
            }}
          >
            FLUX 3 Image{" "}
            <span style={{ color: C.neon, textShadow: textGlow(C.neon, 1) }}>Klein</span>
          </div>
        </Reveal>
        <Mono delay={r(22.3)} size={30} color={C.gray} style={{ letterSpacing: 10 }}>
          BLACK FOREST LABS
        </Mono>
      </div>

      <div
        style={{
          rotate: "-3deg",
          opacity: sticker,
          translate: `0px ${(1 - sticker) * 40}px`,
          padding: 10,
          borderRadius: 34,
          border: `3px dashed ${C.white}55`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 46,
            padding: "36px 70px",
            borderRadius: 26,
            background: C.neon,
            boxShadow: glow(C.neon, 1.6),
            minWidth: 1100,
            minHeight: 150,
            justifyContent: "center",
          }}
        >
          {words.map((w, i) => {
            const e = interpolate(frame, [w.at, w.at + 6], [0, 1], { ...clamp, easing: EASE });
            return (
              <React.Fragment key={w.text}>
                {i > 0 ? (
                  <div style={{ width: 14, height: 14, borderRadius: 999, background: C.bg, opacity: e }} />
                ) : null}
                <div
                  style={{
                    fontFamily: F.display,
                    fontSize: 96,
                    lineHeight: 1,
                    color: C.bg,
                    whiteSpace: "nowrap",
                    opacity: e,
                    translate: `0px ${(1 - e) * -26}px`,
                  }}
                >
                  {w.text}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The three claims as they are told in act 1: numbers, and unread small print. */
export const ThreeClaims: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const dc = interpolate(frame, [r(37.26), r(37.26) + 10], [0, 1], { ...clamp, easing: EASE });
  const gaming = interpolate(frame, [r(38.78), r(38.78) + 10], [0, 1], { ...clamp, easing: EASE });

  const gpuTags = (
    <div style={{ display: "flex", gap: 12, marginTop: 6, height: 44 }}>
      <div
        style={{
          position: "relative",
          padding: "6px 16px",
          borderRadius: 999,
          border: `1px solid ${C.gray}66`,
          fontFamily: F.mono,
          fontSize: 19,
          color: C.gray,
          opacity: dc * (1 - gaming * 0.5),
        }}
      >
        data center
        <div
          style={{
            position: "absolute",
            left: 10,
            right: 10,
            top: "50%",
            height: 3,
            background: C.danger,
            scale: `${gaming} 1`,
            transformOrigin: "left center",
          }}
        />
      </div>
      <div
        style={{
          padding: "6px 16px",
          borderRadius: 999,
          border: `1px solid ${C.neon}`,
          background: `${C.neon}1e`,
          fontFamily: F.mono,
          fontSize: 19,
          color: C.neon,
          opacity: gaming,
          translate: `0px ${(1 - gaming) * 10}px`,
        }}
      >
        gaming GPU
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimTrio
        claims={[
          {
            tag: "FREE",
            icon: "dollar",
            value: "$0",
            sub: "revenue under $5M / year",
            print: "under $5M annual revenue",
            at: r(28.9),
          },
          {
            tag: "FAST",
            icon: "bolt",
            value: "< 9 s",
            sub: "1 MP image · RTX 4070",
            print: "distilled model · rivals timed with network",
            at: r(32.3),
            extra: gpuTags,
          },
          {
            tag: "FITS 8 GB",
            icon: "gpu",
            value: "8 GB",
            sub: "VRAM · one build",
            print: "INT8 build · at the very floor",
            at: r(40.6),
          },
        ]}
        sourceAt={r(49.42)}
        printAt={r(53.12)}
        spreadAt={r(56.5)}
      />
    </AbsoluteFill>
  );
};

/**
 * The agenda as three open questions, each already drawn as the picture its
 * chapter will answer: a line through a crowd, a block too wide for its slot,
 * a stopwatch with two possible starting points.
 */
export const ThreeQuestions: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const at = [r(59.78), r(63.5), r(68.16)];
  const current = frame >= at[2] ? 2 : frame >= at[1] ? 1 : 0;
  const hand = interpolate(frame, [at[2], at[2] + 180], [0, 540], clamp);

  const label = (i: number, title: string) => (
    <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginBottom: 26 }}>
      <span style={{ fontFamily: F.mono, fontSize: 26, color: C.teal, letterSpacing: 4 }}>{`0${i + 1}`}</span>
      <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{title}</span>
    </div>
  );

  const shell = (i: number, title: string, body: React.ReactNode) => (
    <div style={{ opacity: current === i ? 1 : 0.55 }}>
      <Panel delay={at[i]} active={current === i} accent={C.neon} width={540} height={560} padding={40}>
        {label(i, title)}
        <div
          style={{
            height: 400,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {body}
        </div>
      </Panel>
    </div>
  );

  const license = (
    <div style={{ ...col, gap: 22 }}>
      <div style={{ display: "flex", gap: 20 }}>
        <PersonGlyph size={70} color={C.gray} fill={0.2} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, width: 420 }}>
        <div style={{ flex: 1, height: 4, background: C.qwen, boxShadow: glow(C.qwen, 0.6) }} />
        <span style={{ fontFamily: F.bold, fontSize: 30, color: C.qwen }}>$5M</span>
        <div style={{ flex: 1, height: 4, background: C.qwen, boxShadow: glow(C.qwen, 0.6) }} />
      </div>
      <div style={{ display: "flex", gap: 20 }}>
        {[0, 1, 2].map((k) => (
          <PersonGlyph key={k} size={70} color={C.neon} fill={0.35} />
        ))}
      </div>
      <Mono size={20} color={C.gray} style={{ letterSpacing: 3 }}>
        WHO IS IN · WHO IS OUT
      </Mono>
    </div>
  );

  const stopwatch = (
    <div style={{ ...col, gap: 26 }}>
      <svg width={220} height={240} viewBox="0 0 220 240">
        <rect x={96} y={4} width={28} height={20} rx={4} fill={C.teal} />
        <circle cx={110} cy={134} r={96} fill={`${C.panel}`} stroke={C.neon} strokeWidth={5} />
        {Array.from({ length: 12 }).map((_, k) => {
          const a = (k / 12) * Math.PI * 2;
          return (
            <line
              key={k}
              x1={110 + Math.sin(a) * 78}
              y1={134 - Math.cos(a) * 78}
              x2={110 + Math.sin(a) * 88}
              y2={134 - Math.cos(a) * 88}
              stroke={C.gray}
              strokeWidth={3}
            />
          );
        })}
        <line
          x1={110}
          y1={134}
          x2={110 + Math.sin((hand * Math.PI) / 180) * 70}
          y2={134 - Math.cos((hand * Math.PI) / 180) * 70}
          stroke={C.neon}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <circle cx={110} cy={134} r={8} fill={C.neon} />
      </svg>
      <div style={{ display: "flex", gap: 14 }}>
        {["server?", "client?"].map((t) => (
          <div
            key={t}
            style={{
              padding: "8px 18px",
              borderRadius: 999,
              border: `1px solid ${C.qwen}`,
              color: C.qwen,
              fontFamily: F.mono,
              fontSize: 22,
            }}
          >
            {t}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 40 }}>
        {shell(0, "The license", license)}
        {shell(
          1,
          "The memory",
          <SlotFit
            capacity={8}
            from={11.2}
            width={440}
            blockHeight={96}
            label="weights"
            slotLabel="8 GB card"
            delay={at[1]}
          />,
        )}
        {shell(2, "The stopwatch", stopwatch)}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Hands the question to the viewer: whatever they build sits at the trunk of
 * a fork, and the fork stays undecided — the rest of the film decides it.
 */
export const YourCall: SceneComponent = ({ start }) => {
  const r = rel(start);
  const builds = [
    { label: "product", icon: "box" as const, at: r(76.6) },
    { label: "pipeline", icon: "layers" as const, at: r(77.6) },
    { label: "side project", icon: "code" as const, at: r(78.5) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div style={{ display: "flex", gap: 24 }}>
        {builds.map((b) => (
          <Reveal key={b.label} delay={b.at} y={16}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "16px 30px",
                borderRadius: 999,
                border: `1px solid ${C.teal}`,
                background: `${C.panel}cc`,
              }}
            >
              <Icon name={b.icon} size={34} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{b.label}</span>
            </div>
          </Reveal>
        ))}
      </div>
      <BranchFork
        trunk={{ label: "Your build", sub: "anything with images" }}
        branches={[
          { label: "Free and fast", sub: "for you", accent: C.neon },
          { label: "Not for you", sub: "conditions apply", accent: C.qwen },
        ]}
        active={null}
        width={1500}
        height={460}
        nodeWidth={420}
        delay={r(74.8)}
      />
    </AbsoluteFill>
  );
};
