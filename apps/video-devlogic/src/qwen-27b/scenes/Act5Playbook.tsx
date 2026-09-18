import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { CodeBlock } from "../../shared/CodeBlock";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { Terminal } from "../../shared/Terminal";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";
import { FP8_GB, MODEL, Q4_GB_LOW } from "../numbers";

const DIR = "yt-video-qwen-3.8";

/**
 * Act 5 · The day-one playbook.
 *
 * Two tracks, and the act keeps them visually separate throughout: production
 * serving on one side, local evaluation on the other, with `LocalTrack` as the
 * explicit switch between them. The closing scene puts them back together only
 * to say they are not measuring the same thing.
 *
 * Nothing in this act imitates a vendor page. The two windows on screen are a
 * terminal and an endpoint the viewer would run on their own machine — surfaces
 * they own — which is the line `MANIFEST.md` draws.
 */

export const DayOneOpen: SceneComponent = () => {
  const R = off;
  const CUT = R(3.5);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={CUT}>
        <ChapterCard index="04" title="The day-one playbook" kicker="Part" />
      </Beat>

      <Beat from={CUT} duration={off(11.38) - CUT}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 46,
          }}
        >
          <Kicker delay={2} accent={C.neon}>
            If this is going into production
          </Kicker>
          <div style={{ display: "flex", gap: 30 }}>
            {[
              { icon: "shield" as const, label: "Reliability", at: 24 },
              { icon: "bolt" as const, label: "Throughput", at: 40 },
              { icon: "users" as const, label: "Concurrent requests", at: 54 },
            ].map((item) => (
              <Panel
                key={item.label}
                delay={item.at}
                accent={C.neon}
                active
                width={400}
                padding={40}
                style={{ alignItems: "center", gap: 20 }}
              >
                <Icon name={item.icon} size={60} color={C.neon} />
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 34,
                    color: C.white,
                    textAlign: "center",
                    lineHeight: 1.15,
                  }}
                >
                  {item.label}
                </div>
              </Panel>
            ))}
          </div>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** SGLang has no CC0 mark, so it is set typographically rather than faked —
 * see MANIFEST.md. Two engines, equal weight on screen, because the narration
 * gives them equal weight. */
export const ServingEngines: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 56,
      }}
    >
      <div style={{ display: "flex", gap: 44 }}>
        <Panel
          delay={R(0.5)}
          accent={C.neon}
          active
          width={520}
          padding={54}
          style={{ alignItems: "center", gap: 26 }}
        >
          <Logo name="vllm" dir={DIR} size={92} delay={R(0.7)} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              color: C.neon,
              textShadow: textGlow(C.neon),
            }}
          >
            vLLM
          </div>
        </Panel>
        <Panel
          delay={R(1.9)}
          accent={C.neon}
          active
          width={520}
          padding={54}
          style={{ alignItems: "center", gap: 26 }}
        >
          <Icon name="server" size={92} color={C.neon} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              color: C.neon,
              textShadow: textGlow(C.neon),
            }}
          >
            SGLang
          </div>
        </Panel>
      </div>

      <Reveal delay={R(7.4)} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "22px 48px",
            borderRadius: 14,
            border: `1px solid ${C.neon}`,
            background: `${C.neon}12`,
            boxShadow: glow(C.neon, 1.1),
          }}
        >
          <Icon name="check" size={40} color={C.neon} />
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>
            Day-one support, both engines
          </div>
        </div>
      </Reveal>

      <Mono delay={R(10.6)} size={24} color={C.gray} style={{ letterSpacing: 4 }}>
        as the Qwen team has shipped it historically
      </Mono>
    </AbsoluteFill>
  );
};

export const DockerDeploy: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 46,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Logo name="docker" dir={DIR} size={108} delay={R(0.3)} label="container" />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 56,
            color: C.gray,
          }}
        >
          +
        </div>
        <Logo name="vllm" dir={DIR} size={108} delay={R(0.8)} label="serving" />
      </div>
      <Title delay={R(2.0)} size={58} accent={C.neon}>
        The cleanest path forward
      </Title>
      <Mono delay={R(3.4)} size={26} color={C.gray} style={{ letterSpacing: 4 }}>
        one production image · one command · reproducible
      </Mono>
    </AbsoluteFill>
  );
};

/** A terminal, on hardware the viewer owns — not a screenshot of anyone's
 * product page. */
export const OpenAiCompatible: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 42,
      }}
    >
      <Terminal
        title="your own hardware"
        lines={[
          "docker run --gpus all vllm/vllm-openai --model qwen3.8-27b",
          "",
          "INFO  Started server process",
          "INFO  Uvicorn running on http://0.0.0.0:8000",
        ]}
        delay={R(0.3)}
        typeAt={R(0.9)}
        cps={40}
        accent={C.neon}
        width={1280}
        fontSize={28}
      />
      <Reveal delay={R(4.0)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "18px 40px",
            borderRadius: 999,
            border: `1px solid ${C.neon}`,
            background: `${C.neon}12`,
          }}
        >
          <Icon name="globe" size={34} color={C.neon} />
          <div style={{ fontFamily: F.bold, fontSize: 38, color: C.neon }}>
            OpenAI-compatible endpoint
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The concrete payoff of the whole act: two lines change and the client code
 * does not. Marking the old lines `bad` and the new ones `good` is the point —
 * the viewer should be able to see the diff, not read about it.
 */
