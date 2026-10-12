import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ControlLoop } from "../../shared/ControlLoop";
import { Icon, type IconName } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { LimitCurve } from "../../shared/LimitCurve";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { StepLadder } from "../../shared/StepLadder";
import { Terminal } from "../../shared/Terminal";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ScenarioTracker } from "../components/ScenarioTracker";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Half: React.FC<{
  word: string;
  icon: IconName;
  accent: string;
  delay: number;
  children?: React.ReactNode;
}> = ({ word, icon, accent, delay, children }) => (
  <Reveal delay={delay} y={40} duration={16}>
    <div
      style={{
        width: 760,
        height: 640,
        borderRadius: 28,
        position: "relative",
        overflow: "hidden",
        background: `linear-gradient(170deg, ${C.panel}cc, ${C.bg}ee)`,
        border: `1.5px solid ${accent}77`,
        boxShadow: glow(accent, 0.4),
        padding: 50,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Icon name={icon} size={64} color={accent} />
        <span
          style={{
            fontFamily: F.display,
            fontSize: 96,
            color: C.white,
            letterSpacing: 4,
            textShadow: textGlow(accent, 0.5),
          }}
        >
          {word}
        </span>
      </div>
      {children}
    </div>
  </Reveal>
);

/**
 * The problem has two halves, so the screen does: the price already covered,
 * and the pace — releases arriving faster than the viewer can read them.
 */
export const OtherHalf: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const releases = 9;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 60 }}>
        <Half word="PRICE" icon="dollar" accent={C.qwen} delay={at(115.7)}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 150,
              color: C.qwen,
              textShadow: textGlow(C.qwen, 0.8),
            }}
          >
            $7,000
          </div>
        </Half>
        <Half word="PACE" icon="bolt" accent={C.neon} delay={at(119.6)}>
          <div style={{ display: "flex", flexDirection: "column-reverse", gap: 10 }}>
            {Array.from({ length: releases }).map((_, i) => {
              const t = at(120.2) + i * 9;
              const on = interpolate(frame, [t, t + 6], [0, 1], clamp);
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    opacity: on * (0.35 + 0.65 * (i / (releases - 1))),
                    translate: `0px ${(1 - on) * 14}px`,
                  }}
                >
                  <Icon name="sparkle" size={22} color={C.neon} />
                  <div
                    style={{
                      height: 14,
                      width: 160 + ((i * 97) % 5) * 70,
                      borderRadius: 7,
                      background: `${C.neon}${i === releases - 1 ? "cc" : "44"}`,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </Half>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Your card's compute is a wall drawn the day you buy it. Open models get
 * better by fitting under it; frontier models simply go through it.
 */
export const LockedInStone: SceneComponent = ({ start }) => {
  const at = rel(start);
  const d = at(124.9);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={d}>Fixed the day you buy it</Kicker>
      <div style={{ height: 40 }} />
      <LimitCurve
        width={1500}
        height={640}
        delay={d}
        drawDuration={90}
        ceiling={0.5}
        ceilingLabel="Your card's compute"
        ceilingColor={C.qwen}
        xLabel="time"
        yLabel="capability"
        paths={[
          { label: "Open models, optimized", color: C.neon, capped: true, delay: at(129.4) - d },
          { label: "Frontier models", color: C.white, delay: at(136.3) - d },
        ]}
        gapLabel="the goalpost moves"
        gapAt={at(139.4)}
      />
    </AbsoluteFill>
  );
};

/**
 * Release cadence as a staircase that keeps going, with the model you spent
 * weeks setting up left on the floor beside it.
 */
export const EveryFewMonths: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const stale = interpolate(frame, [at(149.0), at(150.0)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 40 }}>
        <Reveal delay={at(141.7)} y={30}>
          <div
            style={{
              width: 380,
              padding: "34px 34px",
              borderRadius: 22,
              background: `${C.panel}cc`,
              border: `1.5px solid ${stale > 0.5 ? `${C.danger}88` : `${C.neon}88`}`,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              opacity: 1 - stale * 0.35,
            }}
          >
            <Icon name="cpu" size={56} color={stale > 0.5 ? C.gray : C.neon} />
            <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, lineHeight: 1.1 }}>
              Your local model
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>weeks of setup</div>
            <div
              style={{
                alignSelf: "flex-start",
                marginTop: 8,
                padding: "8px 18px",
                borderRadius: 8,
                border: `2px solid ${C.danger}`,
                color: C.danger,
                fontFamily: F.display,
                fontSize: 34,
                letterSpacing: 3,
                opacity: stale,
                rotate: `${-4 * stale}deg`,
              }}
            >
              OBSOLETE
            </div>
          </div>
        </Reveal>
        <StepLadder
          width={1180}
          height={600}
          openTop
          delays={[at(142.6), at(144.3), at(145.6), at(147.4)]}
          accent={C.white}
          steps={[
            { label: "Reasoning", sub: "+ a few months" },
            { label: "Longer context", sub: "+ a few months" },
            { label: "Fewer hallucinations", sub: "+ a few months" },
            { label: "Next release", sub: "already training", accent: C.neon },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The maintenance loop, drawn as a loop because it never terminates — and the
 * job title it quietly gives you. The two counters at the end are the
 * treadmill's odometer: hours and dollars, both only going up.
 */
export const Treadmill: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const role = interpolate(frame, [at(165.8), at(166.6)], [0, 1], { ...clamp, easing: EASE });
  const hours = interpolate(frame, [at(172.2), at(177.1)], [0, 140], clamp);
  const dollars = interpolate(frame, [at(172.2), at(177.1)], [0, 3400], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(154.1)}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "22px 44px",
            borderRadius: 999,
            background: `${C.panel}cc`,
            border: `1.5px solid ${role > 0.5 ? C.qwen : C.neon}88`,
          }}
        >
          <Icon name="user" size={46} color={role > 0.5 ? C.qwen : C.neon} />
          <div style={{ position: "relative", width: 640, height: 56 }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                fontFamily: F.bold,
                fontSize: 46,
                color: C.white,
                opacity: 1 - role,
                translate: `0px ${-role * 20}px`,
              }}
            >
              AI power user
            </div>
            <div
              style={{
                position: "absolute",
                inset: 0,
                fontFamily: F.bold,
                fontSize: 46,
                color: C.qwen,
                opacity: role,
                translate: `0px ${(1 - role) * 20}px`,
              }}
            >
              Part-time server admin
            </div>
          </div>
        </div>
      </Reveal>

      <div style={{ height: 70 }} />

      <ControlLoop
        width={1640}
        height={300}
        delay={at(160.0)}
        stagger={22}
        rateLabel="every new release"
        returnAt={at(163.4)}
        runAt={at(164.0)}
        runEvery={54}
        stages={[
          { label: "Tweak configs", sub: "software" },
          { label: "Update drivers", sub: "CUDA, runtimes" },
          { label: "Fix what broke", sub: "dependencies" },
          { label: "Buy more", sub: "hardware", accent: C.qwen },
        ]}
      />

      <div style={{ height: 70 }} />

      <div style={{ display: "flex", gap: 120, opacity: interpolate(frame, [at(172.1), at(172.6)], [0, 1], clamp) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Icon name="clock" size={58} color={C.white} />
          <span style={{ fontFamily: F.display, fontSize: 72, color: C.white, fontVariantNumeric: "tabular-nums" }}>
            {Math.round(hours)} h
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Icon name="dollar" size={58} color={C.qwen} />
          <span
            style={{
              fontFamily: F.display,
              fontSize: 72,
              color: C.qwen,
              fontVariantNumeric: "tabular-nums",
              textShadow: textGlow(C.qwen, 0.5),
            }}
          >
            ${Math.round(dollars).toLocaleString("en-US")}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * A weekend lost to the stack, in the errors people actually see — and that
 * weekend priced, because "your time is valuable" only lands as a number.
 */
export const BrokenDependency: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 70, alignItems: "center" }}>
        <Terminal
          title="home-lab — bash"
          width={1080}
          fontSize={25}
          delay={at(177.2)}
          typeAt={at(177.6)}
          cps={48}
          accent={C.danger}
          lines={[
            "$ python serve.py --model local-70b",
            "ImportError: libcudart.so.12: cannot open shared object file",
            "$ pip install --upgrade torch",
            "ERROR: flash-attn requires a different torch version",
            "$ nvidia-smi",
            "Failed to initialize NVML: Driver/library version mismatch",
          ]}
        />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, width: 420 }}>
          <Reveal delay={at(177.8)}>
            <Icon name="clock" size={110} color={C.white} />
          </Reveal>
          <Reveal delay={at(177.8)}>
            <div style={{ fontFamily: F.display, fontSize: 120, color: C.white, fontVariantNumeric: "tabular-nums" }}>
              <CountUp to={4.5} decimals={1} suffix=" h" delay={at(178)} duration={at(184) - at(178)} />
            </div>
          </Reveal>
          <Reveal delay={at(184.3)}>
            <div style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>× $50 / hour</div>
          </Reveal>
          <Reveal delay={at(185.2)}>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 110,
                color: C.qwen,
                textShadow: textGlow(C.qwen, 0.8),
              }}
            >
              = $225
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The bargain, then what it buys you — only the top of the stack stays lit
 * as yours, everything under it dims out of your hands — then the turn: the
 * three sealed cards come back.
 */
