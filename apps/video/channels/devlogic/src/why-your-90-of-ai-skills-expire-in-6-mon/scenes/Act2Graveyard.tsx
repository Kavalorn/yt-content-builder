import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { ChipRow } from "../../shared/Chip";
import { Graveyard as Stones } from "../../shared/Graveyard";
import { Icon, type IconName } from "../../shared/Icons";
import { LoopRing } from "../../shared/LoopRing";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { NodeSpaghetti } from "../components/NodeSpaghetti";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The three skills this act buries, in the order it buries them. Act 7
 * brings the same stones back. */
export const BURIED = [
  { label: "Prompt engineering", sub: "magic phrases" },
  { label: "Node workflows", sub: "manual fixes" },
  { label: "Context compression", sub: "memory savers" },
];

/**
 * The walk begins: three stones rise, and the "future-proof" promise they
 * were sold with is struck out above them.
 */
export const Graveyard: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(72.6), r(73.3)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 40 }}>
      <Reveal delay={r(71.4)} style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <div style={{ position: "relative", fontFamily: F.bold, fontSize: 64, color: C.white }}>
          &quot;Future-proof&quot;
          <div
            style={{
              position: "absolute",
              left: -10,
              right: -10,
              top: "52%",
              height: 7,
              borderRadius: 4,
              background: C.danger,
              boxShadow: glow(C.danger, 0.8),
              scale: `${strike} 1`,
              transformOrigin: "left center",
            }}
          />
        </div>
        <Mono delay={r(73.8)} size={28}>
          sold 12–18 months ago
        </Mono>
      </Reveal>
      <Stones
        delay={r(67.4)}
        width={1640}
        height={600}
        stoneWidth={360}
        stoneHeight={420}
        stones={BURIED.map((b, i) => ({ ...b, at: r(68.4) + i * 22 }))}
      />
    </AbsoluteFill>
  );
};

const PHRASES: { text: string; use: string }[] = [
  { text: "Act as a world-class expert in…", use: "Text" },
  { text: "Take a deep breath and work step by step", use: "Text" },
  { text: "I'll tip you $200 for a perfect answer", use: "Text" },
  { text: "masterpiece, best quality, 8k, ultra-detailed", use: "Image" },
  { text: "trending on artstation, unreal engine", use: "Image" },
  { text: "negative: extra fingers, bad hands", use: "Image" },
  { text: "This is VERY important. Do NOT skip steps.", use: "Text" },
];

/**
 * The spreadsheet of magic phrases, struck out row by row, then the thing
 * that replaced it: half a sentence to a reasoning model, and the template
 * pushed in front of it doing nothing but getting in the way.
 */
