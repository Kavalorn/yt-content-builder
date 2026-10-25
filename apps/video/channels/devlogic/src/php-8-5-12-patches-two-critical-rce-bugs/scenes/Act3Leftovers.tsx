import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Highlight, Kicker, Mono, Title } from "../../shared/Type";
import { C, EASE } from "../../shared/theme";
import { UseAfterFree } from "../components/UseAfterFree";
import { rel, type SceneComponent } from "../timeline";

/** Bug two is about leftovers: a worker that keeps a dangling pointer. */
export const Worker: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 80 }}>
      <Kicker delay={r(138.9)} accent={C.danger}>
        Bug #2 · CVE-2026-109619
      </Kicker>
      <div style={{ height: 14 }} />
      <Title delay={r(139.1)} size={46}>
        A worker keeps the <Highlight delay={r(141.5)}>leftovers</Highlight>
      </Title>
      <div style={{ height: 40 }} />
      <UseAfterFree serveAt={r(144.4)} fatalAt={r(147.7)} danglingAt={r(152.4)} reuseAt={r(158.8)} />
    </AbsoluteFill>
  );
};

/** A classic use-after-free, escalated to RCE on a real application. */
export const Escalation: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const logo = interpolate(frame, [r(164.46), r(164.46) + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Title delay={r(162.4)} size={44}>
        A classic <Highlight delay={r(162.9)}>use-after-free</Highlight>
      </Title>
      <div style={{ height: 54 }} />
      <FlowChain
        delays={[r(162.6), r(163.4), r(164.4), r(166.5)]}
        nodes={[
          { label: "Fatal error", sub: "wrong moment" },
          { label: "Stale pointer", sub: "freed memory" },
          { label: "Next request", sub: "follows it" },
          { label: "RCE", sub: "real-world app", accent: C.danger },
        ]}
      />
      <div
        style={{
          marginTop: 54,
          display: "flex",
          alignItems: "center",
          gap: 16,
          opacity: logo,
          translate: `0px ${interpolate(logo, [0, 1], [14, 0])}px`,
        }}
      >
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 10,
            background: "#F4F6F8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Img src={staticFile("resources/yt-video-67/logos/apache.svg")} style={{ width: 32, height: 32 }} />
        </div>
        <Mono delay={0} size={24} color={C.gray}>
          Demonstrated on Apache with mod_php
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/** Both bugs live in the trunk every request flows through. */
export const SharedTrunk: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Title delay={r(175.5)} size={44}>
        Both live where <Highlight delay={r(184.0)}>every request</Highlight> goes
      </Title>
      <div style={{ height: 44 }} />
      <LayerStack
        width={820}
        height={420}
        highlight={[1, 2]}
        highlightAt={r(177.5)}
        note="Nearly every request passes through here"
        noteAt={r(184.0)}
        delay={r(175.7)}
        layers={[
          { label: "Your application", sub: "site code" },
          { label: "Error handling", sub: "bug #2", accent: C.danger },
          { label: "Memory management", sub: "bug #1", accent: C.danger },
          { label: "Core engine", sub: "the hot path" },
        ]}
      />
    </AbsoluteFill>
  );
};

/** Touching that trunk carries three costs. */
export const CostOfTouching: SceneComponent = ({ start }) => {
  const r = rel(start);
  const costs = [
    { icon: "layers" as const, title: "Compatibility", sub: "break existing code" },
    { icon: "bolt" as const, title: "Performance", sub: "slow every request" },
    { icon: "box" as const, title: "Extensions", sub: "force third-party changes" },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Kicker delay={r(191.5)} accent={C.danger}>
        Why it was so hard to fix
      </Kicker>
      <div style={{ height: 46 }} />
      <div style={{ display: "flex", gap: 32 }}>
        {costs.map((c, i) => (
          <FeatureCard
            key={c.title}
            delay={r(191.7) + i * 10}
            accent={C.danger}
            width={360}
            icon={<Icon name={c.icon} size={40} color={C.danger} />}
            title={c.title}
            sub={c.sub}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** The channel's mid-film like + subscribe beat. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(200.3)} likeAt={r(204.3)} pressAt={r(205.1)} />
    </AbsoluteFill>
  );
};

/** Bridge: the fix for bug one took far too long. */
export const TookTooLong: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 110 }}>
      <Title delay={r(206.6)} size={52} align="center">
        The fix took <Highlight delay={r(208.0)}>far longer</Highlight> than it should have
      </Title>
    </AbsoluteFill>
  );
};