export const SwapBaseUrl: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 40,
      }}
    >
      {/* Anthropic's Simple Icons mark is #191919 and disappears against this
          background, so the vendor the code currently points at is named by the
          code itself rather than by a logo that would read as a smudge. */}
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Logo name="python" dir={DIR} size={54} delay={R(0.4)} />
        <Mono size={24} color={C.gray} delay={R(0.9)}>
          existing frontends · agent frameworks · client code
        </Mono>
      </div>

      <CodeBlock
        title="client.py — the entire migration"
        lines={[
          { text: "client = OpenAI(" },
          {
            text: 'base_url="https://api.openai.com/v1",',
            indent: 2,
            mark: "bad",
            note: "someone else's box",
          },
          {
            text: 'api_key=os.environ["OPENAI_API_KEY"],',
            indent: 2,
            mark: "bad",
          },
          { text: ")" },
          { text: "" },
          { text: "client = OpenAI(" },
          {
            text: 'base_url="http://192.168.1.42:8000/v1",',
            indent: 2,
            mark: "good",
            note: "your box",
          },
          { text: 'api_key="not-needed-locally",', indent: 2, mark: "good" },
          { text: ")" },
        ]}
        delay={R(2.6)}
        markAt={R(8.4)}
        accent={C.neon}
        width={1340}
        size={30}
      />

      <Reveal delay={R(12.4)} y={18}>
        <Sub size={30}>Everything else slots into place unchanged</Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** PagedAttention gets the KV-cache icon on purpose — act 4 spent 75 seconds
 * making that the viewer's problem, and this is the frame that answers it. */
export const VllmFeatures: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 46,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        What you get for free
      </Kicker>
      <div style={{ display: "flex", gap: 32, alignItems: "stretch" }}>
        <FeatureCard
          icon={<Icon name="layers" size={52} />}
          title="Continuous batching"
          accent={C.neon}
          delay={R(0.9)}
          width={430}
          sub="Requests keep the GPU busy instead of queueing behind each other"
        />
        <FeatureCard
          icon={<Icon name="cpu" size={52} />}
          title="PagedAttention"
          accent={C.neon}
          delay={R(3.6)}
          width={430}
          sub="The KV cache from the last chapter, managed properly"
        />
        <FeatureCard
          icon={<Icon name="lock" size={52} />}
          title="Your network"
          accent={C.neon}
          delay={R(7.6)}
          width={430}
          sub="Proprietary data never leaves the building"
        />
      </div>
    </AbsoluteFill>
  );
};

/** The switch between the act's two tracks. Production dims, local lights. */
export const LocalTrack: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const SWITCH = R(1.6);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 54,
      }}
    >
      <div style={{ display: "flex", alignItems: "stretch", gap: 40 }}>
        <Panel
          delay={R(0.3)}
          accent={C.gray}
          width={520}
          padding={48}
          style={{
            alignItems: "center",
            gap: 20,
            opacity: interpolate(frame, [SWITCH, SWITCH + 10], [1, 0.38], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <Icon name="server" size={64} color={C.gray} />
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>
            Production serving
          </div>
          <Mono size={22} color={C.gray}>
            vLLM · SGLang · FP8
          </Mono>
        </Panel>

        <Panel
          delay={SWITCH}
          accent={C.neon}
          active
          width={520}
          padding={48}
          style={{ alignItems: "center", gap: 20 }}
        >
          <Icon name="download" size={64} color={C.neon} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 40,
              color: C.neon,
              textShadow: textGlow(C.neon),
            }}
          >
            Quantised local builds
          </div>
          <Mono size={22} color={C.neon}>
            your daily driver
          </Mono>
        </Panel>
      </div>

      <ChipRow
        items={["local evaluation", "rapid prototyping", "just testing it"]}
        accent={C.neon}
        delay={R(4.4)}
        stagger={14}
        size={27}
      />
    </AbsoluteFill>
  );
};

export const GgufReady: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 40,
      }}
    >
      <Title delay={R(0.2)} size={58}>
        The community is <span style={{ color: C.neon }}>fast</span>
      </Title>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {["Q4_K_M", "Q5_K_M", "Q6_K", "Q8_0"].map((q, i) => (
          <Reveal key={q} delay={R(2.0) + i * 7} y={12} duration={10}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                width: 760,
                padding: "16px 30px",
                borderRadius: 12,
                border: `1px solid ${C.neon}44`,
                background: `${C.panel}77`,
              }}
            >
              <Icon name="check" size={30} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 30, color: C.white }}>
                qwen3.8-27b-{q}.gguf
              </span>
              <span
                style={{
                  marginLeft: "auto",
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.neon,
                }}
              >
                available
              </span>
            </div>
          </Reveal>
        ))}
      </div>
      <Mono delay={R(4.6)} size={21} color={C.gray}>
        optimised GGUF builds, already published by the community
      </Mono>
    </AbsoluteFill>
  );
};

