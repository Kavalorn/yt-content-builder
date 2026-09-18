import React from "react";
import { AbsoluteFill } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Struck } from "../components/Struck";
import { ToolMark } from "../components/ToolMark";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/** Same problem, other end of the axis the previous act just drew. */
export const OppositeDirection: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <ToolMark tool="wandb" delay={r(517.44)} size={82} role={null} />

      <div style={{ height: 56 }} />

      {/* the axis from act 5, with the two acts standing on it */}
      <div style={{ width: 1200, position: "relative", height: 96 }}>
        <div
          style={{
            position: "absolute",
            top: 46,
            left: 0,
            width: "100%",
            height: 2,
            background: `linear-gradient(90deg, ${C.neon}88, ${C.qwen}88)`,
          }}
        />
        <div style={{ position: "absolute", left: 0, top: 0 }}>
          <Mono delay={r(519.12)} size={22} color={C.neon} style={{ letterSpacing: 3 }}>
            MLflow
          </Mono>
          <div
            style={{
              marginTop: 14,
              width: 16,
              height: 16,
              borderRadius: "50%",
              background: C.neon,
              boxShadow: glow(C.neon, 0.8),
            }}
          />
        </div>
        <div style={{ position: "absolute", right: 0, top: 0, textAlign: "right" }}>
          <Mono delay={r(520.24)} size={22} color={C.qwen} style={{ letterSpacing: 3 }}>
            Weights &amp; Biases
          </Mono>
          <div
            style={{
              marginTop: 14,
              marginLeft: "auto",
              width: 16,
              height: 16,
              borderRadius: "50%",
              background: C.qwen,
              boxShadow: glow(C.qwen, 0.8),
            }}
          />
        </div>
      </div>

      <div style={{ height: 44 }} />

      <div style={{ display: "flex", gap: 18 }}>
        <Chip delay={r(523.22)} accent={C.qwen} size={30} solid>
          visualization
        </Chip>
        <Chip delay={r(524.28)} accent={C.qwen} size={30} solid>
          collaboration
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** One dashboard, four viewers, no re-derivation. */
export const TheSameStateForFour: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <AppWindow
        title="shared view"
        delay={r(525.64)}
        width={1140}
        height={420}
        accent={C.qwen}
      >
        <div style={{ display: "flex", gap: 26, height: "100%" }}>
          <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 8 }}>
            {[0.4, 0.55, 0.5, 0.72, 0.62, 0.8, 0.71, 0.9, 0.84, 0.95, 0.88, 0.93].map((h, i) => (
              <Reveal key={i} delay={r(526.12 + i * 0.05)} y={10}>
                <div
                  style={{
                    width: 42,
                    height: 250 * h,
                    borderRadius: 4,
                    background: `linear-gradient(180deg, ${C.qwen}77, ${C.qwen}18)`,
                  }}
                />
              </Reveal>
            ))}
          </div>
          <div style={{ width: 300, display: "flex", flexDirection: "column", gap: 12 }}>
            {["run 0412", "run 0413", "run 0414", "run 0415"].map((run, i) => (
              <Reveal key={run} delay={r(528.7 + i * 0.12)} y={8}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    fontFamily: F.mono,
                    fontSize: 21,
                    color: C.gray,
                  }}
                >
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: C.qwen,
                      opacity: 1 - i * 0.2,
                    }}
                  />
                  {run}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </AppWindow>

      <div style={{ height: 40 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Reveal delay={r(531.9)} y={14}>
          <div style={{ display: "flex", gap: 12 }}>
            {[0, 1, 2, 3].map((i) => (
              <Icon key={i} name="users" size={30} color={C.qwen} />
            ))}
          </div>
        </Reveal>
        <Reveal delay={r(532.5)} y={14}>
          <Mono size={24} color={C.qwen} style={{ letterSpacing: 3 }}>
            SAME STATE, SAME LINK
          </Mono>
        </Reveal>
        <Struck at={r(534.56)} color={C.gray} to={0.32}>
          <Reveal delay={r(533.9)} y={14}>
            <Mono size={24} color={C.gray} style={{ letterSpacing: 3 }}>
              ONE PERSON SEARCHING ALONE
            </Mono>
          </Reveal>
        </Struck>
      </div>
    </AbsoluteFill>
  );
};

