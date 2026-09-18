import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Chip, ChipRow } from "../../shared/Chip";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Terminal } from "../../shared/Terminal";
import { Kicker, Mono } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { N } from "../numbers";
import { LOGO_DIR, MINIMAX, SUNO, UDIO } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Act 8 swaps the audience. Everything before it judged a listener's
   experience; from here the question is what a program can do, and the
   answer inverts the standings again — the two platforms that won the
   listening tests are the two that will not let you in.
   ──────────────────────────────────────────────────────────────────────── */

/** A locked door, used for both Suno and Udio so the second one reads as a
 * repeat rather than a new problem. */
const Gate: React.FC<{
  platform: typeof SUNO;
  allowed: string[];
  blocked: string;
  note: string;
  delay: number;
}> = ({ platform, allowed, blocked, note, delay }) => (
  <>
    <Mark platform={platform} delay={delay} size={72} />
    <div style={{ height: 44 }} />
    <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
      {allowed.map((a, i) => (
        <Chip key={a} delay={delay + 26 + i * 12} accent={platform.accent} size={30}>
          {a}
        </Chip>
      ))}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "16px 34px",
          borderRadius: 999,
          border: `1px solid ${C.danger}66`,
          background: `${C.danger}12`,
        }}
      >
        <Icon name="lock" size={30} color={C.danger} />
        <span
          style={{
            fontFamily: F.regular,
            fontSize: 30,
            color: C.danger,
            textDecoration: "line-through",
          }}
        >
          {blocked}
        </span>
      </div>
    </div>
    <div style={{ height: 40 }} />
    <Mono size={26} color={C.white} style={{ letterSpacing: 4 }}>
      {note}
    </Mono>
  </>
);

export const HiddenUtility: SceneComponent = () => {
  const frame = useCurrentFrame();
  const lift = frame >= off(3.6);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <AppWindow
        url="app.example/generate"
        accent={C.gray}
        width={1180}
        height={470}
        delay={off(0.3)}
        dim={lift ? 0.7 : 0}
      >
        <div style={{ padding: 44 }}>
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 30,
              color: C.gray,
              padding: "20px 26px",
              borderRadius: 12,
              border: `1px solid ${C.gray}33`,
            }}
          >
            describe your song…
          </div>
          <div style={{ height: 30 }} />
          <Waveform width="100%" height={130} color={C.gray} amplitude={0.6} />
          <div style={{ height: 28 }} />
          <div
            style={{
              width: 240,
              padding: "18px 0",
              borderRadius: 10,
              background: `${C.gray}33`,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 26,
              color: C.white,
            }}
          >
            GENERATE
          </div>
        </div>
      </AppWindow>

      {lift ? (
        <div
          style={{
            position: "absolute",
            fontFamily: F.bold,
            fontSize: 62,
            letterSpacing: 5,
            color: C.white,
            textAlign: "center",
            textShadow: textGlow(C.neon, 1),
          }}
        >
          THE INTERFACE IS NOT THE PRODUCT
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const BuildYourOwn: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)}>Say you want to build something</Kicker>
    <div style={{ height: 50 }} />

    <div style={{ display: "flex", gap: 56 }}>
      <Reveal delay={off(2.4)} duration={16} y={26}>
        <Panel accent={C.neon} width={560} padding={44}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Logo name="discord" dir={LOGO_DIR} size={54} delay={off(2.6)} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 32,
                lineHeight: 1.3,
                color: C.white,
              }}
            >
              A MUSIC BOT
              <br />
              FOR DISCORD
            </div>
          </div>
        </Panel>
      </Reveal>

      <Reveal delay={off(4.6)} duration={16} y={26}>
        <Panel accent={C.neon} width={560} padding={44}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Icon name="cpu" size={54} color={C.neon} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 32,
                lineHeight: 1.3,
                color: C.white,
              }}
            >
              A DYNAMIC SOUNDTRACK
              <br />
              FOR A GAME
            </div>
          </div>
        </Panel>
      </Reveal>
    </div>

    <div style={{ height: 60 }} />
    <Reveal delay={off(8.4)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 56,
          letterSpacing: 6,
          color: C.danger,
        }}
      >
        YOUR OPTIONS ARE RESTRICTED
      </div>
    </Reveal>
  </AbsoluteFill>
);

export const WalledGarden: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Gate
      platform={SUNO}
      allowed={["their website", "their mobile app"]}
      blocked="public, scalable API"
      note="A WALLED GARDEN"
      delay={off(0.3)}
    />
  </AbsoluteFill>
);

export const UdioRestrictive: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Gate
      platform={UDIO}
      allowed={["their web platform"]}
      blocked="third-party software"
      note="BUILDING A CONSUMER BRAND, NOT A BACKEND"
      delay={off(0.3)}
    />
  </AbsoluteFill>
);

export const InfrastructureProvider: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
      <Icon name="server" size={78} color={C.minimax} />
      <Mark platform={MINIMAX} delay={off(0.3)} size={78} sub="infrastructure provider" />
    </div>
    <div style={{ height: 54 }} />
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {["POST /v1/music", "POST /v1/music/reference", "GET /v1/music/{id}"].map(
        (e, i) => (
          <Reveal key={e} delay={off(3.4 + i * 0.9)} duration={12} x={-20}>
            <div
              style={{
                padding: "18px 40px",
                borderRadius: 10,
                border: `1px solid ${C.minimax}44`,
                background: `${C.minimax}10`,
                fontFamily: F.mono,
                fontSize: 30,
                letterSpacing: 1,
                color: C.minimax,
              }}
            >
              {e}
            </div>
          </Reveal>
        ),
      )}
    </div>
    <div style={{ height: 34 }} />
    <Mono delay={off(6.4)} size={22} color={C.gray} style={{ letterSpacing: 3 }}>
      ILLUSTRATIVE ENDPOINT SHAPES — CHECK THE CURRENT DOCS
    </Mono>
  </AbsoluteFill>
);