export const MagicPhrases: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const typed = "flaky login test — fix";
  const chars = Math.floor(interpolate(frame, [r(88.6), r(89.8)], [0, typed.length], clamp));
  const blocked = interpolate(frame, [r(93.6), r(94.1)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(88.27)} style={{ flexDirection: "column", gap: 30 }}>
        <div style={{ width: 1500, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Kicker delay={r(75.8)}>Prompt engineering</Kicker>
          <Reveal delay={r(79.3)}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 24, color: C.gray, padding: "8px 18px", border: `1px solid ${C.gray}66`, borderRadius: 10 }}>
              <Icon name="dollar" size={26} color={C.gray} /> Prompt course · purchased
            </div>
          </Reveal>
        </div>
        <AppWindow delay={r(80.2)} title="magic_prompts.xlsx" width={1500} height={700}>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: F.mono, fontSize: 28 }}>
            <div style={{ display: "flex", color: C.gray, fontSize: 20, letterSpacing: 2, padding: "10px 20px", borderBottom: `1px solid ${C.panel}` }}>
              <div style={{ width: 70 }}>#</div>
              <div style={{ flex: 1 }}>PHRASE</div>
              <div style={{ width: 140 }}>USE</div>
            </div>
            {PHRASES.map((p, i) => {
              const at = r(80.8) + i * 14;
              const kill = r(86.4) + i * 3;
              const k = interpolate(frame, [kill, kill + 10], [0, 1], { ...clamp, easing: EASE });
              return (
                <Reveal key={i} delay={at} y={10}>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                      padding: "18px 20px",
                      borderBottom: `1px solid ${C.panel}`,
                      color: C.white,
                      opacity: 1 - k * 0.55,
                    }}
                  >
                    <div style={{ width: 70, color: C.gray }}>{i + 1}</div>
                    <div style={{ flex: 1 }}>&quot;{p.text}&quot;</div>
                    <div style={{ width: 140, color: C.teal }}>{p.use}</div>
                    <div
                      style={{
                        position: "absolute",
                        left: 80,
                        right: 160,
                        top: "50%",
                        height: 3,
                        background: C.danger,
                        scale: `${k} 1`,
                        transformOrigin: "left center",
                      }}
                    />
                  </div>
                </Reveal>
              );
            })}
          </div>
        </AppWindow>
      </Phase>

      <Phase from={r(88.27)} to={r(95.63) + 10} style={{ flexDirection: "row", gap: 70 }}>
        <Reveal delay={r(92.1)} x={-40} y={0}>
          <div
            style={{
              width: 560,
              padding: 30,
              borderRadius: 22,
              border: `2px solid ${C.danger}88`,
              background: `${C.danger}0d`,
              fontFamily: F.mono,
              fontSize: 22,
              color: C.gray,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ color: C.danger, letterSpacing: 3, fontSize: 20 }}>OLD TEMPLATE</div>
            {PHRASES.slice(0, 4).map((p) => (
              <div key={p.text} style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {p.text}
              </div>
            ))}
            <div
              style={{
                alignSelf: "flex-start",
                marginTop: 8,
                fontFamily: F.bold,
                fontSize: 30,
                color: C.danger,
                opacity: blocked,
                textShadow: textGlow(C.danger, 0.6),
              }}
            >
              In the way
            </div>
          </div>
        </Reveal>

        <div style={{ opacity: blocked, display: "flex", alignItems: "center" }}>
          <Icon name="cross" size={70} color={C.danger} strokeWidth={2.4} />
        </div>

        <Reveal delay={r(88.4)}>
          <div
            style={{
              width: 760,
              padding: 40,
              borderRadius: 26,
              border: `2px solid ${C.neon}`,
              background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
              boxShadow: glow(C.neon, 0.8),
              display: "flex",
              flexDirection: "column",
              gap: 26,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.bold, fontSize: 34, color: C.white }}>
              <Icon name="sparkle" size={40} color={C.neon} /> Reasoning model
            </div>
            <div style={{ padding: "18px 22px", borderRadius: 14, background: C.bgDeep, border: `1px solid ${C.teal}88`, fontFamily: F.mono, fontSize: 32, color: C.white, minHeight: 40 }}>
              {typed.slice(0, chars)}
              <span style={{ color: C.neon, opacity: frame % 20 < 10 ? 1 : 0 }}>▍</span>
            </div>
            {[0.9, 0.75, 0.55].map((w, i) => (
              <Reveal key={i} delay={r(90.1) + i * 5} y={8}>
                <div style={{ height: 16, width: `${w * 100}%`, borderRadius: 8, background: `${C.gray}55` }} />
              </Reveal>
            ))}
            <Reveal delay={r(91.0)} y={8}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.bold, fontSize: 30, color: C.neon }}>
                <Icon name="check" size={34} color={C.neon} strokeWidth={2.4} /> Intent understood
              </div>
            </Reveal>
          </div>
        </Reveal>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Weeks of node-graph craft, drawn as the knot it was, then folded into one
 * box when the next generation of models absorbed it.
 */
export const NodeGraphs: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 140 }}>
      <div style={{ width: 1600, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Kicker delay={r(95.8)}>Generation</Kicker>
          <ChipRow items={["Image", "Video", "Audio"]} delay={r(96.0)} stagger={8} size={24} />
        </div>
        <Reveal delay={r(100.6)}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.mono, fontSize: 26, color: C.gray }}>
            <Icon name="clock" size={30} color={C.gray} /> weeks to master
          </div>
        </Reveal>
      </div>
      <NodeSpaghetti
        revealAt={r(98.9)}
        revealEvery={9}
        hotAt={r(105.6)}
        collapseAt={r(111.4)}
        resultSub="built in · automatic"
        style={{ marginTop: 60 }}
      />
    </AbsoluteFill>
  );
};

/**
 * A compression pipeline squeezing a codebase into a small window, and the
 * day the window grows past the whole codebase: the pipeline is still drawn,
 * struck out, with nothing left to do.
 */
