import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { Graveyard as Stones } from "../../shared/Graveyard";
import { Icon } from "../../shared/Icons";
import { RaceLanes } from "../../shared/RaceLanes";
import { Reveal } from "../../shared/Reveal";
import { RunInPlace } from "../../shared/RunInPlace";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { BURIED } from "./Act2Graveyard";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The treadmill from Acts 1 and 4, brought to a stop. */
export const OffTheTreadmill: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 20 }}>
      <div style={{ alignSelf: "flex-start", marginLeft: 150 }}>
        <Kicker delay={r(429.9)}>One daily rule</Kicker>
      </div>
      <RunInPlace delay={r(429.3)} belt="treadmill" stopAt={r(433.0)} stopOver={36} distanceLabel="Ground gained" width={1620} height={620} />
    </AbsoluteFill>
  );
};

const HOARD = [
  "Agent framework", "Prompt kit", "Vector DB", "AI IDE", "Voice clone", "Video gen",
  "Upscaler", "Browser agent", "Notes AI", "Code reviewer", "Slide maker", "Music gen",
  "Avatar maker", "Meeting bot", "Auto-blogger", "RAG starter", "Eval harness", "Chat wrapper",
  "Logo maker", "SEO writer", "Flow builder", "Fine-tune UI", "Data labeler", "Captioner",
];
const USED = [2, 15];
const SHOUTS = [
  { t: "Everyone's switching!", x: 160, y: 940 },
  { t: "Learn this now", x: 1440, y: 110 },
  { t: "You're falling behind", x: 1260, y: 940 },
];

/**
 * Just-in-Case as a hoard: every tool grabbed off the feed piles up on the
 * shelf, nearly all of them never opened, with the shouting that drove it at
 * the edges of the frame.
 */
export const JustInCase: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const grabbed = Math.min(HOARD.length, Math.max(0, Math.floor((frame - r(436.2)) / 4) + 1));

  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 40 }}>
      {SHOUTS.map((s, i) => (
        <Reveal key={s.t} delay={r(439.6) + i * 8} style={{ position: "absolute", left: s.x, top: s.y }}>
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.qwen, padding: "10px 22px", borderRadius: 30, border: `2px solid ${C.qwen}88`, background: `${C.qwen}10`, opacity: 0.7 + 0.3 * Math.sin(frame * 0.4 + i) }}>
            {s.t}
          </div>
        </Reveal>
      ))}

      <div style={{ width: 1560, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <Reveal delay={r(435.3)}>
          <div style={{ fontFamily: F.bold, fontSize: 76, color: C.white }}>Just-in-Case</div>
        </Reveal>
        <Reveal delay={r(436.4)}>
          <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, textAlign: "right" }}>
            grabbed <span style={{ color: C.white, fontSize: 40 }}>{grabbed}</span> · used <span style={{ color: C.neon, fontSize: 40 }}>{USED.length}</span>
          </div>
        </Reveal>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 250px)", gap: 14 }}>
        {HOARD.map((h, i) => {
          const used = USED.includes(i);
          return (
            <Reveal key={h} delay={r(436.2) + i * 4} y={-30} duration={8}>
              <div
                style={{
                  height: 92,
                  borderRadius: 14,
                  background: used ? `${C.neon}12` : C.bgDeep,
                  border: used ? `2px solid ${C.neon}` : `2px dashed ${C.gray}55`,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "0 18px",
                  fontFamily: F.regular,
                  fontSize: 24,
                  color: used ? C.white : C.gray,
                }}
              >
                <Icon name="box" size={30} color={used ? C.neon : `${C.gray}`} />
                {h}
              </div>
            </Reveal>
          );
        })}
      </div>

      <Reveal delay={r(442.4)}>
        <div style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 4, color: C.danger }}>DRIVEN BY FEAR OF MISSING OUT</div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * Just-in-Time: one real task today, then the short loop the narration walks
 * through, each step lighting as it is named.
 */
