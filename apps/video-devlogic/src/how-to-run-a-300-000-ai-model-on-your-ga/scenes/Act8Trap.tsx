import { AbsoluteFill } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { ClaimCard } from "../../shared/ClaimCard";
import { BarCompare } from "../../shared/BarCompare";
import { DeskRig } from "../../shared/DeskRig";
import { Ledger } from "../../shared/Ledger";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { Beat, Phase } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Terminal } from "../../shared/Terminal";
import { VramFormula } from "../../shared/VramFormula";
import { Kicker, Sub } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The claim the viewer has already read somewhere, with the stamp arriving on
 * the sentence that takes it apart. */
export const Headline: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimCard
        delay={t(569.3)}
        width={1320}
        size={62}
        source="the headline"
        headline="Run a frontier model on an ordinary 8 GB card"
        lines={["753B parameters", "no rack, no cluster", "one consumer GPU"]}
        status="debunked"
        statusLabel="misleading"
        statusAt={t(575.7)}
      />
    </AbsoluteFill>
  );
};

/** Why it is misleading: the ceiling from act 2, lowered to 8 GB, and then the
 * parameters themselves — all of them, still there. */
export const NoCompression: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(578.6)} to={t(586)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Reveal delay={t(578.8)}>
            <Kicker delay={0} accent={C.gray}>
              nothing was compressed
            </Kicker>
          </Reveal>

          <div style={{ height: 44 }} />

          <MemoryStack
            delay={t(579.4)}
            width={1420}
            height={230}
            capacity={8}
            capacityLabel="8 GB card"
            scaleMax={150}
            segments={[
              { label: "weights at 4-bit", gb: 140, display: "140 GB", accent: C.qwen },
            ]}
          />

          <div style={{ height: 40 }} />

          <Reveal delay={t(582.8)} y={16}>
            <Sub delay={0} size={34} color={C.gray}>
              the laws of the machine did not move
            </Sub>
          </Reveal>
        </div>
      </Phase>

      <Phase from={t(586.2)} to={t(590.9)}>
        <VramFormula
          delay={t(586.4)}
          bytesAt={t(587.4)}
          resultAt={t(588.6)}
          noteAt={t(589.6)}
          accent={C.qwen}
          params="284B parameters"
          bytes="0.5 bytes each"
          result="≈ 140 GB"
          caption="4-bit — the smallest they get"
          note="no scheduler makes those bytes disappear"
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** Where the burden went instead, and the bill it hands to the memory slots. */
export const IntoRam: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(591.1)} to={t(595.2)}>
        <DeskRig
          delay={t(591.3)}
          stagger={5}
          width={1300}
          height={340}
          parts={[
            { kind: "gpu", label: "GPU", sub: "8 GB VRAM", dim: true },
            { kind: "cpu", label: "CPU", sub: "8 cores", dim: true },
            {
              kind: "ram",
              label: "system memory",
              sub: "every weight lives here",
              accent: C.qwen,
              fill: 1,
              at: t(592.5),
            },
          ]}
          link={{ label: "PCIe", weight: 0.5 }}
          note="the burden moved — it did not shrink"
          noteAt={t(593.6)}
        />
      </Phase>

      <Phase from={t(595.3)} to={t(607.3)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Reveal delay={t(595.4)}>
            <Kicker delay={0} accent={C.gray}>
              system memory required — not VRAM
            </Kicker>
          </Reveal>

          <div style={{ height: 58 }} />

          <BarCompare
            width={1180}
            barHeight={72}
            max={192}
            delays={[t(595.9), t(601.2)]}
            items={[
              { label: "35B model", value: 32, display: "32 GB", accent: C.neon },
              {
                label: "DeepSeek V4 Flash · 284B",
                value: 192,
                display: "192 GB DDR5",
                accent: C.qwen,
              },
            ]}
          />

          <div style={{ height: 44 }} />

          <Reveal delay={t(604.4)} y={16}>
            <Sub delay={0} size={32} color={C.gray}>
              a gaming desktop, filled to the last slot
            </Sub>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The biggest model in the film, and the machine it actually asks for. */
export const FiveTwelve: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(607.6)} to={t(615.1)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Reveal delay={t(607.8)}>
            <Kicker delay={0} accent={C.gray}>
              GLM 5.2 · 753B parameters
            </Kicker>
          </Reveal>

          <div style={{ height: 48 }} />

          <StatCard
            delay={t(609.8)}
            size={168}
            align="center"
            accent={C.danger}
            value={<CountUp to={512} suffix=" GB" delay={t(610.2)} duration={62} />}
            label="of system memory, just to hold it"
          />
        </div>
      </Phase>

      <Phase from={t(615.3)} to={t(618.8)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <MemoryStack
            delay={t(615.5)}
            width={1420}
            height={230}
            capacity={192}
            capacityLabel="gaming desktop · 192 GB"
            scaleMax={560}
            segments={[
              { label: "GLM 5.2 at 4-bit", gb: 512, display: "512 GB", accent: C.qwen },
            ]}
          />

          <div style={{ height: 44 }} />

          <Reveal delay={t(616.9)} y={16}>
            <Sub delay={0} size={34} color={C.danger}>
              an expensive workstation, not a home computer
            </Sub>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The support matrix, written as a list where the absent rows keep their
 * slot — the machines this does not run on are the point. */
export const PlatformLock: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(619)}>
        <Kicker delay={0} accent={C.gray}>
          what it runs on today
        </Kicker>
      </Reveal>

      <div style={{ height: 50 }} />

      <Ledger
        width={1280}
        size={34}
        numbered={false}
        gate="Linux and an NVIDIA card, or it does not start"
        gateAt={t(639.2)}
        items={[
          { label: "Linux", sub: "the only supported OS", state: "have", at: t(619.4) },
          {
            label: "NVIDIA, CUDA 13",
            sub: "nothing older on the list",
            state: "have",
            at: t(622.4),
          },
          {
            label: "Apple Silicon",
            sub: "unified memory, and still unsupported",
            state: "missing",
            at: t(624.6),
            missAt: t(626.7),
          },
          {
            label: "AMD cards",
            sub: "allocation errors past a 15-token prompt",
            state: "missing",
            at: t(629.6),
            missAt: t(632.4),
          },
          {
            label: "vision models",
            sub: "errors, or images dropped in silence",
            state: "missing",
            at: t(635.6),
            missAt: t(637.8),
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The version number that explains every row above it, and the handover to
 * the last chapter. */
export const EarlyDays: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(640.6)} to={t(646)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Reveal delay={t(640.7)}>
            <Kicker delay={0} accent={C.gray}>
              what you are actually installing
            </Kicker>
          </Reveal>

          <div style={{ height: 46 }} />

          <Terminal
            delay={t(641)}
            typeAt={t(641.4)}
            cps={24}
            width={900}
            fontSize={30}
            title="freetoken"
            lines={[
              "freetoken --version",
              "0.1.2",
              "# early development, bugs in the open",
            ]}
          />
        </div>
      </Phase>

      <Beat from={t(646.3)} duration={t(652.67) - t(646.3)}>
        <ChapterCard
          index="05"
          kicker="Chapter"
          title="The rival"
          subtitle="for the machines that do not have the memory either"
        />
      </Beat>
    </AbsoluteFill>
  );
};
