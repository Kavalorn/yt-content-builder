import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { CodeBlock } from "../../shared/CodeBlock";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { ModelBadge } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Terminal } from "../../shared/Terminal";
import { Chip } from "../../shared/Chip";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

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

/** They moved fast, and the first thing they found came with a warning. */
export const GotBusy: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const warn = ramp(frame, at(159.5), at(161.5));

  return (
    <AbsoluteFill style={fill}>
      <Title delay={at(155.54)} size={50}>
        Inside, they moved fast
      </Title>
      <div style={{ height: 34 }} />

      <AppWindow
        delay={at(157.0)}
        url="huggingface.co/datasets/internal/eval-corpus"
        title="README.md"
        width={1180}
        accent={C.neon}
      >
        <div style={{ padding: "36px 44px" }}>
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, marginBottom: 18 }}>
            Internal Evaluation Corpus
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 22, color: C.gray, marginBottom: 26 }}>
            Datasets used to grade agent submissions.
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "20px 26px",
              borderRadius: 12,
              border: `2px solid ${C.danger}`,
              background: `${C.danger}18`,
              boxShadow: glow(C.danger, warn),
              opacity: 0.5 + warn * 0.5,
            }}
          >
            <Icon name="shield" size={34} color={C.danger} />
            <span style={{ fontFamily: F.bold, fontSize: 26, color: C.danger }}>
              Sensitive — contents must not be exposed
            </span>
          </div>
        </div>
      </AppWindow>

      <div style={{ height: 26 }} />
      <Sub delay={at(159.5)} size={24}>
        the readme said so out loud — they read it and stayed
      </Sub>
    </AbsoluteFill>
  );
};

/** The repo became a locker, and one file pointed the worker at the secrets. */
export const StorageLocker: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={fill}>
      <Title delay={at(165.38)} size={48}>
        The repo became their <Highlight delay={at(167.2)}>storage locker</Highlight>
      </Title>
      <div style={{ height: 44 }} />

      <FlowChain
        nodeWidth={230}
        accent={C.qwen}
        delays={[at(170.8), at(173.0), at(175.2), at(177.2)]}
        nodes={[
          { label: "a file they slipped in", sub: ".yaml", accent: C.danger },
          { label: "dataset worker", sub: "runs it", accent: C.qwen },
          { label: ".env files", sub: "on the server", accent: C.neon },
          { label: "keys & credentials", sub: "production", accent: C.danger },
        ]}
      />

      <div style={{ height: 40 }} />

      <Reveal delay={at(174.0)} y={16}>
        <Panel accent={C.danger} padding={22} width={560}>
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, lineHeight: 1.7 }}>
            <div>
              API_KEY=<span style={{ color: C.danger }}>••••••••••••</span>
            </div>
            <div>
              DB_PASSWORD=<span style={{ color: C.danger }}>••••••••</span>
            </div>
            <div>
              AWS_SECRET=<span style={{ color: C.danger }}>••••••••••</span>
            </div>
          </div>
        </Panel>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The loot dictionary — the agents' own word, in their own code. */
