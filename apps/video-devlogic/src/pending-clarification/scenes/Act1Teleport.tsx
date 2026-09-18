import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { PhotoPlate } from "../../shared/PhotoPlate";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { CountUp, StatCard } from "../../shared/Stat";
import { TeleportLink } from "../../shared/TeleportLink";
import { TimeRuler } from "../../shared/TimeRuler";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * Movement A — cold open. The marker never crosses the gap: the viewer has
 * already seen "you do not travel" before sentence 4 says it out loud.
 */
export const ReachedSpace: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <PhotoPlate
      src="resources/yt-video-5/photos/earth-blue-marble-apollo17.jpg"
      credit="NASA / Apollo 17 crew — public domain"
      focus="50% 38%"
      scrim={0.5}
    >
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: 130,
        }}
      >
        <TeleportLink
          a="GROUND"
          b="ORBIT"
          phase="rebuild"
          at={R(3.5)}
          accent={C.neon}
          delay={R(0.3)}
        />
      </AbsoluteFill>
    </PhotoPlate>
  );
};

/** No licence-clean Micius photo exists (see MANIFEST) — a typographic
 * receipt instead. 1,400 km is labelled "channel distance", never "altitude". */
export const MiciusReceipt: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Panel delay={R(4.8)} accent={C.neon} active width={1520} padding={64}>
        <Mono delay={R(4.9)} size={24} color={C.gray} style={{ letterSpacing: 6 }}>
          SATELLITE RECEIPT
        </Mono>
        <div style={{ height: 16 }} />
        <Title delay={R(5.0)} align="left" size={72} accent={C.neon}>
          MICIUS · 2017
        </Title>
        <div style={{ height: 44 }} />
        <div style={{ display: "flex", gap: 76 }}>
          <StatCard
            value={
              <>
                <CountUp to={1400} delay={R(6.0)} group />
                <span style={{ fontSize: 34 }}> km</span>
              </>
            }
            label="channel distance"
            accent={C.neon}
            delay={R(6.0)}
          />
          <StatCard
            value={
              <>
                ≈
                <CountUp to={500} delay={R(7.2)} group />
                <span style={{ fontSize: 34 }}> km</span>
              </>
            }
            label="orbit altitude"
            accent={C.gray}
            delay={R(7.2)}
          />
          <StatCard value="0.80 ± 0.01" label="fidelity" accent={C.neon} delay={R(8.4)} />
        </div>
        <div style={{ height: 40 }} />
        <Mono delay={R(9.6)} size={19} color={C.gray}>
          Ren et al., "Ground-to-satellite quantum teleportation," Nature 549, 70–73 (2017)
        </Mono>
      </Panel>
    </AbsoluteFill>
  );
};

/** The roadmap: three ghost numerals, none of their slugs spoken by the voice. */
export const PracticalAdvice: SceneComponent = ({ start }) => {
  const R = rel(start);
  const items = [
    { n: "01", slug: "NO TRANSIT", at: 13.0 },
    { n: "02", slug: "1.28 s", at: 13.5 },
    { n: "03", slug: "NO COPY", at: 14.0 },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={R(12.95)}>Three things to know</Kicker>
      <div style={{ height: 44 }} />
      <div style={{ display: "flex", gap: 86 }}>
        {items.map((it) => (
          <Reveal key={it.n} delay={R(it.at)} duration={10} y={26} style={{ textAlign: "center" }}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 140,
                lineHeight: 1,
                color: "transparent",
                WebkitTextStroke: `2px ${C.neon}77`,
              }}
            >
              {it.n}
            </div>
            <div style={{ height: 14 }} />
            <Chip accent={C.neon}>{it.slug}</Chip>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Movement B — the thesis stated. B stays empty: nothing has crossed yet. */
export const YouDoNotTravel: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TeleportLink a="EARTH" b="MOON" phase="idle" accent={C.neon} delay={R(15.1)} />
    </AbsoluteFill>
  );
};

export const MatterStaysInfoMoves: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SplitCompare
        delay={R(16.7)}
        left={
          <div style={{ textAlign: "center" }}>
            <Icon name="layers" size={90} color={C.gray} />
            <div style={{ fontFamily: F.bold, fontSize: 54, color: C.gray, marginTop: 24 }}>
              MATTER
            </div>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 4,
                color: C.gray,
                marginTop: 10,
              }}
            >
              STAYS
            </div>
          </div>
        }
        right={
          <div style={{ textAlign: "center" }}>
            <Icon name="bolt" size={90} color={C.neon} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 54,
                color: C.neon,
                textShadow: textGlow(C.neon),
                marginTop: 24,
              }}
            >
              INFORMATION
            </div>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 4,
                color: C.neon,
                marginTop: 10,
              }}
            >
              MOVES
            </div>
          </div>
        }
      />
    </AbsoluteFill>
  );
};

