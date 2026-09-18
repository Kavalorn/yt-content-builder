import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChipRow } from "../../shared/Chip";
import { DriftNeedle } from "../../shared/DriftNeedle";
import { GroupMap } from "../../shared/GroupMap";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The three attention layouts, named before they are drawn. */
export const RethinkAttention: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 140px" }}>
      <Reveal delay={r(300.1)} y={20}>
        <Kicker delay={0}>Fix it in the architecture</Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <Reveal delay={r(300.6)} y={22}>
        <Title size={68}>Store fewer Keys and Values</Title>
      </Reveal>
      <div style={{ height: 44 }} />
      <ChipRow items={["MHA", "MQA", "GQA"]} delay={r(302.4)} stagger={12} size={34} />
    </AbsoluteFill>
  );
};

/** Multi-head attention: one K and one V head per query head. */
export const MultiHead: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 90px" }}>
      <Reveal delay={r(305.6)} y={18}>
        <Sub delay={0} size={32} color={C.gray}>
          Multi Head Attention
        </Sub>
      </Reveal>

      <div style={{ height: 26 }} />

      <GroupMap
        sources={32}
        targets={32}
        sourceLabel="query heads"
        targetLabel="key + value heads · all cached"
        delay={r(306)}
        stagger={0.7}
        width={1520}
        height={320}
      />

      <div style={{ height: 30 }} />

      <div style={{ display: "flex", gap: 70 }}>
        <StatCard value="32" label="query heads" delay={r(312)} size={78} accent={C.neon} />
        <StatCard value="32" label="key heads" delay={r(313.2)} size={78} accent={C.qwen} />
        <StatCard value="32" label="value heads" delay={r(314.4)} size={78} accent={C.qwen} />
      </div>

      <div style={{ height: 26 }} />

      <Reveal delay={r(316.8)} y={16}>
        <Mono delay={0} size={26} color={C.danger}>
          every one of them lands in the cache
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Multi-query attention: thirty-two queries, one K and one V. */
export const MultiQuery: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 90px" }}>
      <Reveal delay={r(320.1)} y={18}>
        <Title size={62}>
          MQA <span style={{ color: C.gray, fontSize: 34 }}>· Multi Query Attention</span>
        </Title>
      </Reveal>

      <div style={{ height: 34 }} />

      <GroupMap
        sources={32}
        targets={1}
        sourceLabel="query heads"
        targetLabel="one key head, one value head"
        delay={r(325)}
        stagger={0.7}
        width={1520}
        height={330}
      />

      <div style={{ height: 34 }} />

      <BarCompare
        items={[
          { label: "MHA", value: 32, display: "32 KV heads", accent: C.danger },
          { label: "MQA", value: 1, display: "1 KV head" },
        ]}
        max={32}
        delays={[r(333.5), r(334.6)]}
        width={1080}
        barHeight={54}
      />
    </AbsoluteFill>
  );
};

/** The catch, stated as a direction of travel rather than a fake number. */
export const MqaCost: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 160px" }}>
      <Reveal delay={r(337.7)} y={18}>
        <Kicker delay={0} accent={C.danger}>
          The catch
        </Kicker>
      </Reveal>

      <div style={{ height: 44 }} />

      <DriftNeedle
        label="reasoning quality"
        delay={r(338.2)}
        moveAt={r(339.4)}
        moveDuration={40}
        offset={0.34}
        width={1180}
      />

      <div style={{ height: 44 }} />

      <Reveal delay={r(341.6)} y={18}>
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 34,
            color: C.gray,
            maxWidth: 1100,
            textAlign: "center",
            lineHeight: 1.35,
          }}
        >
          One shared Key and Value has less room to represent the past.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Grouped query attention: the middle setting that everything ships with. */
export const GroupedQuery: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 90px" }}>
      <Reveal delay={r(346.3)} y={18}>
        <Title size={62}>
          GQA <span style={{ color: C.gray, fontSize: 34 }}>· Grouped Query Attention</span>
        </Title>
      </Reveal>

      <div style={{ height: 22 }} />

      <Reveal delay={r(350.9)} y={16}>
        <ChipRow
          items={["Llama", "Mistral", "Qwen", "almost everything current"]}
          delay={0}
          stagger={8}
          size={26}
        />
      </Reveal>

      <div style={{ height: 30 }} />

      <GroupMap
        sources={32}
        targets={8}
        sourceLabel="query heads"
        targetLabel="one key + value head per group"
        delay={r(356.1)}
        stagger={0.7}
        width={1520}
        height={320}
      />
    </AbsoluteFill>
  );
};

/** What the group buys: the cache shrinks, the accuracy does not. */
export const GqaPayoff: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 140px" }}>
      <Reveal delay={r(361.7)} y={18}>
        <Sub delay={0} size={30} color={C.gray}>
          Key and Value heads held in the cache
        </Sub>
      </Reveal>

      <div style={{ height: 34 }} />

      <BarCompare
        items={[
          { label: "MHA", value: 32, display: "32", accent: C.danger },
          { label: "GQA · 8 groups", value: 8, display: "8" },
          { label: "MQA", value: 1, display: "1", accent: C.qwen },
        ]}
        max={32}
        delays={[r(362), r(363.6), r(365.2)]}
        width={1200}
        barHeight={62}
      />

      <div style={{ height: 46 }} />

      <Reveal delay={r(366.4)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontFamily: F.bold,
            fontSize: 40,
            color: C.white,
            textShadow: textGlow(C.neon, 0.6),
          }}
        >
          <Icon name="check" size={36} color={C.neon} />
          small cache, full quality
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
