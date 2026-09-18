import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { BranchFork } from "../../shared/BranchFork";
import { Chip } from "../../shared/Chip";
import { CodeBlock } from "../../shared/CodeBlock";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ToolMark } from "../components/ToolMark";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

const PIECES = ["Client SDK", "Storage backend", "Interface & API"];

/**
 * Three plates that stay in the same three positions for the whole act.
 *
 * Each of the next three scenes fills exactly one of them and leaves the other
 * two as outlines, which is why the act can end by pointing at "the middle
 * one" and have that mean something without a caption.
 */
const Pieces: React.FC<{
  /** How many of the three have been named. */
  done: number;
  /** Which one is the scene's subject. -1 lights none. */
  on: number;
  at: number[];
  size?: number;
}> = ({ done: doneCount, on: onIndex, at, size = 1 }) => (
  <div style={{ display: "flex", gap: 22 }}>
    {PIECES.map((p, i) => {
      const on = i === onIndex;
      const done = i < doneCount && !on;
      const color = on ? C.neon : done ? C.teal : C.gray;
      return (
        <Reveal key={p} delay={at[i]} y={16}>
          <div
            style={{
              width: 400 * size,
              padding: `${26 * size}px ${30 * size}px`,
              borderRadius: 16,
              border:
                on || done ? `1px solid ${color}aa` : `1px dashed ${C.gray}44`,
              background: on ? `${C.neon}14` : done ? `${C.teal}10` : "transparent",
              boxShadow: on ? glow(C.neon, 0.6) : "none",
            }}
          >
            <div style={{ fontFamily: F.mono, fontSize: 18 * size, letterSpacing: 3, color: C.gray }}>
              {String(i + 1).padStart(2, "0")}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: F.bold,
                fontSize: 34 * size,
                color: on || done ? C.white : `${C.gray}55`,
                textShadow: on ? textGlow(C.neon, 0.6) : "none",
              }}
            >
              {on || done ? p : "—"}
            </div>
          </div>
        </Reveal>
      );
    })}
  </div>
);