/** The second, separate feed is the whole point of the sentence — its own beat. */
export const RebuiltFromLocalAtoms: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <PhotoPlate
      src="resources/yt-video-5/photos/moon-nearside-lro.jpg"
      credit="NASA / GSFC / Arizona State University — public domain"
      focus="50% 55%"
      scrim={0.62}
    >
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <FlowChain
          delay={R(19.8)}
          stagger={12}
          accent={C.neon}
          nodeWidth={230}
          nodes={[
            { label: "YOU", sub: "EARTH", accent: C.neon },
            { label: "BITS", sub: "RADIO", accent: C.qwen },
            { label: "ASSEMBLER", sub: "MOON", accent: C.gray },
          ]}
        />
        <div style={{ height: 30 }} />
        <Reveal
          delay={R(22.3)}
          y={16}
          style={{ display: "flex", alignItems: "center", gap: 14 }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              color: C.gray,
              border: `1px solid ${C.gray}55`,
              borderRadius: 12,
              padding: "12px 20px",
            }}
          >
            LOCAL ATOMS
          </div>
          <div style={{ width: 56, height: 2, background: `${C.gray}88` }} />
          <div style={{ fontSize: 24, color: C.gray }}>›</div>
        </Reveal>
      </AbsoluteFill>
    </PhotoPlate>
  );
};

/** Movement C — the price of the "ordinary" channel. */
export const OrdinaryRadio: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <PhotoPlate
      src="resources/yt-video-5/photos/goldstone-70m-dsn.jpg"
      credit="NASA / JPL-Caltech — public domain"
      scrim={0.55}
    >
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ textAlign: "center" }}>
          <Title delay={R(25.3)} size={62} accent={C.qwen}>
            2 CLASSICAL BITS
          </Title>
          <Sub delay={R(26.1)} size={30} color={C.gray}>
            per teleported qubit
          </Sub>
          <div style={{ height: 30 }} />
          <Mono delay={R(26.8)} size={19} color={C.gray}>
            Bennett et al., Phys. Rev. Lett. 70, 1895 (1993)
          </Mono>
        </div>
      </AbsoluteFill>
    </PhotoPlate>
  );
};

/** Proves the "every": entanglement alone does nothing, then the classical
 * message lands and B ignites. */
export const EveryTeleportDoes: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TeleportLink
        a="A"
        b="B"
        phase="send"
        at={R(29.0)}
        sendFrames={14}
        accent={C.neon}
        classical={C.qwen}
        note="CARRIES NOTHING BY ITSELF"
      />
    </AbsoluteFill>
  );
};

export const LightSpeedBill: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={R(30.3)} accent={C.qwen}>
        One way, at light speed
      </Kicker>
      <div style={{ height: 40 }} />
      <TimeRuler
        seconds={3}
        accent={C.qwen}
        delay={R(30.6)}
        windows={[{ from: 1.189, to: 1.357, color: C.qwen, label: "1.282 s", delay: R(31.6) }]}
      />
      <div style={{ height: 30 }} />
      <Mono delay={R(33.0)} size={21} color={C.gray}>
        384,400 km ÷ 299,792 km/s
      </Mono>
    </AbsoluteFill>
  );
};

/** Movement D — the only red in the film, exactly here and in NoCloning. */
export const OriginalDoesNotSurvive: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TeleportLink
        a="YOU"
        b="MOON"
        phase="measure"
        at={R(35.7)}
        consumeSource
        accent={C.danger}
      />
    </AbsoluteFill>
  );
};

export const NoCloning: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <QuoteBlock
        delay={R(38.2)}
        accent={C.danger}
        source="Wootters & Zurek, Nature 299, 802–803 (1982)"
      >
        A single quantum cannot be cloned.
      </QuoteBlock>
      <div style={{ height: 44 }} />
      <Reveal
        delay={R(40.2)}
        y={14}
        style={{ display: "flex", alignItems: "center", gap: 16 }}
      >
        <Icon name="cross" size={38} color={C.danger} />
        <span style={{ fontFamily: F.mono, fontSize: 21, letterSpacing: 3, color: C.gray }}>
          COPY ATTEMPT REJECTED
        </span>
      </Reveal>
    </AbsoluteFill>
  );
};

/** No text: the asymmetry between an empty socket and a filled one is the
 * sentence. */
