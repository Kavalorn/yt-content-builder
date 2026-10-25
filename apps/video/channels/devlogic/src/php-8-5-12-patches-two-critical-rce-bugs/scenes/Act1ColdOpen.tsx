import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { CrackTimeline } from "../components/CrackTimeline";
import { ServerStack } from "../components/ServerStack";
import { VersionBoard } from "../components/VersionBoard";
import { rel, type SceneComponent } from "../timeline";

/**
 * The hook (CLAUDE.md rule 4). One unauthenticated request detonates the PHP
 * engine on a default Apache + mod_php box while the site's own code above it
 * never runs. The whole claim is the picture, not the words.
 */
export const OneRequest: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Reveal delay={r(0.66)}>
        <Kicker delay={0}>No login · no password</Kicker>
      </Reveal>
      <div style={{ height: 34 }} />
      <ServerStack
        packetAt={r(7.0)}
        breachAt={r(9.6)}
        packetLabel="1 request"
        appTag="0 lines run"
        verdict="unauthenticated → remote code execution"
        verdictAt={r(10.2)}
      />
    </AbsoluteFill>
  );
};

/** The two CVEs, named side by side. */
export const TwoCritical: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cves = [
    { id: "CVE-2026-109618", name: "RCE via OOM corruption", ghsa: "GHSA-w8hw-w9fx-j79w" },
    { id: "CVE-2026-109619", name: "RCE via stale state", ghsa: "GHSA-6wmf-4rv5-p3rp" },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={r(13.9)} size={54}>
        Two <Highlight delay={r(14.4)}>critical</Highlight> bugs, patched today
      </Title>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", gap: 36 }}>
        {cves.map((c, i) => (
          <Panel key={c.id} delay={r(14.6) + i * 8} accent={C.danger} width={560}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="alert" size={30} color={C.danger} />
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.danger }}>{c.id}</div>
            </div>
            <div style={{ height: 14 }} />
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{c.name}</div>
            <div style={{ height: 10 }} />
            <div style={{ fontFamily: F.mono, fontSize: 17, color: C.gray }}>{c.ghsa}</div>
          </Panel>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Root cause is old: first signs 2024, two reports the same day, then the leak. */
export const OldRootCause: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Title delay={r(17.2)} size={48}>
        The root cause <Highlight delay={r(17.8)}>wasn't new</Highlight>
      </Title>
      <div style={{ height: 40 }} />
      <CrackTimeline
        drawAt={r(18.9)}
        nodes={[
          { x: 0.08, date: "2024", label: "first signs, in an audit", at: r(18.9) },
          { x: 0.55, date: "Aug 11, 2026", label: "two teams, same day", at: r(23.2) },
          { x: 0.92, date: "Oct 2026", label: "then it leaked", at: r(29.0) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The day before release, the coordinated disclosure fell apart. */
export const EverythingLeaked: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 110 }}>
      <Title delay={r(29.9)} size={48} align="left">
        The day before release, it all <Highlight delay={r(30.6)}>leaked</Highlight>
      </Title>
      <div style={{ height: 50 }} />
      <BulletList
        accent={C.danger}
        size={32}
        delays={[r(32.5), r(34.8), r(39.0)]}
        items={[
          { text: "Bug IDs hit social media", icon: <Icon name="chat" size={28} color={C.danger} /> },
          {
            text: "A security firm posted its exploit video",
            icon: <Icon name="eye" size={28} color={C.danger} />,
          },
          {
            text: "A distributor shipped the fix 6h early",
            icon: <Icon name="clock" size={28} color={C.danger} />,
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The payoff of the act: the four patched versions, and the instruction. */
export const UpdateFirst: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const logoShow = interpolate(frame, [r(55.76), r(55.76) + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Kicker delay={r(46.1)} accent={C.neon}>
        The fixed versions
      </Kicker>
      <div style={{ height: 40 }} />
      <VersionBoard delay={r(47.8)} stagger={9} />
      <div style={{ height: 56 }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          opacity: logoShow,
          translate: `0px ${interpolate(logoShow, [0, 1], [16, 0])}px`,
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 10,
            background: "#F4F6F8",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Img src={staticFile("resources/yt-video-67/logos/apache.svg")} style={{ width: 32, height: 32 }} />
        </div>
        <Mono delay={0} size={26} color={C.white}>
          On Apache or PHP-FPM, below these? Update now.
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/** Bridge: pause and update, then come back — who really guards the web. */
export const ComeBack: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.5, 1, 0.5]);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <div
        style={{
          opacity: interpolate(frame, [r(62), r(63)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          boxShadow: glow(C.neon, pulse),
          borderRadius: 999,
          padding: 26,
          border: `1px solid ${C.neon}55`,
        }}
      >
        <Icon name="globe" size={92} color={C.neon} />
      </div>
      <div style={{ height: 46 }} />
      <Title delay={r(63.5)} size={46} align="center">
        Who is actually <Highlight delay={r(68.0)}>guarding</Highlight> a huge part of the web?
      </Title>
      <div style={{ height: 24 }} />
      <Sub delay={r(65.0)} size={26}>
        These bugs work in a genuinely wild way
      </Sub>
    </AbsoluteFill>
  );
};
