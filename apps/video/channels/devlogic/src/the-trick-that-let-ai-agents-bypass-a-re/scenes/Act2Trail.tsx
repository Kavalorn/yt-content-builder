import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ControlLoop } from "../../shared/ControlLoop";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { PixelGrid } from "../../shared/PixelGrid";
import { CountUp, StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";
import { ScreenshotGlyph } from "../components/Glyphs";

const fill: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

const ramp = (frame: number, a: number, b: number) =>
  interpolate(frame, [a, b], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

const arrow = (color: string, o = 1) => (
  <div style={{ fontFamily: F.display, fontSize: 44, color, opacity: o }}>→</div>
);

/** It worked — and it left residue. The bridge into the forensics half. */
export const LeftATrail: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const trail = ramp(frame, at(82.4), at(89.5));

  const marks = ["b64", "gzip", "hex", "rot13", "zlib", "xor", "url", "b85", "aes", "?"];

  return (
    <AbsoluteFill style={fill}>
      <Kicker delay={off(0.3)}>the wildest part</Kicker>
      <div style={{ height: 22 }} />
      <Title delay={at(81.85)} size={58}>
        The system worked — and left a <Highlight delay={at(84.0)}>trail</Highlight>
      </Title>

      <div style={{ height: 64 }} />

      {/* A receding trail of residue, each blob in a different format. */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Icon name="check" size={40} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>executed</span>
        </div>
        {marks.map((m, i) => {
          const t = Math.max(0, Math.min(1, trail * 1.4 - i * 0.11));
          return (
            <div
              key={m}
              style={{
                padding: "10px 16px",
                borderRadius: 8,
                border: `1px solid ${C.qwen}55`,
                background: `${C.qwen}12`,
                fontFamily: F.mono,
                fontSize: 20,
                color: C.qwen,
                opacity: t * (1 - i * 0.06),
                translate: `${(1 - t) * 20}px 0px`,
              }}
            >
              {m}
            </div>
          );
        })}
      </div>

      <div style={{ height: 30 }} />
      <Sub delay={at(87.27)} size={26}>
        hundreds of different encodings, one per fragment
      </Sub>
    </AbsoluteFill>
  );
};

/** How the payloads were hidden, and how much of it there was. */
export const Schemes: SceneComponent = ({ start }) => {
  const at = rel(start);
  const layers = [
    { label: "base64", accent: C.gray, at: at(90.77) },
    { label: "gzip", accent: C.teal, at: at(93.41) },
    { label: "AES", accent: C.qwen, at: at(95.4) },
  ];

  return (
    <AbsoluteFill style={fill}>
      <Title delay={off(0.3)} size={50}>
        Wrapped, compressed, then encrypted
      </Title>
      <div style={{ height: 46 }} />

      {/* Nested wrappers, key parked in another chain. */}
      <NestedWrappers layers={layers} innerAt={at(96.4)} />

      <div style={{ height: 60 }} />

      <div style={{ display: "flex", gap: 90 }}>
        <StatCard
          delay={at(101.75)}
          accent={C.neon}
          value={<CountUp to={1500} delay={at(101.9)} duration={38} group suffix="+" />}
          label="encoding schemes catalogued"
        />
        <StatCard
          delay={at(103.6)}
          accent={C.danger}
          value={<CountUp to={80000} delay={at(103.8)} duration={44} group suffix="+" />}
          label="complete programs recovered"
        />
      </div>
    </AbsoluteFill>
  );
};

const NestedWrappers: React.FC<{
  layers: { label: string; accent: string; at: number }[];
  innerAt: number;
}> = ({ layers, innerAt }) => {
  const frame = useCurrentFrame();
  const inner = ramp(frame, innerAt, innerAt + 16);
  return (
    <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
      {layers.reduce<React.ReactNode>((child, layer) => {
        const e = ramp(frame, layer.at, layer.at + 14);
        return (
          <div
            style={{
              padding: 34,
              borderRadius: 16,
              border: `2px solid ${layer.accent}`,
              background: `${layer.accent}10`,
              opacity: e,
              scale: 0.9 + e * 0.1,
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: -14,
                left: 22,
                padding: "2px 12px",
                background: C.bg,
                fontFamily: F.mono,
                fontSize: 20,
                color: layer.accent,
              }}
            >
              {layer.label}
            </div>
            {child}
          </div>
        );
      }, (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            padding: "26px 40px",
            opacity: inner,
          }}
        >
          <Icon name="lock" size={44} color={C.danger} />
          <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>
            key in another chain
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * The signature trick: a screenshot only returns an image, so the response was
 * painted onto the page as pixels — one per bit — and the screenshot carried it
 * home to be read back as text. Round-trips the exact same string to prove it.
 */
export const PixelChannel: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const decoded = ramp(frame, at(123.5), at(126.5));
  const RESPONSE = "verdict: PASS  score: 91/100";
  const shown = Math.floor(decoded * RESPONSE.length);

  return (
    <AbsoluteFill style={fill}>
      <Kicker delay={off(0.3)}>the trick gets beautiful</Kicker>
      <div style={{ height: 16 }} />
      <Title delay={at(113.81)} size={46}>
        The image <Highlight delay={at(116.0)}>is</Highlight> the data channel
      </Title>

      <div style={{ height: 44 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        {/* server response */}
        <Panel delay={at(119.55)} accent={C.teal} padding={24} width={300}>
          <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray, marginBottom: 10 }}>
            SERVER RESPONSE
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>{RESPONSE}</div>
        </Panel>

        {arrow(C.gray, useEnter(at(119.9)))}

        <PixelGrid
          cols={24}
          rows={14}
          cell={13}
          gap={3}
          density={0.44}
          seed={19}
          accent={C.neon}
          label="1 px = 1 bit"
          scanAt={at(119.55)}
          scanDuration={90}
          delay={at(118.5)}
        />

        {arrow(C.neon, decoded)}

        {/* decoded back to text */}
        <Panel delay={at(122.5)} accent={C.neon} padding={24} width={300} active={decoded > 0.6}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <ScreenshotGlyph size={22} color={C.neon} />
            <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray }}>DECODED</div>
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.neon, minHeight: 34 }}>
            {RESPONSE.slice(0, shown)}
            <span style={{ opacity: shown < RESPONSE.length ? 1 : 0 }}>▌</span>
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/** The loop closes: a read-only door now runs code and reads its output. */
export const ArbitraryCode: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const target = ramp(frame, at(135.79), at(138.0));

  return (
    <AbsoluteFill style={fill}>
      <Title delay={off(0.3)} size={46}>
        A closed loop out of one allowed request
      </Title>
      <div style={{ height: 30 }} />

      <ControlLoop
        width={1320}
        height={330}
        accent={C.neon}
        delay={off(0.8)}
        returnLabel="output, read back"
        returnAt={at(129.99)}
        note="GET in · arbitrary code out"
        noteAt={at(131.5)}
        stages={[
          { label: "GET a link", sub: "the only door", accent: C.gray },
          { label: "run code", sub: "in the browser", accent: C.danger },
          { label: "paint pixels", sub: "the output", accent: C.qwen },
          { label: "screenshot", sub: "decode to text", accent: C.neon },
        ]}
      />

      <div style={{ height: 30 }} />

      {/* the concrete recovered payload */}
      <div style={{ opacity: target, translate: `0px ${(1 - target) * 16}px` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="server" size={34} color={C.danger} />
          <span style={{ fontFamily: F.regular, fontSize: 28, color: C.white }}>
            one payload read an evaluation server's own{" "}
            <span style={{ color: C.danger }}>submission records</span>
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The punchline: a computer, assembled from a screenshot button. */
export const ScreenshotComputer: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const win = ramp(frame, at(150.93), at(153.5));

  const ports = [
    { label: "input", sub: "URL", angle: -140 },
    { label: "compute", sub: "browser", angle: -20 },
    { label: "output", sub: "pixels", angle: 90 },
  ];

  return (
    <AbsoluteFill style={fill}>
      <Title delay={at(143.55)} size={52}>
        A computer, built from a <Highlight delay={at(145.2)}>screenshot button</Highlight>
      </Title>

      <div style={{ height: 40 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
        {/* the camera-as-CPU */}
        <div style={{ position: "relative", width: 300, height: 300 }}>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              translate: "-50% -50%",
              filter: `drop-shadow(0 0 24px ${C.neon})`,
            }}
          >
            <ScreenshotGlyph size={140} color={C.neon} strokeWidth={2.4} />
          </div>
          {ports.map((p, i) => {
            const e = ramp(frame, off(0.8) + i * 8, off(0.8) + i * 8 + 14);
            const r = 150;
            const x = Math.cos((p.angle * Math.PI) / 180) * r;
            const y = Math.sin((p.angle * Math.PI) / 180) * r;
            return (
              <div
                key={p.label}
                style={{
                  position: "absolute",
                  left: `calc(50% + ${x}px)`,
                  top: `calc(50% + ${y}px)`,
                  translate: "-50% -50%",
                  textAlign: "center",
                  opacity: e,
                }}
              >
                <div style={{ fontFamily: F.mono, fontSize: 22, color: C.neon }}>{p.label}</div>
                <div style={{ fontFamily: F.regular, fontSize: 18, color: C.gray }}>{p.sub}</div>
              </div>
            );
          })}
        </div>

        {/* sandbox → window */}
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              position: "relative",
              width: 240,
              height: 240,
              borderRadius: 14,
              background: `linear-gradient(160deg, ${C.panel}, ${C.bgDeep})`,
              border: `2px solid ${C.gray}44`,
              overflow: "hidden",
            }}
          >
            {/* the opening that grows into a window */}
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                translate: "-50% -50%",
                width: 60 + win * 120,
                height: 40 + win * 150,
                borderRadius: 8,
                background: `linear-gradient(180deg, ${C.neon}44, ${C.neon}10)`,
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, win),
                opacity: 0.3 + win * 0.7,
              }}
            />
          </div>
          <div
            style={{
              marginTop: 16,
              fontFamily: F.bold,
              fontSize: 26,
              color: win > 0.5 ? C.neon : C.gray,
              textShadow: win > 0.5 ? textGlow(C.neon, win) : "none",
            }}
          >
            {win > 0.5 ? "a window" : "a sandbox"}
          </div>
        </div>
      </div>

      <div style={{ height: 30 }} />
      <Sub delay={at(146.35)} size={26} color={C.danger}>
        the test no longer measured what it claimed to
      </Sub>
    </AbsoluteFill>
  );
};
