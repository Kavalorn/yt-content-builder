import { AbsoluteFill } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { Contention } from "../../shared/Contention";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { MemoryArena, type ArenaRegion } from "../../shared/MemoryArena";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const SLOTS = 240;
const COLS = 24;

/** Even a small cache still has to be placed somewhere. */
export const OnTheHardware: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 120px" }}>
      <Reveal delay={r(373.2)} y={18}>
        <Kicker delay={0}>Allocation</Kicker>
      </Reveal>
      <div style={{ height: 26 }} />
      <Reveal delay={r(373.6)} y={20}>
        <Title size={60}>The cache still needs an address</Title>
      </Reveal>
      <div style={{ height: 40 }} />
      <MemoryArena
        slots={SLOTS}
        cols={COLS}
        regions={[]}
        label="VRAM · free"
        delay={r(375.4)}
        width={1000}
      />
    </AbsoluteFill>
  );
};

/** One contiguous claim, sized for the longest answer the model might give. */
export const Contiguous: SceneComponent = ({ start }) => {
  const r = rel(start);

  const regions: ArenaRegion[] = [
    { from: 0, to: 22, label: "tokens actually generated", kind: "used", at: r(381.6) },
    { from: 22, to: 150, label: "reserved just in case", kind: "reserved", at: r(385.4) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 120px" }}>
      <Reveal delay={r(381.2)} y={18}>
        <Sub delay={0} size={30} color={C.gray}>
          One request, one contiguous block
        </Sub>
      </Reveal>
      <div style={{ height: 34 }} />
      <MemoryArena
        slots={SLOTS}
        cols={COLS}
        regions={regions}
        delay={r(381.4)}
        width={1000}
        note="the response length is unknown until it ends"
        noteAt={r(387.4)}
      />
    </AbsoluteFill>
  );
};

/** Holes everywhere, none of them big enough for the next request. */
export const Fragmented: SceneComponent = ({ start }) => {
  const r = rel(start);

  const regions: ArenaRegion[] = [
    { from: 0, to: 18, kind: "used", at: r(391.3), accent: C.neon },
    { from: 18, to: 44, kind: "waste", label: "unusable gap", at: r(392.6) },
    { from: 44, to: 58, kind: "used", at: r(391.3), accent: C.qwen },
    { from: 58, to: 92, kind: "waste", at: r(393.4) },
    { from: 92, to: 112, kind: "used", at: r(391.3), accent: C.minimax },
    { from: 112, to: 168, kind: "waste", at: r(394.2) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 120px" }}>
      <Reveal delay={r(391.3)} y={18}>
        <Kicker delay={0} accent={C.danger}>
          Fragmentation
        </Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <MemoryArena
        slots={SLOTS}
        cols={COLS}
        regions={regions}
        delay={r(391.4)}
        width={1000}
        note="free memory that no request can use"
        noteAt={r(395.4)}
      />
    </AbsoluteFill>
  );
};

/** The fix, borrowed wholesale from operating systems. */
export const PagedAttention: SceneComponent = ({ start }) => {
  const r = rel(start);

  const pages: ArenaRegion[] = [
    { from: 0, to: 8, kind: "used", accent: C.neon, at: r(405.6) },
    { from: 16, to: 24, kind: "used", accent: C.neon, at: r(406.4) },
    { from: 40, to: 48, kind: "used", accent: C.qwen, at: r(407.2) },
    { from: 64, to: 72, kind: "used", accent: C.neon, at: r(408) },
    { from: 88, to: 96, kind: "used", accent: C.qwen, at: r(408.8) },
    { from: 120, to: 128, kind: "used", accent: C.minimax, at: r(409.6) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 120px" }}>
      <Reveal delay={r(398.8)} y={20}>
        <Title size={64}>Paged Attention</Title>
      </Reveal>
      <div style={{ height: 18 }} />
      <Reveal delay={r(400.4)} y={16}>
        <Mono delay={0} size={28} color={C.gray}>
          vLLM · virtual memory for the KV cache
        </Mono>
      </Reveal>

      <div style={{ height: 36 }} />

      <MemoryArena
        slots={SLOTS}
        cols={COLS}
        regions={pages}
        pageSize={8}
        delay={r(405.2)}
        width={1060}
        label="fixed-size pages"
      />
    </AbsoluteFill>
  );
};

/** Pages land wherever there is room, only when they are needed. */
export const PagesOnDemand: SceneComponent = ({ start }) => {
  const r = rel(start);

  const grow: ArenaRegion[] = [
    { from: 0, to: 8, kind: "used", accent: C.neon, at: r(413.2) },
    { from: 16, to: 24, kind: "used", accent: C.neon, at: r(413.2) },
    { from: 40, to: 48, kind: "used", accent: C.qwen, at: r(413.2) },
    { from: 64, to: 72, kind: "used", accent: C.neon, at: r(416.8) },
    { from: 88, to: 96, kind: "used", accent: C.qwen, at: r(417.6) },
    { from: 96, to: 104, kind: "used", accent: C.minimax, at: r(418.4) },
    { from: 120, to: 128, kind: "used", accent: C.neon, at: r(419) },
    { from: 128, to: 136, kind: "used", accent: C.qwen, at: r(419.6) },
    { from: 8, to: 16, kind: "used", accent: C.minimax, at: r(420.2) },
    { from: 48, to: 56, kind: "used", accent: C.neon, at: r(420.8) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 110px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <MemoryArena
          slots={SLOTS}
          cols={COLS}
          regions={grow}
          pageSize={8}
          delay={r(413.2)}
          width={1060}
          cell={30}
          label="allocated on demand"
        />

        <div style={{ width: 520 }}>
          <Reveal delay={r(416.6)} y={18}>
            <ChipRow
              items={["no long runs needed", "no reservation", "nothing stranded"]}
              delay={0}
              stagger={9}
              justify="flex-start"
              size={26}
            />
          </Reveal>
        </div>
      </div>

      <div style={{ height: 40 }} />

      <Contention
        demand={12}
        capacity={12}
        busy={12}
        demandLabel="requests"
        capacityLabel="slots now servable"
        delay={r(420.4)}
        width={1180}
        height={240}
        accent={C.neon}
      />
    </AbsoluteFill>
  );
};

/** The whole film as one chain of trades, then the reason it matters. */
export const WrapUp: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 110px" }}>
      <Reveal delay={r(429.6)} y={18}>
        <Kicker delay={0}>Engineering trade-offs</Kicker>
      </Reveal>

      <div style={{ height: 34 }} />

      <FlowChain
        nodes={[
          { label: "Recompute", sub: "slow, no memory cost", accent: C.danger },
          { label: "KV cache", sub: "fast, memory cost" },
          { label: "GQA", sub: "smaller cache" },
          { label: "Paged attention", sub: "no wasted memory" },
        ]}
        delay={r(433.7)}
        stagger={22}
        nodeWidth={300}
      />

      <div style={{ height: 50 }} />

      <Ledger
        items={[
          { label: "Deploy", sub: "how much context fits", at: r(442.3) },
          { label: "Optimize", sub: "where the VRAM went", at: r(443.6) },
          { label: "Build", sub: "on top of both", at: r(444.9) },
        ]}
        delay={r(442.3)}
        stagger={0}
        columns={2}
        width={1200}
        size={32}
      />

      <div style={{ height: 40 }} />

      <Reveal delay={r(446.2)} y={16}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontFamily: F.bold,
            fontSize: 36,
            color: C.white,
            textShadow: textGlow(C.neon, 0.6),
          }}
        >
          <Icon name="sparkle" size={32} color={C.neon} />
          the cache is the reason it feels instant
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