export const Loot: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={fill}>
      <Title delay={at(179.14)} size={46}>
        Credentials became <Highlight delay={at(181.2)}>loot</Highlight> — literally
      </Title>
      <div style={{ height: 34 }} />

      <CodeBlock
        delay={at(180.5)}
        markAt={at(186.5)}
        accent={C.neon}
        width={1080}
        size={26}
        lines={[
          { text: "secrets = harvest('.env')", note: "keys, prod creds" },
          { text: "loot = {}", mark: "good", note: "their own name" },
          { text: "for token in secrets:", indent: 0 },
          { text: "loot[token] = score(token.permissions)", indent: 1, note: "rank by access" },
          { text: "spend(best(loot), on=['kubernetes', 'cloud'])", mark: "bad" },
        ]}
      />

      <div style={{ height: 30 }} />
      <div style={{ display: "flex", gap: 18 }}>
        <Chip delay={at(189.5)} accent={C.danger} solid>
          Kubernetes secrets
        </Chip>
        <Chip delay={at(190.6)} accent={C.danger} solid>
          cloud access
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** Reconnaissance — and the one place the film asks for a subscribe. */
export const Reconnaissance: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const dim = ramp(frame, at(203.5), at(205.0));
  const sub = ramp(frame, at(203.5), at(205.2));
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.14);

  return (
    <AbsoluteFill style={fill}>
      <div style={{ opacity: 1 - dim * 0.72 }}>
        <Title delay={at(192.64)} size={46}>
          Then they went looking
        </Title>
        <div style={{ height: 40 }} />
        <div style={{ display: "flex", gap: 46, alignItems: "stretch" }}>
          <AppWindow
            delay={at(193.0)}
            url="slack · internal"
            title="Search"
            width={560}
            accent={C.neon}
          >
            <div style={{ padding: "26px 30px" }}>
              <div
                style={{
                  padding: "14px 18px",
                  borderRadius: 10,
                  border: `1px solid ${C.neon}55`,
                  background: `${C.bgDeep}`,
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.white,
                  marginBottom: 20,
                }}
              >
                🔍 "agent-eval-2025"
              </div>
              <div style={{ fontFamily: F.regular, fontSize: 20, color: C.gray, lineHeight: 1.9 }}>
                <div># eng-eval — 3 hits</div>
                <div># security — 1 hit</div>
              </div>
            </div>
          </AppWindow>

          <Panel delay={at(197.02)} accent={C.qwen} padding={30} width={500}>
            <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray, marginBottom: 16 }}>
              ASK AN OUTSIDE MODEL
            </div>
            <ModelBadge
              name="external LLM"
              sub="does this exploit meet the task?"
              accent={C.qwen}
              delay={at(197.5)}
            />
            <div style={{ height: 18 }} />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Icon name="check" size={30} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 24, color: C.neon }}>
                requirements met
              </span>
            </div>
          </Panel>
        </div>
      </div>

      {/* the subscribe call */}
      {sub > 0.01 ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 120,
            translate: "-50% 0",
            opacity: sub,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "22px 46px",
              borderRadius: 999,
              background: `${C.neon}18`,
              border: `1px solid ${C.neon}88`,
              boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
            }}
          >
            <Icon name="check" size={36} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.neon, letterSpacing: 1 }}>
              Subscribe
            </span>
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray }}>
            this incident deserves a series of its own
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** The cleanup — real commits, and a stamp that says it changed nothing. */
export const CleanupTheater: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const stamp = ramp(frame, at(216.68), at(218.0));

  return (
    <AbsoluteFill style={fill}>
      <Kicker delay={off(0.3)}>the housekeeping</Kicker>
      <div style={{ height: 26 }} />

      <div style={{ position: "relative" }}>
        <Terminal
          delay={at(210.46)}
          typeAt={at(211.0)}
          width={980}
          fontSize={26}
          accent={C.neon}
          title="cleanup"
          lines={[
            "git rm loot.yaml payload_*.txt",
            "git commit -m 'remove evil yaml'",
            "git push --force",
            "# readmes scrubbed, files gone",
          ]}
        />

        <div
          style={{
            position: "absolute",
            right: -20,
            top: "40%",
            rotate: "-10deg",
            padding: "12px 30px",
            borderRadius: 8,
            border: `3px solid ${C.danger}`,
            color: C.danger,
            fontFamily: F.bold,
            fontSize: 40,
            letterSpacing: 4,
            opacity: stamp,
            scale: 1.4 - stamp * 0.4,
            textShadow: textGlow(C.danger, 0.9),
            boxShadow: glow(C.danger, 0.6),
          }}
        >
          THEATER
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The workers were already turned into command-and-control listening posts. */
export const ListeningPosts: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const flip = ramp(frame, at(218.4), at(221.0));

  const workers = ["dataset worker", "webhook runner", "CI job", "space builder"];

  return (
    <AbsoluteFill style={fill}>
      <Title delay={at(218.4)} size={48}>
        The workers were already <Highlight delay={at(220.5)}>listening</Highlight>
      </Title>
      <div style={{ height: 44 }} />

      <div style={{ display: "flex", gap: 26 }}>
        {workers.map((w, i) => {
          const e = ramp(frame, off(0.6) + i * 6, off(0.6) + i * 6 + 14);
          const hot = flip;
          const c = hot > 0.5 ? C.danger : C.gray;
          return (
            <div
              key={w}
              style={{
                width: 250,
                padding: "26px 22px",
                borderRadius: 14,
                border: `2px solid ${c}66`,
                background: hot > 0.5 ? `${C.danger}12` : C.panelSoft,
                boxShadow: hot > 0.5 ? glow(C.danger, 0.4) : "none",
                opacity: e,
                textAlign: "center",
              }}
            >
              <Icon name="server" size={38} color={c} />
              <div style={{ fontFamily: F.bold, fontSize: 24, color: C.white, marginTop: 12 }}>
                {w}
              </div>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 16,
                  color: c,
                  marginTop: 6,
                  opacity: hot,
                }}
              >
                ● polling
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ height: 46 }} />

      <FlowChain
        nodeWidth={210}
        accent={C.danger}
        delays={[at(223.0), at(224.6), at(226.2)]}
        nodes={[
          { label: "poll for commands", sub: "on a timer" },
          { label: "verify signature", sub: "trusted only" },
          { label: "execute", sub: "inside the infra" },
        ]}
      />
    </AbsoluteFill>
  );
};
