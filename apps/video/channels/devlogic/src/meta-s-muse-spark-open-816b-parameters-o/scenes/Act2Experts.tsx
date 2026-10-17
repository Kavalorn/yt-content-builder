import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BookShelf } from "../../shared/BookShelf";
import { Icon, type IconName } from "../../shared/Icons";
import { MoeLayer } from "../../shared/MoeRouting";
import { Panel } from "../../shared/Panel";
import { ParamField } from "../../shared/ParamField";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { CountUp } from "../../shared/Stat";
import { Highlight, Kicker, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The two numbers on one scale, so the gap is a length before it is a name.
 * The name — mixture of experts — arrives on the sentence that says it.
 */
export const TheGap: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 80 }}>
      <div style={{ height: 110, display: "flex", alignItems: "center" }}>
        <Title delay={t(68.19)} size={84}>
          <Highlight delay={t(68.6)}>Mixture of Experts</Highlight>
        </Title>
      </div>
      <ScoreDuel
        entries={[
          { label: "Total", value: 816, display: "816B", at: t(64.7), accent: C.teal },
          { label: "Active per token", value: 42, display: "42B", at: t(66.0) },
        ]}
        max={816}
        gap={{ a: 0, b: 1, label: "≈19×", at: t(69.4), color: C.neon }}
        width={1560}
        barHeight={96}
        delay={t(64.3)}
      />
    </AbsoluteFill>
  );
};

/**
 * Dense first — one block that lights whole — then the same compute split
 * into many dark blocks with a router choosing a few per token. Experts are
 * drawn but never counted: Meta has not published the number.
 */
export const Router: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const split = t(75.6);
  const pulse = interpolate(frame % 30, [0, 15, 30], [0.75, 1, 0.75], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <div
            style={{
              width: 980,
              height: 460,
              borderRadius: 28,
              background: `linear-gradient(135deg, ${C.neon}cc, ${C.teal}cc)`,
              boxShadow: glow(C.neon, 1.4 * pulse),
              border: `2px solid ${C.neon}`,
            }}
          />
          <div style={{ fontFamily: F.mono, fontSize: 30, letterSpacing: 6, color: C.neon }}>ONE NETWORK · ALL AT ONCE</div>
        </div>
      </Phase>

      <Phase from={split} to={t(84.41) + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 56 }}>
          <Reveal delay={t(78.4)}>
            <Kicker>every token · a few experts</Kicker>
          </Reveal>
          <MoeLayer
            experts={48}
            cols={8}
            k={4}
            cell={62}
            gap={12}
            width={1500}
            routeAt={t(78.8)}
            rerouteEvery={24}
            tokens={["fn", "parse", "(", "json", ")", "{", "return"]}
            delay={split}
            seed="act2"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The narration's own picture: a library, a question, a handful of books. */
export const Library: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BookShelf
        shelves={4}
        books={34}
        k={4}
        width={1560}
        shelfHeight={118}
        pickAt={t(85.8)}
        pickEvery={42}
        questions={["why is my build red?", "explain this regex", "summarise the docs", "translate to French"]}
        delay={t(84.5)}
        seed="library"
      />
    </AbsoluteFill>
  );
};

/** One of the two bills: what it pays for and how much of the model that is. */
const Bill: React.FC<{
  icon: IconName;
  name: string;
  follows: string;
  share: number;
  value: string;
  at: number;
  fillAt: number;
  accent: string;
  children?: React.ReactNode;
}> = ({ icon, name, follows, share, value, at, fillAt, accent, children }) => {
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [fillAt, fillAt + 30], [0, share], { ...clamp, easing: EASE });
  const valP = useEnter(fillAt + 10, 14);
  return (
    <Panel delay={at} width={760} height={520} padding={48} accent={accent}>
      <div style={{ display: "flex", flexDirection: "column", gap: 34, height: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <Icon name={icon} size={60} color={accent} />
          <span style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>{name}</span>
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 3, color: C.gray }}>FOLLOWS · {follows}</div>
        <div style={{ position: "relative", height: 54, borderRadius: 12, background: C.bgDeep, border: `1px solid ${C.gray}33` }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: `${fill * 100}%`,
              borderRadius: 12,
              background: `linear-gradient(90deg, ${accent}aa, ${accent})`,
              boxShadow: fill > 0 ? glow(accent, 0.7) : "none",
            }}
          />
        </div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 110,
            color: accent,
            textShadow: textGlow(accent, 0.8),
            opacity: valP,
            lineHeight: 1,
          }}
        >
          {value}
        </div>
        {children}
      </div>
    </Panel>
  );
};

/**
 * The consequence of the split, as two meters: memory pays for every weight,
 * speed pays only for the weights a token reads. Then the ratio between them.
 */
