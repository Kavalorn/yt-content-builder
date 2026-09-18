import React from "react";
import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Mono } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { STAGES } from "../components/stages";
import { Struck } from "../components/Struck";
import { ToolMark } from "../components/ToolMark";
import { type ToolKey } from "../components/tools";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/** The offer, and the permission to accept it. */
export const TheyWillDecideForYou: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(917.74)} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 66,
            color: C.qwen,
            textShadow: textGlow(C.qwen, 0.9),
            textAlign: "center",
            maxWidth: 1400,
            lineHeight: 1.2,
          }}
        >
          platforms that make the decision for you
        </div>
      </Reveal>

      <div style={{ height: 46 }} />

      <Reveal delay={r(921.46)} y={14}>
        <Mono size={26} color={C.gray} style={{ letterSpacing: 4 }}>
          NO SHAME IN LETTING THEM
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

const Platform: React.FC<{
  tool: ToolKey;
  vendor: string;
  covers: { t: string; at: number }[];
  delay: number;
}> = ({ tool, vendor, covers, delay }) => (
  <Reveal delay={delay} y={20}>
    <div
      style={{
        width: 480,
        minHeight: 470,
        padding: 34,
        borderRadius: 20,
        border: `1px solid ${C.qwen}88`,
        background: `${C.qwen}0D`,
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}
    >
      <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.qwen }}>
        {vendor}
      </div>
      <ToolMark tool={tool} delay={delay + 4} size={40} role={null} />
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 6 }}>
        {covers.map((c) => (
          <Reveal key={c.t} delay={c.at} y={8}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Icon name="check" size={20} color={C.qwen} strokeWidth={2} />
              <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray }}>{c.t}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </Reveal>
);

/** Three platforms, three lists, one shape. */
export const ThreePlatforms: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 28, alignItems: "flex-start" }}>
        <Platform
          tool="vertex"
          vendor="GOOGLE CLOUD"
          delay={r(923.2)}
          covers={[
            { t: "data", at: r(925.6) },
            { t: "training", at: r(926.58) },
            { t: "experiment metadata", at: r(927.28) },
            { t: "registry", at: r(929.06) },
            { t: "serving", at: r(929.84) },
          ]}
        />
        <Platform
          tool="sagemaker"
          vendor="AWS"
          delay={r(932.5)}
          covers={[
            { t: "training", at: r(934.42) },
            { t: "experiment tracking", at: r(935.08) },
            { t: "model registry", at: r(936.36) },
            { t: "deployment", at: r(937.34) },
            { t: "monitoring", at: r(938.16) },
          ]}
        />
        <Platform
          tool="azureml"
          vendor="MICROSOFT"
          delay={r(944.26)}
          covers={[{ t: "the same promise, different branding", at: r(947.62) }]}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Why it is a good pitch: three conditions that are usually already true. */
export const TheGoodPitch: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(950.04)} accent={C.qwen}>
        A good pitch
      </Kicker>

      <div style={{ height: 54 }} />

      <div style={{ display: "flex", flexDirection: "column", gap: 18, width: 1100 }}>
        {[
          { t: "your data already lives there", at: 953.8, icon: "database" as const },
          { t: "your identity and permissions are already there", at: 955.96, icon: "lock" as const },
          { t: "your bill already goes there", at: 958.6, icon: "dollar" as const },
        ].map((c) => (
          <Reveal key={c.t} delay={r(c.at)} y={14}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "22px 30px",
                borderRadius: 14,
                border: `1px solid ${C.qwen}66`,
                background: `${C.qwen}0D`,
              }}
            >
              <Icon name={c.icon} size={30} color={C.qwen} />
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>{c.t}</div>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 54 }} />

      <Reveal delay={r(963.56)} y={16}>
        <div
          style={{
            padding: "22px 46px",
            borderRadius: 999,
            border: `1px solid ${C.qwen}`,
            background: `${C.qwen}14`,
            boxShadow: glow(C.qwen, 0.7),
            fontFamily: F.bold,
            fontSize: 36,
            color: C.qwen,
          }}
        >
          a whole category of plumbing, deleted
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The two arguments you stop having. */
export const NoPlumbing: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 40 }}>
        {[
          { t: "credentials brokered between five services", at: 967.4 },
          { t: "arguments about where artifacts live", at: 970.34 },
        ].map((c, i) => (
          <Struck key={c.t} at={r([968.82, 971.36][i])} color={C.qwen} to={0.3}>
            <Reveal delay={r(c.at)} y={18}>
              <div
                style={{
                  width: 560,
                  minHeight: 180,
                  padding: 34,
                  borderRadius: 18,
                  border: `1px solid ${C.gray}44`,
                  background: `${C.panel}77`,
                  display: "flex",
                  alignItems: "center",
                  fontFamily: F.regular,
                  fontSize: 32,
                  color: C.gray,
                  lineHeight: 1.25,
                }}
              >
                {c.t}
              </div>
            </Reveal>
          </Struck>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The bill, counted on the rail from act 3.
 *
 * "It is six, one per stage" is a sentence about an object the viewer already
 * knows, so the scene does not build a new diagram — it lights all six markers
 * on the same rail and puts a format and a metadata model under each. Six
 * migrations is only a frightening number if you can see the six.
 */
export const AHomeAddress: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(976.52)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "20px 40px",
            borderRadius: 14,
            border: `1px solid ${C.qwen}aa`,
            background: `${C.qwen}12`,
            fontFamily: F.bold,
            fontSize: 40,
            color: C.qwen,
          }}
        >
          <Icon name="globe" size={32} color={C.qwen} />
          your lifecycle has a home address
        </div>
      </Reveal>

      <div style={{ height: 66 }} />

      <StageRail
        stages={STAGES}
        delay={r(981.22)}
        stagger={3}
        accent={C.qwen}
        width={1560}
      />

      <div style={{ height: 42 }} />

      <div style={{ display: "flex", gap: 16 }}>
        {STAGES.map((s, i) => (
          <Reveal key={s.label} delay={r(983.44 + i * 0.11)} y={12}>
            <div
              style={{
                width: 236,
                padding: "16px 0",
                borderRadius: 10,
                textAlign: "center",
                border: `1px solid ${C.qwen}44`,
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: 1,
                color: C.gray,
                lineHeight: 1.5,
              }}
            >
              own file format
              <br />
              own metadata model
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={r(981.68)} y={12} style={{ marginTop: 34 }}>
        <Mono size={26} color={C.qwen} style={{ letterSpacing: 4 }}>
          SIX MIGRATIONS, NOT ONE
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The only distinction that matters about any of it. */
export const OnPurpose: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 60, alignItems: "center" }}>
        <Reveal delay={r(988.04)} y={20}>
          <div
            style={{
              width: 560,
              padding: 40,
              borderRadius: 20,
              border: `1px solid ${C.neon}aa`,
              background: `${C.neon}12`,
              boxShadow: glow(C.neon, 0.5),
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 44,
              color: C.neon,
            }}
          >
            a decision
          </div>
        </Reveal>

        <div style={{ fontFamily: F.bold, fontSize: 40, color: `${C.gray}66` }}>not</div>

        <Reveal delay={r(990.26)} y={20}>
          <div
            style={{
              width: 560,
              padding: 40,
              borderRadius: 20,
              border: `1px dashed ${C.gray}44`,
              textAlign: "center",
              fontFamily: F.regular,
              fontSize: 36,
              color: C.gray,
              lineHeight: 1.25,
            }}
          >
            nine months of choosing whatever was closest
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
