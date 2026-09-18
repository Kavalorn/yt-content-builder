import { AbsoluteFill } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { BarCompare } from "../../shared/BarCompare";
import { BranchFork } from "../../shared/BranchFork";
import { BulletList } from "../../shared/BulletList";
import { ChapterCard } from "../../shared/ChapterCard";
import { Ledger } from "../../shared/Ledger";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { ServerRack } from "../../shared/ServerRack";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Act plate. */
export const PullTheTrigger: SceneComponent = () => (
  <ChapterCard
    index="02"
    kicker="part two"
    title="Why AMD paid for it"
    subtitle="the move that is not a better GPU"
    accent={C.qwen}
  />
);

/** The stated reason, on the surface it was actually stated on. */
export const PressRelease: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110 }}
    >
      <AppWindow
        url="amd.com / newsroom"
        title="Press release"
        accent={C.qwen}
        width={1380}
        delay={off(0.4)}
      >
        <div style={{ padding: "18px 8px 8px" }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              lineHeight: 1.15,
              color: C.white,
            }}
          >
            AMD to acquire Taalas
          </div>
          <div style={{ height: 40 }} />
          <BulletList
            items={[
              "hardwired AI inference silicon",
              "folded into AMD's scalable server line",
            ]}
            delays={[off(2.6), off(4.8)]}
            accent={C.qwen}
            size={36}
          />
        </div>
      </AppWindow>
    </AbsoluteFill>
  );
};

/** You cannot win a race by being 5% better at it. So change races. */
export const Asymmetry: SceneComponent = () => {
  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(4.6)} style={{ padding: 130 }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Kicker delay={off(0.2)} accent={C.qwen}>
            competing on the same axis
          </Kicker>
          <div style={{ height: 60 }} />
          <BarCompare
            items={[
              { label: "Nvidia GPU", value: 100, display: "100", accent: C.qwen },
              {
                label: "a slightly better GPU",
                value: 108,
                display: "108",
                accent: C.qwen,
              },
            ]}
            max={120}
            delays={[off(0.8), off(2.0)]}
            width={1300}
            barHeight={70}
          />
        </div>
      </Phase>

      <Phase from={off(4.5)} to={off(8.0)} style={{ padding: 110 }}>
        <BranchFork
          trunk={{ label: "AMD", sub: "the actual choice", accent: C.qwen }}
          branches={[
            { label: "a slightly better GPU", sub: "same race", accent: C.qwen },
            {
              label: "a different kind of chip",
              sub: "a race Nvidia is not in",
              accent: C.neon,
            },
          ]}
          active={1}
          activeAt={off(5.6)}
          width={1500}
          height={400}
          nodeWidth={400}
          delay={off(4.7)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The chassis is the argument: the new silicon ships inside the old product. */
export const HeliosRack: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 100 }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 130 }}>
        <ServerRack
          title="Helios rack"
          units={[
            { label: "Taalas ASIC", sub: "hardwired inference", u: 2, accent: C.neon },
            {
              label: "Instinct accelerators",
              sub: "training",
              u: 2,
              accent: C.qwen,
            },
            { label: "EPYC processors", sub: "host CPUs", u: 2, accent: C.qwen },
            { label: "fabric + power", u: 1, accent: C.teal },
          ]}
          delays={[off(0.9), off(5.9), off(7.0), off(7.8)]}
          width={470}
          height={520}
          accent={C.neon}
          delay={off(0.4)}
        />

        <div style={{ width: 640 }}>
          <Reveal delay={off(8.6)} y={22}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 54,
                lineHeight: 1.2,
                color: C.white,
                textShadow: textGlow(C.neon, 0.8),
              }}
            >
              One chassis.
              <br />
              Three kinds of silicon.
            </div>
            <div
              style={{
                marginTop: 26,
                fontFamily: F.regular,
                fontSize: 30,
                color: C.gray,
                lineHeight: 1.45,
              }}
            >
              Nothing about the rack has to change for the new part to sell.
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Where the work actually goes, drawn as lane thickness rather than as a list. */
export const TrainThenServe: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 100 }}
    >
      <Kicker delay={off(0.3)}>the strategy</Kicker>
      <div style={{ height: 56 }} />
      <RouteSplit
        source={{ label: "a model's lifetime", sub: "compute, end to end" }}
        branches={[
          {
            label: "Instinct GPUs",
            sub: "training new models",
            items: ["experiments", "architecture changes"],
            accent: C.qwen,
            share: 0.16,
            shareLabel: "the rare part",
          },
          {
            label: "Taalas ASICs",
            sub: "mass-scale inference",
            items: ["every user request, forever"],
            accent: C.neon,
            share: 0.84,
            shareLabel: "the constant part",
          },
        ]}
        width={1500}
        height={440}
        nodeWidth={400}
        delay={off(0.9)}
      />
      <div style={{ height: 40 }} />
      <Reveal delay={off(8.4)} y={18}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 40,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.9),
          }}
        >
          train once · serve forever
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** When the three conditions hold, the cost stops being a rent. */
export const FortyThousand: SceneComponent = () => {
  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(6.1)} style={{ padding: 120 }}>
        <Ledger
          items={[
            { label: "millions of users a day", at: off(0.6) },
            { label: "one model, frozen", at: off(2.2) },
            { label: "the same weights on every request", at: off(3.4) },
          ]}
          numbered
          size={44}
          width={1120}
          accent={C.neon}
          gate="all three, or none of this applies"
          gateAt={off(4.6)}
        />
      </Phase>

      <Phase from={off(6.0)} to={off(13.5)} style={{ padding: 110 }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <SplitCompare
            delay={off(6.4)}
            gap={90}
            centerGlyph={
              <span style={{ fontFamily: F.bold, fontSize: 46, color: C.gray }}>
                vs
              </span>
            }
            left={
              <div style={{ width: 560, textAlign: "center" }}>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 100,
                    color: C.qwen,
                    textShadow: textGlow(C.qwen, 1.2),
                  }}
                >
                  $40,000
                </div>
                <div
                  style={{
                    marginTop: 16,
                    fontFamily: F.regular,
                    fontSize: 32,
                    color: C.gray,
                    lineHeight: 1.4,
                  }}
                >
                  per accelerator, times the size
                  <br />
                  of the farm — every year
                </div>
              </div>
            }
            right={
              <div style={{ width: 560, textAlign: "center" }}>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 100,
                    color: C.neon,
                    textShadow: textGlow(C.neon, 1.2),
                  }}
                >
                  one mask set
                </div>
                <div
                  style={{
                    marginTop: 16,
                    fontFamily: F.regular,
                    fontSize: 32,
                    color: C.gray,
                    lineHeight: 1.4,
                  }}
                >
                  paid once, then divided by
                  <br />
                  every chip in the run
                </div>
              </div>
            }
          />

          <div style={{ height: 66 }} />
          <Reveal delay={off(11.0)} y={20}>
            <div
              style={{
                padding: "18px 40px",
                borderRadius: 999,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}12`,
                boxShadow: glow(C.neon, 0.4),
                fontFamily: F.bold,
                fontSize: 36,
                color: C.white,
              }}
            >
              the model stops being an operating cost and becomes a manufacturing one
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