export const Bargain: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(195.1)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <Reveal delay={at(189.4)} y={30}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
              <div style={{ fontFamily: F.display, fontSize: 170, color: C.qwen, textShadow: textGlow(C.qwen, 0.7) }}>
                $225
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>one lost weekend</div>
            </div>
          </Reveal>
          <Reveal delay={at(190.4)}>
            <div style={{ fontFamily: F.display, fontSize: 120, color: C.gray }}>vs</div>
          </Reveal>
          <Reveal delay={at(190.9)} y={30}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
              <div style={{ fontFamily: F.display, fontSize: 170, color: C.white, textShadow: textGlow(C.white, 0.4) }}>
                $20
              </div>
              <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>a month, all of it handled</div>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(195.1)} to={at(199.4)}>
        <LayerStack
          width={1300}
          height={520}
          delay={at(195.2)}
          stagger={5}
          highlight={[0]}
          highlightAt={at(195.6)}
          note="your part"
          noteAt={at(196.6)}
          layers={[
            { label: "Your results", sub: "what you came for", accent: C.neon, thickness: 1.4 },
            { label: "Models", sub: "updates, versions" },
            { label: "Drivers · runtimes", sub: "CUDA, dependencies" },
            { label: "Hardware", sub: "power, cooling, upgrades", hatched: true },
          ]}
        />
      </Phase>

      <Phase from={at(199.4)} to={at(204.91) + 20}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <Kicker delay={at(199.6)}>Unless</Kicker>
          <ScenarioTracker delay={at(199.8)} stagger={8} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
