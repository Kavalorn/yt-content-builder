import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { CodeBlock } from "../../shared/CodeBlock";
import { GateSequence } from "../../shared/GateSequence";
import { Icon } from "../../shared/Icons";
import { LaptopFrame } from "../../shared/LaptopFrame";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { SpeedupBars } from "../../shared/SpeedupBars";
import { Kicker } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { ThreadRace } from "../components/ThreadRace";
import { ramp, Strike, Tag } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const center: React.CSSProperties = { alignItems: "center", justifyContent: "center" };

const hash = (i: number, salt: number) => {
  const s = Math.sin(i * 41.3 + salt * 17.1) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Host code launching a GPU kernel: the Rust side on the left, the kernel and
 * its blinking cores on the right, and the kernel's language on its card.
 * `swapAt` strikes CUDA C++ and puts Rust in its place.
 */
const LaunchDiagram: React.FC<{ at: number; arrowAt: number; kernelAt: number; swapAt?: number }> = ({
  at,
  arrowAt,
  kernelAt,
  swapAt,
}) => {
  const frame = useCurrentFrame();
  const arrow = ramp(frame, arrowAt, 14);
  const swapped = swapAt === undefined ? 0 : ramp(frame, swapAt, 12);
  const card: React.CSSProperties = {
    borderRadius: 20,
    border: `1.5px solid ${C.teal}`,
    background: "rgba(26,30,35,0.88)",
    padding: 34,
    display: "flex",
    flexDirection: "column",
    gap: 20,
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
      <div style={{ ...card, width: 380, opacity: ramp(frame, at, 14) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="cpu" size={46} color={C.white} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>host code</span>
        </div>
        <Mark name="rust" size={80} delay={at} label="Rust" style={{ alignSelf: "flex-start" }} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon, opacity: arrow }}>launch</span>
        <div style={{ position: "relative", width: 180, height: 4 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: C.neon,
              boxShadow: glow(C.neon, 0.6),
              transform: `scaleX(${arrow})`,
              transformOrigin: "left center",
            }}
          />
          <div
            style={{
              position: "absolute",
              right: -6,
              top: -9,
              borderTop: "11px solid transparent",
              borderBottom: "11px solid transparent",
              borderLeft: `16px solid ${C.neon}`,
              opacity: arrow,
            }}
          />
        </div>
      </div>

      <div style={{ ...card, width: 700, borderColor: C.neon, boxShadow: glow(C.neon, 0.4), opacity: ramp(frame, kernelAt, 14) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="gpu" size={46} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>kernel</span>
          <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>on the GPU</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(24, 1fr)", gap: 5 }}>
          {Array.from({ length: 24 * 5 }, (_, i) => {
            const on = hash(i, Math.floor(frame / 5)) > 0.55;
            return <div key={i} style={{ height: 14, borderRadius: 2, background: on ? C.neon : `${C.teal}55` }} />;
          })}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ opacity: 1 - swapped * 0.5 }}>
            {swapAt === undefined ? (
              <Mark name="cplusplus" size={70} delay={kernelAt + 8} label="CUDA C++" />
            ) : (
              <Strike at={swapAt}>
                <Mark name="cplusplus" size={70} delay={kernelAt + 8} label="CUDA C++" />
              </Strike>
            )}
          </div>
          {swapAt !== undefined ? <Mark name="rust" size={70} delay={swapAt + 6} label="CUDA Rust" /> : null}
        </div>
      </div>
    </div>
  );
};

/**
 * The bug class tests miss, then NVIDIA's bet and the thing it bets on: GPU
 * kernels, launched from Rust but written in another language until now.
 */
export const KernelLanguage: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const blink = Math.floor((frame - at(436.4)) / 9) % 3 === 0 && frame > at(436.4) ? 1 : 0.15;

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(441.4)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 70 }}>
          <Panel delay={at(435.2)} width={760} padding={40}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Icon name="check" size={50} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>all tests pass</span>
              <div style={{ marginLeft: "auto", opacity: blink }}>
                <Icon name="target" size={44} color={C.danger} />
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 24 }}>
              {Array.from({ length: 20 }, (_, i) => (
                <div key={i} style={{ flex: 1, height: 18, borderRadius: 3, background: `${C.neon}aa` }} />
              ))}
            </div>
          </Panel>
          <div style={{ display: "flex", gap: 70 }}>
            <Mark name="nvidia" size={110} delay={at(438.4)} label="NVIDIA" />
            <Mark name="rust" size={110} delay={at(439.4)} label="Rust" />
          </div>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(441.4)} to={at(454.4)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 50 }}>
          <Tag delay={at(441.6)} size={26}>
            the math behind AI runs in kernels
          </Tag>
          <LaunchDiagram at={at(446.8)} arrowAt={at(447.6)} kernelAt={at(441.6)} />
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * CUDA Rust: the kernel's own language flips to Rust, then the two tracks it
 * ships as, the engines already using one of them, and the honest stamp.
 */