/** Why the cosmetic thing is not cosmetic: it is a unit of calendar time. */
export const TenMinutesNotASprint: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Struck at={r(537.7)} color={C.gray} to={0.3}>
        <Reveal delay={r(536.18)} y={16}>
          <div style={{ fontFamily: F.bold, fontSize: 62, color: C.gray, letterSpacing: 2 }}>
            cosmetic
          </div>
        </Reveal>
      </Struck>

      <div style={{ height: 70 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <Reveal delay={r(543.3)} y={20}>
          <div
            style={{
              padding: "34px 60px",
              borderRadius: 18,
              border: `1px solid ${C.qwen}`,
              background: `${C.qwen}14`,
              boxShadow: glow(C.qwen, 0.8),
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 76,
                color: C.qwen,
                textShadow: textGlow(C.qwen),
              }}
            >
              10 min
            </div>
            <div
              style={{
                marginTop: 10,
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 3,
                color: C.gray,
              }}
            >
              ARGUMENT SETTLED
            </div>
          </div>
        </Reveal>

        <div style={{ fontFamily: F.bold, fontSize: 44, color: `${C.gray}66` }}>vs</div>

        <Reveal delay={r(544.4)} y={20}>
          <div
            style={{
              padding: "34px 60px",
              borderRadius: 18,
              border: `1px solid ${C.gray}44`,
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 76, color: C.gray }}>a sprint</div>
            <div
              style={{
                marginTop: 10,
                fontFamily: F.mono,
                fontSize: 21,
                letterSpacing: 3,
                color: `${C.gray}88`,
              }}
            >
              SAME ARGUMENT
            </div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const WeaveCard: React.FC<{
  icon: "target" | "chart" | "shield" | "ear";
  title: string;
  sub?: string;
  delay: number;
  subAt?: number;
}> = ({ icon, title, sub, delay, subAt }) => (
  <Reveal delay={delay} y={18}>
    <div
      style={{
        width: 340,
        minHeight: 210,
        padding: 30,
        borderRadius: 18,
        border: `1px solid ${C.qwen}77`,
        background: `${C.qwen}0D`,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <Icon name={icon} size={32} color={C.qwen} />
      <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{title}</div>
      {sub ? (
        <Reveal delay={subAt ?? delay} y={8}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, lineHeight: 1.4 }}>
            {sub}
          </div>
        </Reveal>
      ) : null}
    </div>
  </Reveal>
);

/** The part of the category that did not exist for classic tracking. */
export const Weave: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(549.96)} accent={C.qwen}>
        Weave · for LLM applications
      </Kicker>

      <div style={{ height: 50 }} />

      <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
        <WeaveCard
          icon="target"
          title="Tracing"
          sub="tool calls · retrieval steps · agent hops"
          delay={r(558.96)}
          subAt={r(562.16)}
        />
        <WeaveCard
          icon="chart"
          title="Evaluations"
          sub="scored and repeatable, not a feeling"
          delay={r(565.62)}
          subAt={r(568.18)}
        />
        {/* two slots held open — the narration promised four */}
        {[0, 1].map((i) => (
          <Reveal key={i} delay={r(556.1 + i * 0.1)} y={14}>
            <div
              style={{
                width: 340,
                minHeight: 210,
                borderRadius: 18,
                border: `1px dashed ${C.gray}33`,
              }}
            />
          </Reveal>
        ))}
      </div>

      <Reveal delay={r(555.82)} y={12} style={{ marginTop: 44 }}>
        <Mono size={22} color={C.gray} style={{ letterSpacing: 4 }}>
          FOUR THINGS CLASSIC TRACKING NEVER NEEDED
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The other two, and the one that turns a meeting into a dataset. */
export const GuardrailsAndFeedback: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 26, alignItems: "flex-start" }}>
        <WeaveCard icon="shield" title="Guardrails" delay={r(570.92)} />
        <WeaveCard
          icon="ear"
          title="Human feedback"
          sub="a judgement, captured as data"
          delay={r(571.72)}
          subAt={r(575.4)}
        />
      </div>

      <div style={{ height: 60 }} />

      <Struck at={r(577.1)} color={C.gray} to={0.3}>
        <Reveal delay={r(576.6)} y={16}>
          <div
            style={{
              padding: "20px 44px",
              borderRadius: 14,
              border: `1px dashed ${C.gray}44`,
              fontFamily: F.regular,
              fontSize: 32,
              color: C.gray,
            }}
          >
            evaporating in a review meeting
          </div>
        </Reveal>
      </Struck>
    </AbsoluteFill>
  );
};

/** The shape the whole category has settled into. */
export const TwoProductsOneAccount: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        {[
          { title: "Models", sub: "training runs · versions · promotion", at: 579.84, subAt: 582.5 },
          { title: "Weave", sub: "the language model application", at: 590.14, subAt: 590.64 },
        ].map((b) => (
          <Reveal key={b.title} delay={r(b.at)} y={20}>
            <div
              style={{
                width: 520,
                padding: 40,
                borderRadius: 20,
                border: `1px solid ${C.qwen}aa`,
                background: `${C.qwen}12`,
                boxShadow: glow(C.qwen, 0.4),
                display: "flex",
                flexDirection: "column",
                gap: 18,
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 20,
                  letterSpacing: 3,
                  color: C.qwen,
                }}
              >
                WEIGHTS &amp; BIASES
              </div>
              <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>{b.title}</div>
              <Reveal delay={r(b.subAt)} y={8}>
                <div style={{ fontFamily: F.regular, fontSize: 25, color: C.gray, lineHeight: 1.3 }}>
                  {b.sub}
                </div>
              </Reveal>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 54 }} />

      <Reveal delay={r(592.22)} y={16}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "18px 40px",
            borderRadius: 999,
            border: `1px solid ${C.qwen}88`,
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 3,
            color: C.qwen,
          }}
        >
          <Icon name="fingerprint" size={28} color={C.qwen} />
          ONE ACCOUNT
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