export const OnlyYouLeft: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <SplitCompare
      delay={R(42.1)}
      left={
        <div
          style={{
            width: 260,
            height: 260,
            borderRadius: "50%",
            border: `2px dashed ${C.gray}55`,
            background: `${C.panel}55`,
          }}
        />
      }
      right={
        <div
          style={{
            position: "relative",
            width: 640,
            height: 640,
            borderRadius: 20,
            overflow: "hidden",
            border: `2px solid ${C.neon}`,
            boxShadow: glow(C.neon, 1),
          }}
        >
          <PhotoPlate
            src="resources/yt-video-5/photos/apollo11-bootprint.jpg"
            credit="NASA / Buzz Aldrin — public domain"
            scrim={0.2}
          />
        </div>
      }
    />
  );
};

/** Movement E — the one scene allowed to be purely a call to action. */
export const Subscribe: SceneComponent = ({ start }) => {
  const R = rel(start);
  const frame = useCurrentFrame();
  const pulse = 0.5 + 0.5 * Math.sin((frame / 30) * Math.PI * 2 * 0.9);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Reveal delay={R(44.9)}>
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 180,
            height: 180,
            objectFit: "contain",
            borderRadius: 28,
            border: `2px solid ${C.neon}66`,
            boxShadow: glow(C.neon, 1.2),
          }}
        />
      </Reveal>
      <Reveal delay={R(45.8)}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 52,
            letterSpacing: 4,
            color: C.bg,
            background: C.neon,
            padding: "22px 64px",
            borderRadius: 999,
            boxShadow: `0 0 ${40 + pulse * 30}px ${C.neon}88`,
          }}
        >
          SUBSCRIBE
        </div>
      </Reveal>
      <Reveal delay={R(47.0)} style={{ width: 700 }}>
        <Waveform bars={48} height={90} color={C.neon} />
      </Reveal>
    </AbsoluteFill>
  );
};

/** "Honest" is a claim; these three lines are the evidence for it. */
export const TheReceipts: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={R(49.7)}>The receipts</Kicker>
      <div style={{ height: 32 }} />
      <BulletList
        accent={C.neon}
        size={28}
        delays={[R(50.0), R(50.4), R(50.8)]}
        items={[
          { text: "Nature 549, 70 (2017)" },
          { text: "PRL 70, 1895 (1993)" },
          { text: "Nature 299, 802 (1982)" },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The transport frame, retired. Nothing else on screen. */
export const NotATransportProblem: SceneComponent = ({ start }) => {
  const R = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={R(51.5)} duration={16}>
        <div style={{ position: "relative", width: 220, height: 220 }}>
          <Icon name="globe" size={220} color={C.gray} strokeWidth={1.3} />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: -10,
              right: -10,
              height: 3,
              background: C.gray,
              transform: "translateY(-50%) rotate(-18deg)",
            }}
          />
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The third panel is a question, not a fact — it stays empty until the very
 * last beat, when it is the only thing left lit. */
export const QuietQuestion: SceneComponent = ({ start }) => {
  const R = rel(start);
  const frame = useCurrentFrame();
  const blink = Math.floor(frame / 15) % 2 === 0 ? 1 : 0.15;
  const questionLit = frame >= R(58.5);
  return (
    <PhotoPlate
      src="resources/yt-video-5/photos/moon-nearside-lro.jpg"
      credit="NASA / GSFC / Arizona State University — public domain"
      focus="50% 60%"
      scrim={0.68}
    >
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 44 }}>
          <Panel delay={R(54.3)} accent={C.gray} padding={44} width={360}>
            <Icon name="layers" size={54} color={C.gray} />
            <div style={{ height: 18 }} />
            <div style={{ fontFamily: F.bold, fontSize: 30, color: C.gray, letterSpacing: 2 }}>
              MANUFACTURING
            </div>
          </Panel>
          <Panel delay={R(55.9)} accent={C.qwen} padding={44} width={360}>
            <Icon name="bolt" size={54} color={C.qwen} />
            <div style={{ height: 18 }} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 30,
                color: C.qwen,
                letterSpacing: 2,
                textShadow: textGlow(C.qwen),
              }}
            >
              BANDWIDTH
            </div>
          </Panel>
          <Panel
            delay={R(57.2)}
            accent={questionLit ? C.neon : C.gray}
            active={questionLit}
            padding={44}
            width={360}
          >
            <div style={{ height: 54, display: "flex", alignItems: "center" }}>
              <div
                style={{
                  width: 4,
                  height: 40,
                  background: questionLit ? C.neon : C.gray,
                  opacity: blink,
                  boxShadow: questionLit ? glow(C.neon, 0.8) : "none",
                }}
              />
            </div>
            <div style={{ height: 18 }} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 30,
                color: questionLit ? C.neon : C.gray,
                letterSpacing: 2,
              }}
            >
              ?
            </div>
          </Panel>
        </div>
      </AbsoluteFill>
    </PhotoPlate>
  );
};