export const OllamaLmStudio: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 52,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        Fastest path to testing it today
      </Kicker>
      <div style={{ display: "flex", gap: 40 }}>
        <Panel
          delay={R(2.6)}
          accent={C.neon}
          active
          width={430}
          padding={48}
          style={{ alignItems: "center", gap: 22 }}
        >
          <Logo name="ollama" dir={DIR} size={86} delay={R(2.7)} />
          <div style={{ fontFamily: F.bold, fontSize: 48, color: C.neon }}>
            Ollama
          </div>
        </Panel>
        <Panel
          delay={R(3.4)}
          accent={C.neon}
          active
          width={430}
          padding={48}
          style={{ alignItems: "center", gap: 22 }}
        >
          <Logo name="lmstudio" dir={DIR} size={86} delay={R(3.5)} />
          <div style={{ fontFamily: F.bold, fontSize: 48, color: C.neon }}>
            LM Studio
          </div>
        </Panel>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Logo name="ubuntu" dir={DIR} size={52} delay={R(1.2)} label="workstation" />
        <Chip delay={R(1.6)} accent={C.gray} size={26}>
          or a Mac
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The command's *shape*, with the tag deferred to the model page. The exact
 * published tag was never verified, and typing a confident-looking string the
 * viewer would paste into a terminal is precisely the kind of invention
 * FACT-CHECK.md rules out.
 */
export const OneCommand: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 40,
      }}
    >
      <Terminal
        title="one command"
        lines={["ollama run qwen3.8:27b", "", ">>> "]}
        delay={R(0.3)}
        typeAt={R(1.4)}
        cps={13}
        accent={C.neon}
        width={1100}
        fontSize={40}
      />
      <Reveal delay={R(5.0)} y={18}>
        <Mono size={23} color={C.gray} style={{ letterSpacing: 2 }}>
          check the model page for the exact 4-bit tag
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

export const UnslothControl: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 50,
      }}
    >
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 64,
          letterSpacing: 6,
          color: C.neon,
          textShadow: textGlow(C.neon, 1.4),
        }}
      >
        <Reveal delay={R(3.4)} y={18}>
          unsloth
        </Reveal>
      </div>

      <FlowChain
        nodes={[
          { label: MODEL, sub: "the released weights" },
          { label: "Your quantisation", sub: "granular control" },
          { label: "GGUF / AWQ", sub: "sized to your card" },
        ]}
        accent={C.neon}
        delay={R(5.4)}
        stagger={20}
        nodeWidth={400}
      />

      <Reveal delay={R(10.4)} y={18}>
        <Sub size={30} style={{ maxWidth: 1180 }}>
          Tailored exactly to the hardware constraint you actually have
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The honest caveat, and deliberately number-free: what a local 4-bit build
 * tells you and what it cannot. No latency or throughput figure appears here,
 * because none was measured and none is spoken.
 */
export const NotProduction: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 44,
      }}
    >
      <SplitCompare
        delay={R(0.4)}
        gap={80}
        centerGlyph={
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>
            ≠
          </div>
        }
        left={
          <Panel
            delay={R(0.6)}
            accent={C.neon}
            active
            width={600}
            padding={48}
            style={{ gap: 22 }}
          >
            <Mono size={21} color={C.neon} style={{ letterSpacing: 5 }}>
              LOCAL · 4-BIT · {Q4_GB_LOW} GB
            </Mono>
            <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>
              Tells you the truth about
            </div>
            {["tone", "reasoning", "baseline coding skill"].map((item) => (
              <div
                key={item}
                style={{ display: "flex", alignItems: "center", gap: 14 }}
              >
                <Icon name="check" size={26} color={C.neon} />
                <span
                  style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}
                >
                  {item}
                </span>
              </div>
            ))}
          </Panel>
        }
        right={
          <Panel
            delay={R(7.4)}
            accent={C.qwen}
            active
            width={600}
            padding={48}
            style={{ gap: 22 }}
          >
            <Mono size={21} color={C.qwen} style={{ letterSpacing: 5 }}>
              PRODUCTION · FP8 · {FP8_GB} GB
            </Mono>
            <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>
              Tells you nothing about
            </div>
            {["latency", "throughput under load"].map((item) => (
              <div
                key={item}
                style={{ display: "flex", alignItems: "center", gap: 14 }}
              >
                <Icon name="cross" size={26} color={C.qwen} />
                <span
                  style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}
                >
                  {item}
                </span>
              </div>
            ))}
          </Panel>
        }
      />
      <Mono delay={R(13.2)} size={24} color={C.gray} style={{ letterSpacing: 3 }}>
        evaluate on one, benchmark on the other
      </Mono>
    </AbsoluteFill>
  );
};