export const Compression: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [r(126.4), r(127.8)], [0, 1], { ...clamp, easing: EASE_IO });
  const flow = interpolate(frame, [r(121.2), r(121.8)], [0, 1], clamp) * (1 - grow);
  const winL = 1560 - grow * 1430;
  const stages = ["Chunk", "Summarize", "Compress"];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 150, top: 150 }}>
        <Kicker delay={r(117.6)}>Software engineering</Kicker>
      </div>

      {/* The source: a stack of pages. */}
      <Reveal delay={r(120.4)} style={{ position: "absolute", left: 170, top: 380 }}>
        <div style={{ position: "relative", width: 220, height: 300 }}>
          {[0, 1, 2, 3, 4].map((k) => (
            <div
              key={k}
              style={{
                position: "absolute",
                left: k * 10,
                top: k * 10,
                width: 180,
                height: 240,
                borderRadius: 10,
                background: C.panel,
                border: `1px solid ${C.gray}55`,
                padding: 18,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              {[1, 0.8, 0.9, 0.6, 0.85, 0.7].map((w, j) => (
                <div key={j} style={{ height: 7, width: `${w * 100}%`, borderRadius: 4, background: `${C.gray}66` }} />
              ))}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 10, fontFamily: F.mono, fontSize: 22, color: C.gray }}>codebase + docs</div>
      </Reveal>

      {/* Packets shrinking through the pipeline. */}
      {Array.from({ length: 9 }, (_, k) => {
        const x = 430 + ((frame * 7 + k * 130) % 1130);
        const size = interpolate(x, [520, 1300], [30, 10], clamp);
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: x,
              top: 560 - size / 2,
              width: size,
              height: size,
              borderRadius: 4,
              background: C.teal,
              opacity: flow * 0.9,
            }}
          />
        );
      })}

      <div style={{ position: "absolute", left: 560, top: 510, display: "flex", gap: 40, opacity: 1 - grow * 0.6 }}>
        {stages.map((s, i) => (
          <Reveal key={s} delay={r(121.0) + i * 8}>
            <div
              style={{
                position: "relative",
                width: 200,
                height: 100,
                borderRadius: 16,
                background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
                border: `2px solid ${C.teal}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 28,
                color: C.white,
              }}
            >
              {s}
            </div>
          </Reveal>
        ))}
        <div
          style={{
            position: "absolute",
            left: -20,
            right: -20,
            top: 47,
            height: 6,
            borderRadius: 3,
            background: C.danger,
            boxShadow: glow(C.danger, 0.8),
            scale: `${grow} 1`,
            transformOrigin: "left center",
          }}
        />
      </div>

      <Reveal delay={r(122.6)} style={{ position: "absolute", left: winL, top: 330, width: 1770 - winL, height: 470 }}>
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 22,
            border: `3px solid ${C.neon}`,
            background: `${C.neon}${grow > 0.5 ? "10" : "08"}`,
            boxShadow: glow(C.neon, 0.8),
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            alignItems: grow > 0.5 ? "flex-end" : "center",
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.neon, letterSpacing: 2, whiteSpace: "nowrap" }}>WINDOW</div>
          <div style={{ fontFamily: F.bold, fontSize: grow > 0.5 ? 48 : 26, color: C.white, marginTop: 8, whiteSpace: "nowrap", opacity: interpolate(frame, [r(127.4), r(128.2)], [0, 1], clamp) }}>
            Millions of words
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const CONSUMABLES: { label: string; icon: IconName; at: number }[] = [
  { label: "Interface", icon: "pointer", at: 133.2 },
  { label: "Parameters", icon: "sliders", at: 134.3 },
  { label: "Workaround", icon: "branch", at: 135.5 },
];

/**
 * Interface, parameters, workaround as cartridges that run out and drop —
 * then the loop of learning every tool in advance, spinning faster with
 * nothing coming back out of it.
 */
export const Consumables: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(138.09)} style={{ flexDirection: "column", gap: 70 }}>
        <Kicker delay={r(130.4)}>Consumables</Kicker>
        <div style={{ display: "flex", gap: 60 }}>
          {CONSUMABLES.map((c, i) => {
            const drain = interpolate(frame, [r(136.5) + i * 4, r(137.7) + i * 4], [1, 0], { ...clamp, easing: EASE_IO });
            const drop = interpolate(frame, [r(137.6) + i * 4, r(138.1) + i * 4], [0, 1], { ...clamp, easing: EASE });
            return (
              <Reveal key={c.label} delay={r(c.at)}>
                <div
                  style={{
                    width: 440,
                    padding: 40,
                    borderRadius: 26,
                    background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
                    border: `2px solid ${drain > 0.05 ? C.teal : C.danger}88`,
                    display: "flex",
                    flexDirection: "column",
                    gap: 26,
                    translate: `0px ${drop * 70}px`,
                    opacity: 1 - drop * 0.6,
                  }}
                >
                  <Icon name={c.icon} size={64} color={drain > 0.05 ? C.neon : C.danger} />
                  <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{c.label}</div>
                  <div style={{ height: 22, borderRadius: 11, background: C.bgDeep, border: `1px solid ${C.teal}55`, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${drain * 100}%`, background: C.neon, boxShadow: glow(C.neon, 0.6) }} />
                  </div>
                  <div style={{ fontFamily: F.mono, fontSize: 22, color: drain > 0.05 ? C.gray : C.danger }}>{drain > 0.05 ? "in use" : "used up"}</div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Phase>

      <Phase from={r(138.09)} to={r(144.06) + 10}>
        <LoopRing
          delay={r(138.2)}
          stagger={6}
          radius={290}
          nodeWidth={330}
          spinAt={r(138.6)}
          speed={0.3}
          accel={0.3}
          nodes={[
            { label: "New tool", icon: "sparkle" },
            { label: "Learn it", icon: "clock" },
            { label: "Obsolete", icon: "cross", accent: C.danger },
          ]}
          center={
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: F.bold, fontSize: 120, lineHeight: 1, color: C.danger, textShadow: textGlow(C.danger, 1) }}>0</div>
              <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray }}>RETURN</div>
            </div>
          }
          centerAt={r(141.0)}
        />
      </Phase>
    </AbsoluteFill>
  );
};