export const CudaRust: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const stamp = ramp(frame, at(460.4), 10);

  const tracks = [
    { name: "cuda-oxide", model: "SIMT", lines: ["custom rustc backend", "early alpha · pinned nightly"], at: 459.9 },
    { name: "cutile-rs", model: "tile model", lines: ["stable Rust 1.89+ · CUDA 13.3", "on crates.io"], at: 460.6 },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(459.5)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 60 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <Mark name="nvidia" size={80} delay={at(453.8)} />
            <div style={{ opacity: ramp(frame, at(455.6), 12) }}>
              <div style={{ fontFamily: F.display, fontSize: 64, color: C.white }}>CUDA Rust</div>
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>announced Sep 8, 2026</div>
            </div>
          </div>
          <LaunchDiagram at={0} arrowAt={0} kernelAt={0} swapAt={at(457.2)} />
        </AbsoluteFill>
      </Phase>

      <Phase from={at(459.5)} to={at(467.4)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 50 }}>
          <div style={{ display: "flex", gap: 50 }}>
            {tracks.map((t) => (
              <Panel key={t.name} delay={at(t.at)} width={680} padding={40}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
                  <span style={{ fontFamily: F.mono, fontSize: 44, color: C.neon, textShadow: textGlow(C.neon, 0.5) }}>{t.name}</span>
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{t.model}</span>
                </div>
                {t.lines.map((l) => (
                  <div key={l} style={{ fontFamily: F.regular, fontSize: 28, color: C.white, marginTop: 16 }}>
                    {l}
                  </div>
                ))}
              </Panel>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
            <div
              style={{
                padding: "12px 28px",
                border: `3px solid ${C.qwen}`,
                borderRadius: 8,
                fontFamily: F.bold,
                fontSize: 32,
                color: C.qwen,
                letterSpacing: 2,
                textTransform: "uppercase",
                rotate: "-3deg",
                opacity: stamp,
              }}
            >
              not production-ready
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: ramp(frame, at(463.4), 12) }}>
              <Icon name="server" size={40} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>already inside</span>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.neon }}>Hugging Face Grout · mistral.rs</span>
            </div>
          </div>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * NVIDIA's pitch in three beats: threads racing on one buffer (green test runs,
 * red production), the exact compile error CUDA Rust gives for passing the
 * output in as an input, and that error landing back on the laptop from the
 * opening — at your desk.
 */
export const RaceBug: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const runs = ["test", "test", "test", "test", "prod"];

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(478.4)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Mark name="nvidia" size={64} delay={at(466.9)} />
            <Kicker delay={at(467.2)}>Same idea, down to the hardware</Kicker>
          </div>
          <ThreadRace startAt={at(470.6)} width={1400} height={480} threadsLabel="GPU threads" bufferLabel="shared memory" />
          <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
            {runs.map((r, i) => {
              const e = ramp(frame, at(474.4) + i * 9, 8);
              const bad = r === "prod";
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, opacity: e, marginLeft: bad ? 40 : 0 }}>
                  <Icon name={bad ? "cross" : "check"} size={36} color={bad ? C.danger : C.neon} />
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: bad ? C.danger : C.gray }}>{bad ? "production" : r}</span>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(478.4)} to={at(485.0)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 30 }}>
          <CodeBlock
            title="CUDA Rust"
            delay={at(478.6)}
            markAt={at(480.4)}
            size={28}
            width={1300}
            lines={[
              { text: "let a_dev = DeviceBuffer::from(&a)?;" },
              { text: "let mut c_dev = DeviceBuffer::zeroed(n)?;" },
              { text: "vec_add(&a_dev, &c_dev, &mut c_dev);", mark: "bad", note: "output passed in as an input" },
            ]}
          />
          <div
            style={{
              width: 1300,
              boxSizing: "border-box",
              padding: "20px 28px",
              borderRadius: 12,
              border: `1.5px solid ${C.danger}`,
              background: "rgba(255,107,107,0.08)",
              fontFamily: F.mono,
              fontSize: 26,
              color: C.danger,
              opacity: ramp(frame, at(481.6), 12),
            }}
          >
            error[E0502]: cannot borrow `c_dev` as mutable because it is also borrowed as immutable
          </div>
        </AbsoluteFill>
      </Phase>

      <Phase from={at(485.0)} to={at(488.6)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 30 }}>
          <LaptopFrame width={900} lit={0.7} delay={at(485.1)}>
            <div
              style={{
                width: "100%",
                height: "100%",
                background: "#0E1115",
                padding: "40px 40px",
                fontFamily: F.mono,
                fontSize: 24,
                lineHeight: 1.7,
                boxSizing: "border-box",
              }}
            >
              <div style={{ color: C.white }}>$ cargo build</div>
              <div style={{ color: C.danger, fontWeight: 700 }}>error[E0502]: cannot borrow `c_dev` as mutable</div>
              <div style={{ color: C.neon, marginTop: 10 }}>✕ build failed · nothing shipped</div>
            </div>
          </LaptopFrame>
          <Tag delay={at(485.6)} color={C.neon} size={30}>
            at your desk · not at 3 AM
          </Tag>
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The synthesis. Both rewrites collapse from "a team, a year or more" to days
 * and weeks with a token bill beside them; then the scale tips — writing is
 * cheap, reading is what costs.
 */