export const ApiPayload: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Terminal
      title="request"
      accent={C.minimax}
      width={1240}
      fontSize={29}
      delay={off(0.3)}
      typeAt={off(0.8)}
      cps={30}
      promptSymbol=""
      lines={[
        "{",
        '  "lyrics": "…",',
        '  "style_tags": ["lo-fi", "analog warmth"],',
        '  "bpm": 92,',
        '  "reference_audio": "data:audio/wav;base64,UklGR…"',
        "}",
      ]}
    />
    <div style={{ height: 44 }} />
    <Reveal delay={off(9.0)} duration={14} y={20}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          fontFamily: F.bold,
          fontSize: 40,
          letterSpacing: 3,
          color: C.minimax,
        }}
      >
        <Icon name="download" size={38} color={C.minimax} />
        AUDIO FILE BACK IN SECONDS
      </div>
    </Reveal>
  </AbsoluteFill>
);

/**
 * 6.6 s. A round trip with no millisecond figure on it.
 *
 * The narration says "remarkably low" and never gives a number, so the bar
 * fills fast and stays unlabelled. Printing a plausible "~800 ms" would be
 * the single easiest fabrication in this film to make and the hardest for a
 * viewer to catch.
 */
export const LowLatency: SceneComponent = () => {
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [off(1.2), off(2.0)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", width: 1200 }}>
        <Mono size={24} color={C.gray} style={{ letterSpacing: 3 }}>
          REQUEST
        </Mono>
        <Mono size={24} color={C.minimax} style={{ letterSpacing: 3 }}>
          AUDIO
        </Mono>
      </div>
      <div style={{ height: 16 }} />
      <div
        style={{
          width: 1200,
          height: 26,
          borderRadius: 13,
          background: `${C.panel}`,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${fill * 100}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${C.minimax}55, ${C.minimax})`,
            boxShadow: glow(C.minimax, 1),
          }}
        />
      </div>
      <div style={{ height: 54 }} />
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 64,
          letterSpacing: 6,
          color: C.minimax,
          opacity: fill,
          textShadow: textGlow(C.minimax, 1.2),
        }}
      >
        NEAR REAL-TIME
      </div>
    </AbsoluteFill>
  );
};

/** All fifty land on the same frame. A stagger would say "queued", which is
 * the opposite of the word the narration uses. */
export const BatchGeneration: SceneComponent = () => {
  const frame = useCurrentFrame();
  const on = frame >= off(3.2);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Mono delay={off(0.3)} size={26} color={C.gray} style={{ letterSpacing: 5 }}>
        ONE BATCH CALL
      </Mono>
      <div style={{ height: 40 }} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(10, 1fr)",
          gap: 16,
          width: 1420,
        }}
      >
        {new Array(50).fill(0).map((_, i) => (
          <div
            key={i}
            style={{
              height: 84,
              borderRadius: 8,
              border: `1px solid ${on ? C.minimax : C.panel}`,
              background: on ? `${C.minimax}22` : `${C.panel}55`,
              boxShadow: on ? glow(C.minimax, 0.5) : undefined,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 3,
            }}
          >
            {new Array(7).fill(0).map((__, k) => {
              const n =
                Math.abs(Math.sin((i * 7 + k + 1) * 12.9898) * 43758.5453) % 1;
              return (
                <div
                  key={k}
                  style={{
                    width: 4,
                    height: on ? 12 + n * 46 : 6,
                    borderRadius: 2,
                    background: on ? C.minimax : C.gray,
                    opacity: on ? 0.9 : 0.3,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ height: 44 }} />
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 52,
          letterSpacing: 5,
          color: C.white,
          opacity: on ? 1 : 0,
        }}
      >
        {`${N.batchSize.display} VARIATIONS, SIMULTANEOUSLY`}
      </div>
    </AbsoluteFill>
  );
};

export const WhoNeedsBackend: SceneComponent = () => {
  const who: { icon: IconName; label: string; at: number }[] = [
    { icon: "sparkle", label: "AI STARTUPS", at: 0.8 },
    { icon: "dollar", label: "AGENCIES\nAUTOMATING AD MUSIC", at: 2.6 },
    { icon: "cpu", label: "GAME DEVS\nPROCEDURAL AUDIO", at: 4.4 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 46 }}>
        {who.map((w) => (
          <Reveal key={w.label} delay={off(w.at)} duration={16} y={26}>
            <div
              style={{
                width: 420,
                height: 260,
                padding: "40px 28px",
                borderRadius: 20,
                border: `1px solid ${C.minimax}33`,
                background: `${C.minimax}0C`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 26,
              }}
            >
              <Icon name={w.icon} size={58} color={C.minimax} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 28,
                  lineHeight: 1.3,
                  letterSpacing: 2,
                  textAlign: "center",
                  color: C.white,
                  whiteSpace: "pre-line",
                }}
              >
                {w.label}
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 56 }} />
      <Reveal delay={off(9.4)} duration={14} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 48,
            letterSpacing: 4,
            color: C.minimax,
            textShadow: textGlow(C.minimax, 1),
          }}
        >
          ONE PLATFORM WITH A REAL BACKEND
        </div>
      </Reveal>
      <div style={{ height: 26 }} />
      <ChipRow
        items={["professional-grade", "frictionless"]}
        delay={off(12.0)}
        accent={C.minimax}
        size={28}
        justify="center"
      />
    </AbsoluteFill>
  );
};
