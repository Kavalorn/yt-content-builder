import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { MemoryWall } from "../../shared/MemoryWall";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { Terminal } from "../../shared/Terminal";
import { TokenStream } from "../../shared/TokenStream";
import { Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CostTile } from "../components/CostCurve";
import { MacArray } from "../components/MacArray";
import { rel, type SceneComponent } from "../timeline";

const stack: React.CSSProperties = {
  flexDirection: "column",
  justifyContent: "center",
};

/** The unit the last decade of silicon was designed around. */
export const MacBlocks: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 90 }}>
      <Kicker delay={at(513.0)}>where this actually lands</Kicker>
      <div style={{ height: 30 }} />
      <Title delay={at(513.5)} size={56}>
        A decade of silicon, designed around one operation
      </Title>
      <div style={{ height: 46 }} />
      <MacArray
        cols={12}
        rows={5}
        glyph="×+"
        dieLabel="GPU · TPU"
        accent={C.qwen}
        cell={68}
        delay={at(522.8)}
        darkAt={at(531.9)}
        note="the multiplier has nothing left to do"
        noteAt={at(533.4)}
      />
    </AbsoluteFill>
  );
};

const RUN_TOKENS = [
  "A",
  " ternary",
  " model",
  " needs",
  " no",
  " multiplier",
  ",",
  " so",
  " the",
  " same",
  " weights",
  " run",
  " on",
  " the",
  " processor",
  " that",
  " is",
  " already",
  " in",
  " the",
  " machine",
  " —",
  " no",
  " accelerator",
  ",",
  " no",
  " cloud",
  " round",
  "-trip",
  ",",
  " no",
  " queue",
  ".",
];

/** What the processor already in the machine turns out to be enough for. */
export const CpuRebirth: SceneComponent = ({ start }) => {
  const at = rel(start);
  const ct = rel(543.8);
  const dt = rel(557.34);

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(543.8)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 44 }}>
          <Kicker delay={at(535.9)}>what a ternary model actually asks for</Kicker>
          <Icon name="cpu" size={168} color={C.neon} />
          <ChipRow
            items={["add", "subtract", "skip"]}
            delay={at(537.4)}
            stagger={30}
            size={30}
          />
        </div>
      </Beat>

      <Beat from={at(543.8)} duration={at(557.34) - at(543.8)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 40 }}>
          <Terminal
            title="bitnet.cpp"
            lines={[
              "git clone https://github.com/microsoft/BitNet",
              "python setup_env.py -md models/BitNet-b1.58-2B-4T",
              'python run_inference.py -p "Explain 1.58-bit inference"',
            ]}
            delay={ct(544.4)}
            typeAt={ct(545.4)}
            cps={24}
            width={1280}
            fontSize={27}
          />
          <ChipRow
            items={["x86 · AVX2", "ARM · NEON"]}
            delay={ct(552.6)}
            stagger={30}
            size={27}
            accent={C.teal}
          />
        </div>
      </Beat>

      <Beat from={at(557.34)} duration={at(566.4) - at(557.34)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 48 }}>
          <StatCard
            value="29 ms"
            label="per token · 2B parameters · CPU"
            delay={dt(557.9)}
            size={150}
          />
          <TokenStream
            tokens={RUN_TOKENS}
            emitAt={dt(559.4)}
            emitEvery={1}
            cached
            label="≈ 34 tokens / second"
            size={28}
            width={1400}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

const Phone: React.FC<{ color: string }> = ({ color }) => (
  <svg width={92} height={92} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.5}>
    <rect x="7" y="2" width="10" height="20" rx="2.4" />
    <path d="M10.6 4.6h2.8" strokeLinecap="round" />
    <path d="M10.4 19.2h3.2" strokeLinecap="round" />
  </svg>
);