/** The claim that makes the rest of the film short: they are all the same shape. */
export const SameThreePieces: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const legible = interpolate(frame, [r(365.57), r(366.3)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(359.17)}>Under the surface</Kicker>

      <div style={{ height: 54 }} />

      <Pieces done={0} on={-1} at={[r(362.83), r(362.95), r(363.07)]} />

      <div style={{ height: 84 }} />

      {/* the market, going from noise to something with an order in it */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 190px)", gap: 16 }}>
        {Array.from({ length: 12 }, (_, i) => (
          <Reveal key={i} delay={r(364.25 + i * 0.02)} y={10}>
            <div
              style={{
                height: 58,
                borderRadius: 10,
                background: `${C.panel}88`,
                border: `1px solid ${C.gray}${legible > 0.5 ? "00" : "22"}`,
                boxShadow: legible > 0.5 ? `inset 0 0 0 1px ${C.neon}44` : "none",
              }}
            />
          </Reveal>
        ))}
      </div>

      <Reveal delay={r(365.57)} y={10} style={{ marginTop: 24 }}>
        <Mono size={20} color={C.gray} style={{ letterSpacing: 4 }}>
          THE WHOLE MARKET, ONE SHAPE
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Piece one, and the reason the line count in it matters. */
export const TheClientSdk: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Pieces done={1} on={0} at={[r(367.41), r(367.5), r(367.6)]} size={0.72} />

      <div style={{ height: 56 }} />

      <div style={{ display: "flex", gap: 46, alignItems: "flex-start" }}>
        <div>
          <CodeBlock
            title="train.py"
            delay={r(368.69)}
            markAt={r(371.35)}
            width={680}
            size={24}
            lines={[
              { text: "import tracker" },
              { text: "" },
              { text: "run = tracker.start()" },
              { text: "run.log_params(cfg)", mark: "good" },
              { text: "run.log_metrics(scores)", mark: "good" },
              { text: "run.log_artifact('model.pt')", mark: "good" },
            ]}
          />
          <Reveal delay={r(374.65)} y={10}>
            <div
              style={{
                marginTop: 20,
                display: "inline-block",
                padding: "10px 22px",
                borderRadius: 999,
                border: `1px solid ${C.neon}aa`,
                background: `${C.neon}14`,
                fontFamily: F.mono,
                fontSize: 22,
                color: C.neon,
              }}
            >
              + 4 lines
            </div>
          </Reveal>
        </div>

        {/* the alternative: a notebook you cannot tell is incomplete */}
        <Reveal delay={r(377.85)} y={18}>
          <div
            style={{
              width: 620,
              padding: 32,
              borderRadius: 18,
              background: `${C.panel}aa`,
              border: `1px solid ${C.danger}44`,
              borderLeft: `4px solid ${C.danger}`,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            {[
              { id: "run 0412", hole: false },
              { id: "run 0413", hole: true },
              { id: "run 0414", hole: false },
              { id: "run 0415", hole: true },
              { id: "run 0416", hole: false },
            ].map((row, i) => (
              <Reveal key={row.id} delay={r(378.71 + i * 0.14)} y={8}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 20,
                    fontFamily: F.mono,
                    fontSize: 24,
                    color: row.hole ? `${C.danger}` : C.gray,
                  }}
                >
                  <span style={{ width: 180 }}>{row.id}</span>
                  <span>{row.hole ? "· · · · · · · ·" : "params metrics files"}</span>
                </div>
              </Reveal>
            ))}

            <Reveal delay={r(383.63)} y={10}>
              <div
                style={{
                  marginTop: 12,
                  fontFamily: F.bold,
                  fontSize: 30,
                  color: C.danger,
                  textShadow: textGlow(C.danger, 0.6),
                }}
              >
                and you will trust it
              </div>
            </Reveal>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Piece two. Two kinds of thing, two places they go. */
export const TheStorageBackend: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Pieces done={2} on={1} at={[r(385.3), r(385.39), r(385.5)]} size={0.72} />

      <div style={{ height: 80 }} />

      <div style={{ display: "flex", gap: 60 }}>
        {[
          { icon: "database" as const, title: "the numbers", sub: "a database", at: 388.31 },
          { icon: "server" as const, title: "the large artifacts", sub: "wherever those live", at: 389.81 },
        ].map((b) => (
          <Reveal key={b.title} delay={r(b.at)} y={20}>
            <div
              style={{
                width: 520,
                padding: 40,
                borderRadius: 20,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}0D`,
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              <Icon name={b.icon} size={44} color={C.neon} />
              <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{b.title}</div>
              <div style={{ fontFamily: F.mono, fontSize: 23, color: C.gray, letterSpacing: 1 }}>
                {b.sub}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Piece three, and the half of it nobody puts on a screenshot. */
export const TheInterfaceAndApi: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Pieces done={3} on={2} at={[r(393.15), r(393.2), r(393.25)]} size={0.72} />

      <div style={{ height: 50 }} />

      <div style={{ display: "flex", gap: 44, alignItems: "flex-start" }}>
        <AppWindow title="runs" delay={r(393.71)} width={660} height={330} accent={C.neon}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 8 }}>
            <div style={{ display: "flex", gap: 12 }}>
              <Chip delay={r(395.97)} accent={C.neon} size={20}>
                search
              </Chip>
              <Chip delay={r(396.45)} accent={C.neon} size={20}>
                compare
              </Chip>
              <Chip delay={r(397.11)} accent={C.neon} size={20}>
                analyze
              </Chip>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 170 }}>
              {[0.5, 0.72, 0.63, 0.85, 0.58, 0.9, 0.7, 0.66, 0.8, 0.55].map((h, i) => (
                <Reveal key={i} delay={r(394.2 + i * 0.04)} y={10}>
                  <div
                    style={{
                      width: 44,
                      height: 170 * h,
                      borderRadius: 4,
                      background: `linear-gradient(180deg, ${C.neon}66, ${C.neon}18)`,
                    }}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </AppWindow>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <Reveal delay={r(399.43)} y={18}>
            <div
              style={{
                padding: "24px 30px",
                borderRadius: 16,
                border: `1px solid ${C.neon}aa`,
                background: `${C.bgDeep}cc`,
                fontFamily: F.mono,
                fontSize: 24,
                color: C.neon,
                letterSpacing: 1,
              }}
            >
              GET /api/runs?metric=f1&amp;split=val
            </div>
          </Reveal>

          <Reveal delay={r(404.15)} y={18}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "24px 30px",
                borderRadius: 16,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}0D`,
              }}
            >
              <Icon name="download" size={30} color={C.neon} />
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>
                a report, not a page
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The one decision the whole film hangs on, drawn as an undecided fork.
 *
 * `BranchFork` with `active={null}` is exact here: the narration says out loud
 * that neither answer is wrong, so drawing a chosen branch — or drawing one of
 * them greyed — would contradict the sentence being spoken over it. Both stay
 * dashed. What the scene does assert is the *cost* on each side, and that pair
 * of costs is the entire reason the colours exist.
 */
export const WhereDoesItLive: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Pieces done={3} on={1} at={[r(407.43), r(407.43), r(407.43)]} size={0.55} />

      <div style={{ height: 46 }} />

      <BranchFork
        delay={r(414.11)}
        trunk={{ label: "The storage backend", sub: "piece 02", accent: C.gray }}
        branches={[
          {
            label: "Your infrastructure",
            sub: "you own the operational burden — and you keep your data",
            accent: C.neon,
          },
          {
            label: "Somebody else's",
            sub: "polished on day one — and your metadata leaves the building",
            accent: C.qwen,
          },
        ]}
        active={null}
        width={1460}
        height={420}
        nodeWidth={480}
      />
    </AbsoluteFill>
  );
};

const YOURS = ["mlflow", "dvc", "aim", "clearml", "kubeflow"] as const;
const THEIRS = ["wandb", "neptune", "vertex", "sagemaker", "azureml"] as const;

/**
 * The reveal: the colours act 1 has been wearing for seven minutes were this
 * split all along.
 *
 * Which half disappears depends on which side the viewer is already on, and
 * the film has no way of knowing — so it dims one column, then the other. Two
 * discrete states, held long enough to read, because the sentence is
 * conditional and a single dimmed column would answer a question nobody asked.
 */
export const HalfTheListDisappears: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const dimRight = interpolate(frame, [r(433.75), r(434.1), r(435.5), r(435.85)], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const dimLeft = interpolate(frame, [r(435.5), r(435.85)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(427.73)} y={12}>
        <Mono size={24} color={C.gray} style={{ letterSpacing: 4 }}>
          NEITHER ANSWER IS WRONG
        </Mono>
      </Reveal>

      <div style={{ height: 56 }} />

      <div style={{ display: "flex", gap: 90, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, opacity: 1 - dimLeft * 0.85 }}>
          <Mono delay={r(429.29)} size={21} color={C.neon} style={{ letterSpacing: 4 }}>
            RUNS ON YOUR INFRASTRUCTURE
          </Mono>
          {YOURS.map((t, i) => (
            <ToolMark key={t} tool={t} delay={r(429.63 + i * 0.13)} size={34} role={null} width={430} />
          ))}
        </div>

        <div style={{ width: 1, alignSelf: "stretch", background: `${C.gray}33` }} />

        <div style={{ display: "flex", flexDirection: "column", gap: 14, opacity: 1 - dimRight * 0.85 }}>
          <Mono delay={r(429.29)} size={21} color={C.qwen} style={{ letterSpacing: 4 }}>
            RUNS ON SOMEBODY ELSE&rsquo;S
          </Mono>
          {THEIRS.map((t, i) => (
            <ToolMark key={t} tool={t} delay={r(429.63 + i * 0.13)} size={34} role={null} width={430} />
          ))}
        </div>
      </div>

      <Reveal delay={r(433.75)} y={12} style={{ marginTop: 40 }}>
        <Mono size={23} color={C.white} style={{ letterSpacing: 3 }}>
          pick a side and half the list is already gone
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};
