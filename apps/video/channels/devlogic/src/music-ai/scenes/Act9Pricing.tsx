import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip, ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { N } from "../numbers";
import { MINIMAX, SUNO, UDIO } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/* ────────────────────────────────────────────────────────────────────────
   Act 9's only real finding is that the sticker price and the price you pay
   are different numbers, and that they diverge for a reason the earlier acts
   already established: Udio's strength is regeneration, and regeneration is
   what you are billed for. So the act spends its middle on burn rate rather
   than on the tiers, which are identical and uninteresting.
   ──────────────────────────────────────────────────────────────────────── */

export const CostScales: SceneComponent = () => {
  const frame = useCurrentFrame();
  const rows = [
    { label: "one track", scale: 0.06, at: 1.6 },
    { label: "a few takes", scale: 0.22, at: 3.0 },
    { label: "hundreds of variations", scale: 1, at: 4.6 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={off(0.2)}>The economics</Kicker>
      <div style={{ height: 54 }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 34, width: 1300 }}>
        {rows.map((r) => (
          <div key={r.label}>
            <Mono size={22} color={C.gray} style={{ letterSpacing: 3 }}>
              {r.label.toUpperCase()}
            </Mono>
            <div style={{ height: 12 }} />
            <div
              style={{
                height: 54,
                borderRadius: 10,
                background: `${C.panel}66`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${
                    r.scale *
                    100 *
                    interpolate(frame, [off(r.at), off(r.at) + 22], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EASE,
                    })
                  }%`,
                  background: `linear-gradient(90deg, ${C.neon}44, ${C.neon})`,
                  boxShadow: glow(C.neon, 0.8),
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div style={{ height: 46 }} />
      <Reveal delay={off(6.2)} duration={14} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 46,
            letterSpacing: 4,
            color: C.white,
          }}
        >
          COST SCALES FASTER THAN OUTPUT
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

export const SunoSubscription: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mark platform={SUNO} delay={off(0.2)} size={68} sub="standard subscription" />
    <div style={{ height: 56 }} />
    <div style={{ display: "flex", gap: 90 }}>
      <StatCard
        value={
          <>
            $<CountUp to={10} delay={off(2.6)} />
            <span style={{ fontSize: 40 }}> / mo</span>
          </>
        }
        label="approximately"
        accent={C.suno}
        delay={off(2.6)}
      />
      <StatCard
        value={
          <>
            ≈<CountUp to={500} delay={off(6.2)} group />
          </>
        }
        label="songs, roughly"
        accent={C.suno}
        delay={off(6.2)}
      />
    </div>
    <div style={{ height: 46 }} />
    <Mono delay={off(8.4)} size={24} color={C.gray} style={{ letterSpacing: 3 }}>
      A SET NUMBER OF CREDITS, EVERY MONTH
    </Mono>
  </AbsoluteFill>
);

export const SunoTiers: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <ChipRow
      items={["Basic", "Pro", "Premier"]}
      delay={off(0.3)}
      stagger={16}
      accent={C.suno}
      size={36}
      justify="center"
    />
    <div style={{ height: 24 }} />
    <Mono delay={off(2.2)} size={22} color={C.gray} style={{ letterSpacing: 4 }}>
      HIGHER TIER → MORE CREDITS → LOWER UNIT COST
    </Mono>
    <div style={{ height: 50 }} />
    <Reveal delay={off(4.6)} duration={16} y={24}>
      <div
        style={{
          padding: "36px 76px",
          borderRadius: 20,
          border: `2px solid ${C.suno}`,
          boxShadow: glow(C.suno, 1.1),
          fontFamily: F.bold,
          fontSize: 96,
          letterSpacing: 4,
          color: C.suno,
          textShadow: textGlow(C.suno, 1),
        }}
      >
        {N.sunoPerSong.display}
      </div>
    </Reveal>
    <div style={{ height: 22 }} />
    <Mono delay={off(6.2)} size={24} color={C.white} style={{ letterSpacing: 4 }}>
      PER GENERATION
    </Mono>
  </AbsoluteFill>
);

/** Two cards built from the same markup, because "nearly identical" is a
 * statement about the layout as much as about the price. */
export const UdioSameOnPaper: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mono delay={off(0.2)} size={22} color={C.gray} style={{ letterSpacing: 5 }}>
      ON PAPER
    </Mono>
    <div style={{ height: 44 }} />
    <div style={{ display: "flex", gap: 60 }}>
      {[
        { p: SUNO, at: 1.0 },
        { p: UDIO, at: 3.0 },
      ].map(({ p, at }) => (
        <Panel key={p.name} delay={off(at)} accent={p.accent} width={560} padding={44}>
          <Mark platform={p} delay={off(at)} size={60} />
          <div style={{ height: 30 }} />
          <ChipRow
            items={["Standard", "Pro"]}
            delay={off(at + 0.6)}
            accent={p.accent}
            size={28}
            justify="center"
          />
        </Panel>
      ))}
    </div>
    <div style={{ height: 50 }} />
    <Reveal delay={off(5.4)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 50,
          letterSpacing: 4,
          color: C.white,
        }}
      >
        PRICED TO MATCH
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The divergence, drawn as consumption. One credit leaves per regeneration
 * cycle, and the cycles are what act 3 sold you on. */
export const BurnRate: SceneComponent = () => {
  const frame = useCurrentFrame();
  const total = 40;
  const spent = Math.floor(
    interpolate(frame, [off(2.4), off(9.6)], [0, total], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Mark platform={UDIO} delay={off(0.2)} size={62} sub="the same credits, faster" />
      <div style={{ height: 50 }} />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(20, 1fr)",
          gap: 14,
          width: 1300,
        }}
      >
        {new Array(total).fill(0).map((_, i) => {
          const gone = i < spent;
          return (
            <div
              key={i}
              style={{
                height: 44,
                borderRadius: 8,
                border: `1px solid ${gone ? C.danger : C.udio}55`,
                background: gone ? "transparent" : `${C.udio}33`,
                boxShadow: gone ? undefined : glow(C.udio, 0.4),
              }}
            />
          );
        })}
      </div>

      <div style={{ height: 46 }} />
      <div style={{ display: "flex", gap: 30 }}>
        <Chip delay={off(3.6)} accent={C.udio} size={30}>
          dozens of regenerations
        </Chip>
        <Chip delay={off(5.2)} accent={C.udio} size={30}>
          inpainting cycles
        </Chip>
      </div>
      <div style={{ height: 30 }} />
      <Mono delay={off(8.4)} size={28} color={C.danger} style={{ letterSpacing: 4 }}>
        TO PERFECT ONE TRACK
      </Mono>
    </AbsoluteFill>
  );
};

export const EffectiveCost: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
      <StatCard
        value={<CountUp to={50} delay={off(0.6)} />}
        label="credits, in trial and error"
        accent={C.danger}
        delay={off(0.6)}
      />
      <div style={{ fontFamily: F.bold, fontSize: 64, color: C.gray }}>→</div>
      <StatCard
        value="1"
        label="finished song"
        accent={C.udio}
        delay={off(3.4)}
      />
    </div>
    <div style={{ height: 56 }} />
    <Reveal delay={off(5.6)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 50,
          letterSpacing: 4,
          color: C.white,
          textAlign: "center",
        }}
      >
        THE STICKER PRICE IS NOT THE PRICE
      </div>
    </Reveal>
  </AbsoluteFill>
);

export const PayAsYouGo: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mark platform={MINIMAX} delay={off(0.2)} size={68} sub="pay as you go" />
    <div style={{ height: 54 }} />
    <div style={{ display: "flex", gap: 50, alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "24px 44px",
          borderRadius: 14,
          border: `1px solid ${C.gray}44`,
          fontFamily: F.regular,
          fontSize: 32,
          color: C.gray,
          textDecoration: "line-through",
        }}
      >
        <Icon name="clock" size={36} color={C.gray} />
        monthly subscription
      </div>
      <div style={{ fontFamily: F.bold, fontSize: 46, color: C.minimax }}>→</div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "24px 44px",
          borderRadius: 14,
          border: `2px solid ${C.minimax}`,
          boxShadow: glow(C.minimax, 1),
          fontFamily: F.bold,
          fontSize: 32,
          letterSpacing: 2,
          color: C.minimax,
        }}
      >
        <Icon name="dollar" size={36} color={C.minimax} />
        COMPUTE TIME USED
      </div>
    </div>
  </AbsoluteFill>
);

/** Bar length is duration, the label is the narration's own wording. No cent
 * figure is invented for either row — "almost nothing" and "a few cents" are
 * what the voice actually commits to. */
export const PerCall: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Mono delay={off(0.2)} size={24} color={C.gray} style={{ letterSpacing: 4 }}>
      FRACTIONS OF A CENT PER API CALL
    </Mono>
    <div style={{ height: 56 }} />
    <BarCompare
      items={[
        {
          label: N.jingle.display,
          value: 10,
          display: "almost nothing",
          accent: C.minimax,
        },
        {
          label: N.symphony.display,
          value: 300,
          display: "a few cents",
          accent: C.minimax,
        },
      ]}
      max={300}
      width={1280}
      barHeight={64}
      delay={off(2.6)}
      stagger={70}
    />
    <div style={{ height: 46 }} />
    <Reveal delay={off(10.4)} duration={14} y={20}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 44,
          letterSpacing: 4,
          color: C.white,
        }}
      >
        YOU PAY FOR WHAT YOU RENDERED
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** The closing comparison of the act: the same money, one half of which
 * evaporates at the end of the month. */
export const UnusedCredits: SceneComponent = () => {
  const frame = useCurrentFrame();
  const expire = frame >= off(6.4);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 60, alignItems: "flex-start" }}>
        <Panel delay={off(0.4)} accent={C.gray} width={640} padding={44}>
          <Mono size={20} color={C.gray} style={{ letterSpacing: 5 }}>
            SUBSCRIPTION
          </Mono>
          <div style={{ height: 26 }} />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(10, 1fr)",
              gap: 10,
            }}
          >
            {new Array(30).fill(0).map((_, i) => {
              const used = i < 11;
              return (
                <div
                  key={i}
                  style={{
                    height: 34,
                    borderRadius: 6,
                    background: used
                      ? `${C.suno}66`
                      : expire
                        ? "transparent"
                        : `${C.panel}`,
                    border: `1px solid ${used ? C.suno : expire ? C.danger : C.gray}44`,
                  }}
                />
              );
            })}
          </div>
          <div style={{ height: 22 }} />
          <Mono size={22} color={expire ? C.danger : C.gray} style={{ letterSpacing: 2 }}>
            {expire ? "UNUSED CREDITS, EXPIRED" : "credits, this month"}
          </Mono>
        </Panel>

        <Panel delay={off(3.0)} accent={C.minimax} active width={640} padding={44}>
          <Mono size={20} color={C.gray} style={{ letterSpacing: 5 }}>
            PAY AS YOU GO
          </Mono>
          <div style={{ height: 26 }} />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(10, 1fr)",
              gap: 10,
            }}
          >
            {new Array(11).fill(0).map((_, i) => (
              <div
                key={i}
                style={{
                  height: 34,
                  borderRadius: 6,
                  background: `${C.minimax}66`,
                  border: `1px solid ${C.minimax}44`,
                }}
              />
            ))}
          </div>
          <div style={{ height: 22 }} />
          <Mono size={22} color={C.minimax} style={{ letterSpacing: 2 }}>
            billed, nothing else
          </Mono>
        </Panel>
      </div>

      <div style={{ height: 56 }} />
      <ChipRow
        items={["heavy users", "production houses", "developers"]}
        delay={off(9.0)}
        accent={C.minimax}
        size={30}
        justify="center"
      />
    </AbsoluteFill>
  );
};