const Sensor: React.FC<{ color: string }> = ({ color }) => (
  <svg width={92} height={92} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.5}>
    <rect x="7" y="10" width="10" height="10" rx="1.6" />
    <path d="M9.5 10V7.5M14.5 10V7.5" strokeLinecap="round" />
    <path d="M8.6 6.2a5 5 0 0 1 6.8 0" strokeLinecap="round" />
    <path d="M6.6 4a8 8 0 0 1 10.8 0" strokeLinecap="round" />
  </svg>
);

const Car: React.FC<{ color: string }> = ({ color }) => (
  <svg width={92} height={92} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.5}>
    <path
      d="M3 15.5v-2l1.8-4a2 2 0 0 1 1.9-1.3h8.6a2 2 0 0 1 1.7 1l2 3.3 1.9.9v2.1H3Z"
      strokeLinejoin="round"
    />
    <circle cx="7.5" cy="16.8" r="1.7" />
    <circle cx="16.5" cy="16.8" r="1.7" />
  </svg>
);

/** Where a model that fits in a phone's memory is allowed to run. */
export const EdgeAi: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  const cut = interpolate(frame, [at(573.0), at(573.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <div style={{ display: "flex", gap: 44 }}>
        {[
          { glyph: <Phone color={C.neon} />, label: "smartphones", at: 567.4 },
          { glyph: <Sensor color={C.neon} />, label: "IoT systems", at: 568.8 },
          { glyph: <Car color={C.neon} />, label: "automotive modules", at: 570.2 },
        ].map((d) => (
          <Reveal key={d.label} delay={at(d.at)} y={20}>
            <div
              style={{
                width: 380,
                height: 260,
                borderRadius: 22,
                border: `1px solid ${C.neon}55`,
                background: `${C.neon}0A`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 20,
              }}
            >
              {d.glyph}
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
                {d.label}
              </span>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 54 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Reveal delay={at(572.2)} y={14}>
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <Icon name="server" size={44} color={C.gray} />
            <span style={{ fontFamily: F.regular, fontSize: 34, color: C.gray }}>
              cloud round-trip
            </span>
            <div
              style={{
                position: "absolute",
                left: -10,
                right: -10,
                top: "52%",
                height: 4,
                borderRadius: 2,
                background: C.danger,
                boxShadow: glow(C.danger, 0.8),
                transformOrigin: "left center",
                scale: `${cut} 1`,
              }}
            />
          </div>
        </Reveal>

        <Badge icon="clock" text="instant response" delay={at(574.8)} />
        <Badge icon="lock" text="data never leaves the device" delay={at(576.0)} />
      </div>
    </AbsoluteFill>
  );
};

const Badge: React.FC<{
  icon: "clock" | "lock";
  text: string;
  delay: number;
}> = ({ icon, text, delay }) => (
  <Reveal delay={delay} y={14}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "16px 28px",
        borderRadius: 999,
        border: `1px solid ${C.neon}55`,
        background: `${C.neon}12`,
      }}
    >
      <Icon name={icon} size={32} color={C.neon} />
      <span style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>
        {text}
      </span>
    </div>
  </Reveal>
);

/** The same die, and then the same bus diagram with the bus taken out. */
export const AsicPim: SceneComponent = ({ start }) => {
  const at = rel(start);
  const bt = rel(588.26);

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(588.26)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 34 }}>
          <Kicker delay={at(579.5)}>silicon that only knows three values</Kicker>
          <MacArray
            cols={12}
            rows={5}
            glyph="±"
            dieLabel="ternary ASIC"
            accent={C.neon}
            cell={68}
            delay={at(580.0)}
          />
        </div>
      </Beat>

      <Beat from={at(588.26)} duration={at(606.06) - at(588.26)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 34 }}>
          <Kicker delay={bt(588.6)}>processing-in-memory</Kicker>
          <MemoryWall
            computeLabel="compute"
            memoryLabel="RAM cells"
            memorySub="analog charge"
            payload="1.58-bit weight"
            trafficAt={bt(590.0)}
            travel={40}
            fused
            fusedAt={bt(594.8)}
            fusedNote="the add and the subtract happen where the weight already is"
            delay={bt(588.9)}
            width={1440}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** Act 1's three curves, replayed the other way up. */