export const JustInTime: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const swap = interpolate(frame, [r(444.3), r(445.0)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <div style={{ position: "relative", fontFamily: F.bold, fontSize: 52, color: C.gray, opacity: 1 - swap * 0.4 }}>
          Just-in-Case
          <div style={{ position: "absolute", left: -8, right: -8, top: "52%", height: 5, background: C.danger, scale: `${swap} 1`, transformOrigin: "left center" }} />
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 56, color: C.teal, opacity: swap }}>→</div>
        <div style={{ fontFamily: F.bold, fontSize: 76, color: C.neon, textShadow: textGlow(C.neon, 1), opacity: swap, translate: `${(1 - swap) * 30}px 0px` }}>Just-in-Time</div>
      </div>

      <Reveal delay={r(446.4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 30, padding: "28px 44px", borderRadius: 24, border: `2px solid ${C.neon}`, background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`, boxShadow: glow(C.neon, 0.7) }}>
          <div style={{ width: 100, borderRadius: 14, overflow: "hidden", border: `2px solid ${C.neon}`, textAlign: "center" }}>
            <div style={{ background: C.neon, fontFamily: F.mono, fontSize: 18, color: C.bgDeep, padding: "4px 0", letterSpacing: 2 }}>TODAY</div>
            <Icon name="target" size={56} color={C.neon} style={{ margin: "10px 0" }} />
          </div>
          <div>
            <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>REAL TASK ON THE DESK</div>
            <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white, marginTop: 6 }}>Automate the weekly report</div>
          </div>
        </div>
      </Reveal>

      <FlowChain
        nodeWidth={232}
        delays={[r(454.1), r(455.1), r(457.4), r(459.2), r(459.7), r(460.7)]}
        nodes={[
          { label: "Task", sub: "appears" },
          { label: "One tool", sub: "most relevant" },
          { label: "Learn", sub: "one evening" },
          { label: "Apply", sub: "to the task" },
          { label: "Result", sub: "shipped" },
          { label: "Move on", sub: "tool down" },
        ]}
      />
    </AbsoluteFill>
  );
};

const RELEASES = ["v-next", "beta 2", "agent kit", "pro max", "mini", "turbo", "new SDK", "plugin", "open weights", "app 2.0"];
const PICK = 6;

/**
 * The marathon: the release-name collector still running when the one with
 * foundations has finished; then the filter — nine of ten releases left
 * alone, one picked up and learned in hours.
 */
export const Marathon: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ignore = interpolate(frame, [r(470.2), r(471.2)], [0, 1], { ...clamp, easing: EASE });
  const drop = interpolate(frame, [r(472.2), r(473.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const hours = interpolate(frame, [r(474.4), r(476.0)], [0, 1], { ...clamp, easing: EASE });
  const chip = 156;
  const gapX = 12;
  const rowW = RELEASES.length * chip + (RELEASES.length - 1) * gapX;
  const pickX = PICK * (chip + gapX);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(467.19)} style={{ flexDirection: "column", gap: 50 }}>
        <div style={{ width: 1500 }}>
          <Kicker delay={r(462.2)}>The marathon</Kicker>
        </div>
        <RaceLanes
          delay={r(462.3)}
          startAt={r(462.8)}
          unitFrames={30}
          width={1500}
          lanes={[
            { label: "Knows every release", sub: "this week's names", time: 30, accent: C.gray },
            { label: "Strong foundation", sub: "filters the noise", time: 4.2, accent: C.neon },
          ]}
        />
      </Phase>

      <Phase from={r(467.19)} to={r(476.53) + 10}>
        <div style={{ position: "relative", width: rowW, height: 640 }}>
          {RELEASES.map((name, i) => {
            const picked = i === PICK;
            const dim = picked ? 0 : ignore;
            return (
              <Reveal key={name} delay={r(467.5) + i * 3} style={{ position: "absolute", left: i * (chip + gapX), top: 60, width: chip }}>
                <div
                  style={{
                    height: 76,
                    borderRadius: 14,
                    border: `2px solid ${picked && ignore > 0 ? C.neon : `${C.gray}88`}`,
                    background: picked && ignore > 0 ? `${C.neon}18` : C.bgDeep,
                    boxShadow: picked && ignore > 0 ? glow(C.neon, 0.8) : undefined,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: picked && ignore > 0 ? C.white : C.gray,
                    opacity: 1 - dim * 0.75,
                    translate: picked ? `${(rowW / 2 - chip / 2 - pickX) * drop}px ${drop * 330}px` : undefined,
                  }}
                >
                  {name}
                </div>
              </Reveal>
            );
          })}
          <div style={{ position: "absolute", left: 0, top: 170, opacity: ignore, fontFamily: F.bold, fontSize: 48, color: C.gray }}>
            90% <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 3 }}>IGNORED</span>
          </div>
          <Reveal delay={r(472.0)} style={{ position: "absolute", left: rowW / 2 - 450, width: 900, top: 480 }}>
            <div
              style={{
                height: 110,
                borderRadius: 20,
                background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
                border: `3px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.8),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 18,
                fontFamily: F.bold,
                fontSize: 44,
                color: C.white,
              }}
            >
              <Icon name="layers" size={48} color={C.neon} /> Foundation
            </div>
          </Reveal>
          <div style={{ position: "absolute", left: rowW / 2 + 140, top: 368, display: "flex", alignItems: "center", gap: 16, opacity: hours }}>
            <Icon name="clock" size={44} color={C.neon} />
            <div style={{ width: 220, height: 18, borderRadius: 9, background: C.panel, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${hours * 100}%`, background: C.neon }} />
            </div>
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>hours</span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The graveyard from Act 2 again, with an empty plot for the viewer's own
 * forgotten skill, and the ground behind filling up with everyone else's.
 */
export const YourHeadstone: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 30 }}>
      <div style={{ width: 1700 }}>
        <Kicker delay={r(476.8)}>Your graveyard</Kicker>
      </div>
      <Stones
        delay={r(476.6)}
        width={1700}
        height={660}
        stoneWidth={320}
        stoneHeight={400}
        gap={50}
        crowd={46}
        crowdAt={r(486.8)}
        crowdEvery={2}
        stones={[
          ...BURIED.map((b, i) => ({ ...b, at: r(476.8) + i * 8 })),
          { label: "Yours", sub: "learned, never used", empty: true, at: r(479.4) },
        ]}
      />
    </AbsoluteFill>
  );
};