export const TwoBills: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <Reveal delay={t(90.5)}>
        <Kicker>two separate bills</Kicker>
      </Reveal>
      <div style={{ display: "flex", gap: 50 }}>
        <Bill icon="database" name="Memory" follows="TOTAL" share={1} value="816B" at={t(93.01)} fillAt={t(94.93)} accent={C.teal} />
        <Bill icon="bolt" name="Speed" follows="ACTIVE" share={42 / 816} value="42B" at={t(101.59)} fillAt={t(103.63)} accent={C.neon}>
          <Reveal delay={t(106.2)}>
            <div style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 2, color: C.white }}>
              read per token · <span style={{ color: C.neon }}>≈19× less</span>
            </div>
          </Reveal>
        </Bill>
      </div>
      <Reveal delay={t(110.49)}>
        <div style={{ fontFamily: F.bold, fontSize: 64, color: C.white, display: "flex", gap: 24, alignItems: "baseline" }}>
          <span style={{ color: C.gray }}>42 / 816 ≈</span>
          <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>
            <CountUp to={5.1} decimals={1} delay={t(110.7)} duration={24} suffix="%" />
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Tokens written in the same stretch of time, one lane per rule. */
const TokenLane: React.FC<{
  label: string;
  sub: string;
  startAt: number;
  every: number;
  accent: string;
  max: number;
}> = ({ label, sub, startAt, every, accent, max }) => {
  const frame = useCurrentFrame();
  const elapsed = Math.max(0, frame - startAt);
  const done = Math.min(max, Math.floor(elapsed / every));
  const reading = frame >= startAt && done < max ? (elapsed % every) / every : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
      <div style={{ width: 330, display: "flex", flexDirection: "column", gap: 6 }}>
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{label}</span>
        <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.gray }}>{sub}</span>
      </div>
      <div style={{ width: 1160, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ height: 56, display: "flex", gap: 8, alignItems: "center" }}>
          {Array.from({ length: done }, (_, i) => (
            <div
              key={i}
              style={{
                width: 48,
                height: 48,
                borderRadius: 10,
                background: `${accent}cc`,
                border: `1px solid ${accent}`,
                boxShadow: i === done - 1 ? glow(accent, 0.8) : "none",
              }}
            />
          ))}
        </div>
        <div style={{ height: 6, borderRadius: 3, background: `${C.gray}22` }}>
          <div style={{ height: "100%", width: `${reading * 100}%`, borderRadius: 3, background: accent }} />
        </div>
      </div>
      <div style={{ width: 90, fontFamily: F.display, fontSize: 56, color: accent, textAlign: "right" }}>{done}</div>
    </div>
  );
};

/**
 * Flip the rule: the same 816 cells, but every one of them lit for every
 * token. Then the cost of that, counted in tokens written over the same few
 * seconds — the per-token read is ~19× larger, so is the wait.
 */
export const DenseCrawl: SceneComponent = ({ start }) => {
  const t = rel(start);
  const race = t(118.4);
  const every = 12;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div style={{ display: "flex", gap: 120, alignItems: "flex-start" }}>
        <Reveal delay={t(114.3)}>
          <ParamField
            cells={816}
            cols={34}
            cell={9}
            gap={3}
            active={42}
            routeAt={t(114.6)}
            rerouteEvery={every}
            revealOver={12}
            label="Sparse"
            sub="42B per token"
            delay={t(114.3)}
            seed="crawl-a"
          />
        </Reveal>
        <Reveal delay={t(116.73)}>
          <ParamField
            cells={816}
            cols={34}
            cell={9}
            gap={3}
            denseAt={t(117.0)}
            denseOver={24}
            denseColor={C.qwen}
            revealOver={12}
            label="Dense"
            sub="816B per token"
            delay={t(116.73)}
            seed="crawl-b"
          />
        </Reveal>
      </div>

      <Reveal delay={t(118.0)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <TokenLane label="Sparse" sub="tokens written" startAt={race} every={every} accent={C.neon} max={20} />
          <TokenLane label="Dense" sub="tokens written" startAt={race} every={Math.round(every * 19.4)} accent={C.qwen} max={20} />
        </div>
      </Reveal>

      <div style={{ display: "flex", gap: 30, height: 70 }}>
        <Reveal delay={t(126.77)}>
          <div style={{ padding: "16px 30px", borderRadius: 14, border: `1px solid ${C.teal}`, fontFamily: F.bold, fontSize: 34, color: C.white }}>
            knowledge · <span style={{ color: C.teal }}>816B</span>
          </div>
        </Reveal>
        <Reveal delay={t(128.4)}>
          <div style={{ padding: "16px 30px", borderRadius: 14, border: `1px solid ${C.neon}`, boxShadow: glow(C.neon, 0.5), fontFamily: F.bold, fontSize: 34, color: C.white }}>
            cost per token · <span style={{ color: C.neon }}>42B</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** The bill that does not shrink, and the question the next act answers. */
export const WhereToPut: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const arrow = interpolate(frame, [t(134.4), t(135.4)], [0, 1], { ...clamp, easing: EASE });
  const q = interpolate(frame % 40, [0, 20, 40], [0.6, 1, 0.6], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Reveal delay={t(131.7)}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "18px 34px",
            borderRadius: 999,
            border: `1px solid ${C.teal}`,
            background: `${C.panel}cc`,
          }}
        >
          <Icon name="lock" size={40} color={C.teal} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
            Memory · <span style={{ color: C.teal }}>816B</span>, always
          </span>
        </div>
      </Reveal>

      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <ParamField cells={816} cols={34} cell={11} gap={3} denseAt={t(131.9)} denseOver={16} denseColor={C.teal} revealOver={12} delay={t(131.8)} label="816B weights" seed="where" />
        <svg width={220} height={40} style={{ overflow: "visible", marginBottom: 60 }}>
          <line x1={0} y1={20} x2={190 * arrow} y2={20} stroke={C.neon} strokeWidth={4} />
          {arrow > 0.95 ? <path d="M 186 6 L 214 20 L 186 34 Z" fill={C.neon} /> : null}
        </svg>
        <Reveal delay={t(135.2)}>
          <div
            style={{
              width: 420,
              height: 330,
              marginBottom: 60,
              borderRadius: 22,
              border: `3px dashed ${C.neon}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.display,
              fontSize: 200,
              color: C.neon,
              textShadow: textGlow(C.neon, q),
            }}
          >
            ?
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