export const EnergyCrisis: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ ...stack, alignItems: "center", padding: 110 }}>
      <div style={{ display: "flex", gap: 40 }}>
        <CostTile
          title="compute"
          unit="FLOPs per token"
          direction="down"
          color={C.neon}
          icon={<Icon name="cpu" size={34} color={C.neon} />}
          delay={at(606.5)}
        />
        <CostTile
          title="bandwidth"
          unit="bytes moved per token"
          direction="down"
          color={C.neon}
          icon={<Icon name="layers" size={34} color={C.neon} />}
          delay={at(607.3)}
        />
        <CostTile
          title="energy"
          unit="joules per token"
          direction="down"
          color={C.neon}
          icon={<Icon name="bolt" size={34} color={C.neon} />}
          delay={at(608.1)}
        />
      </div>
      <div style={{ height: 46 }} />
      <ChipRow
        items={["sustainable", "globally accessible"]}
        delay={at(610.4)}
        stagger={30}
        size={30}
      />
    </AbsoluteFill>
  );
};

/** Thanks, the ask, and a question the viewer answers instead of the film. */
export const Close: SceneComponent = ({ start }) => {
  const at = rel(start);
  const bt = rel(621.24);
  const ct = rel(629.38);
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 60, [0, 30, 60], [0.5, 1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <Beat from={0} duration={at(621.24)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 34 }}>
          <Reveal delay={at(613.6)} y={20}>
            <Img
              src={staticFile("brand/ChannelLogo.png")}
              style={{
                width: 132,
                height: 132,
                objectFit: "contain",
                filter: `drop-shadow(0 0 30px ${C.neon}66)`,
              }}
            />
          </Reveal>
          <Reveal delay={at(614.2)} y={16}>
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 76,
                color: C.white,
                textShadow: textGlow(C.neon, 0.9),
                letterSpacing: 2,
              }}
            >
              DevLogic
            </span>
          </Reveal>
          <Reveal delay={at(615.6)} y={16}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "22px 46px",
                borderRadius: 999,
                background: `${C.neon}18`,
                border: `1px solid ${C.neon}88`,
                boxShadow: glow(C.neon, 0.3 + pulse * 0.7),
              }}
            >
              <Icon name="check" size={36} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>
                Subscribe
              </span>
            </div>
          </Reveal>
        </div>
      </Beat>

      <Beat from={at(621.24)} duration={at(629.38) - at(621.24)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 40 }}>
          <Kicker delay={bt(621.6)}>on this channel</Kicker>
          <ChipRow
            items={[
              "artificial intelligence",
              "software development",
              "the technology underneath both",
            ]}
            delay={bt(622.2)}
            stagger={40}
            size={30}
          />
        </div>
      </Beat>

      <Beat from={at(629.38)} duration={at(636.5) - at(629.38)}>
        <div style={{ display: "flex", ...stack, alignItems: "center", gap: 30 }}>
          <BranchFork
            trunk={{ label: "traditional GPUs", sub: "the matrix-multiply era" }}
            branches={[
              { label: "still the platform", accent: C.qwen },
              { label: "the beginning of the end", accent: C.neon },
            ]}
            active={null}
            delay={ct(629.8)}
            width={1400}
            height={400}
          />
          <Reveal delay={ct(634.4)} y={16}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Bubble />
              <span style={{ fontFamily: F.regular, fontSize: 34, color: C.gray }}>
                comments
              </span>
            </div>
          </Reveal>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

const Bubble: React.FC = () => (
  <svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke={C.neon} strokeWidth={1.6}>
    <path
      d="M4 5.5h16v11H12l-4.5 3.5v-3.5H4Z"
      strokeLinejoin="round"
    />
  </svg>
);