export const StepBack: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={at(495.9)} fade={10}>
        <AbsoluteFill style={{ ...center, gap: 60 }}>
          <Kicker delay={at(488.2)}>The real reason</Kicker>
          <SpeedupBars
            width={1560}
            beforeName="by hand"
            afterName="with agents"
            beforeColor={C.gray}
            afterColor={C.neon}
            delay={at(490.0)}
            rows={[
              {
                label: "Copilot runtime",
                sub: "~$120K in tokens",
                before: 548,
                after: 101,
                beforeLabel: "a team · 1–2 years",
                afterLabel: "14.5 weeks",
                at: at(490.2),
                collapseAt: at(493.6),
              },
              {
                label: "Bun",
                sub: "~$165K in tokens",
                before: 365,
                after: 11,
                beforeLabel: "3 engineers · ~1 year",
                afterLabel: "11 days",
                at: at(490.8),
                collapseAt: at(494.0),
                focus: true,
              },
            ]}
          />
        </AbsoluteFill>
      </Phase>

      <Phase from={at(495.9)} to={at(504.9)} fade={10}>
        <AbsoluteFill style={center}>
          <BalanceScale
            left={{ label: "writing", sub: "cheap now", icon: "sparkle", accent: C.neon, weights: ["agents"], at: at(496.6) }}
            right={{ label: "reading", sub: "the expensive part", icon: "eye", accent: C.qwen, weights: ["review", "review", "review"], at: at(497.6) }}
            from={at(496.1)}
            tilt={0.8}
            tiltAt={at(498.6)}
            weightEvery={8}
            verdict="reject mistakes before anyone reads"
            verdictAt={at(500.6)}
            width={1300}
            height={640}
          />
        </AbsoluteFill>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The closing picture: agent output walking through two gates in a row — the
 * compiler, then a test suite the agent can't edit — each with the right to
 * say no, and what is left after both is what ships.
 */
export const TwoGates: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const W = 1500;
  const seg = W / 3;

  return (
    <AbsoluteFill style={{ ...center, paddingTop: 40 }}>
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", left: 0, top: -70, display: "flex", alignItems: "center", gap: 12, opacity: ramp(frame, at(504.5), 12) }}>
          <Icon name="sparkle" size={36} color={C.neon} />
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray }}>agent output</span>
        </div>
        <GateSequence
          gates={[
            { label: "compiler", sub: "strict types · borrow check", icon: "shield", pass: 0.7, at: at(504.6) },
            { label: "test suite", sub: "agent can't edit it", icon: "lock", pass: 0.75, at: at(505.4) },
          ]}
          crowd={54}
          flowAt={at(505.2)}
          every={5}
          travel={34}
          width={W}
          height={480}
          accent={C.neon}
          delay={at(504.4)}
        />
        {[0, 1].map((g) => {
          const e = ramp(frame, at(512.9) + g * 14, 8);
          return (
            <div
              key={g}
              style={{
                position: "absolute",
                left: seg * (g + 1),
                top: 500,
                translate: "-50% 0px",
                display: "flex",
                alignItems: "center",
                gap: 14,
                opacity: e,
              }}
            >
              {g === 0 ? <Mark name="rust" size={52} delay={at(512.9)} /> : <Icon name="lock" size={44} color={C.neon} />}
              <span
                style={{
                  fontFamily: F.display,
                  fontSize: 64,
                  color: C.danger,
                  textShadow: textGlow(C.danger, 0.8),
                }}
              >
                NO
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
