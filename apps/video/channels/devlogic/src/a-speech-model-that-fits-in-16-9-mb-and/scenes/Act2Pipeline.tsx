import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BlockColumn } from "../../shared/DepthSelect";
import { GroupMap } from "../../shared/GroupMap";
import { Icon } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { Spectrogram } from "../../shared/Spectrogram";
import { StrideStack } from "../../shared/StrideStack";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { BiAttention } from "../components/BiAttention";
import { LANGUAGES, WHISTLE } from "../components/palette";
import { Pill } from "../components/Pill";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Sound becoming the model's input, in the order the front end does it: the
 * raw signal and its format, then the signal cut into 10 ms frames, each
 * frame turned into a column of mel bins, and finally the band the model
 * keeps — the rest of the spectrum dims on the line that discards it.
 */
export const AudioIn: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const waveP = interpolate(frame, [r(65.3), r(65.9)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <div style={{ opacity: waveP, translate: `0px ${(1 - waveP) * 16}px` }}>
          <Waveform width={1000} height={140} bars={80} color={WHISTLE} seed="front-end" amplitude={0.85} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, width: 300 }}>
          <Pill icon="mic" delay={r(69.2)} size={30}>
            16 kHz
          </Pill>
          <Pill icon="ear" delay={r(70.3)} size={30}>
            mono
          </Pill>
          <Pill icon="clock" delay={r(71.4)} size={30}>
            ≤ 30 s / pass
          </Pill>
        </div>
      </div>

      <div style={{ height: 120 }} />

      <Spectrogram
        width={1180}
        height={400}
        frames={72}
        bins={40}
        delay={r(73.91)}
        sweepAt={r(74.0)}
        sweepOver={45}
        focus={14}
        focusAt={r(75.4)}
        focusLabel="1 frame = 10 ms"
        binsLabel="80 log-mel bins"
        binsAt={r(77.4)}
        band={[0.12, 0.68]}
        bandAt={r(80.2)}
        bandLabels={["250 Hz", "3500 Hz"]}
        seed={2}
        style={{ marginLeft: 120 }}
      />
    </AbsoluteFill>
  );
};

/**
 * Thirty seconds of audio, four times: every row spans the same width
 * because it is the same audio, and the count is halved on each spoken
 * number. The time one step covers is the column on the right.
 */
export const Halving: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={r(86.8)}>Convolutional stem</Kicker>
      <div style={{ height: 50 }} />
      <StrideStack
        width={1160}
        rowHeight={70}
        countWidth={230}
        subWidth={190}
        spanLabel="30 s of audio"
        stages={[
          { count: 3000, sub: "10 ms", at: r(84.3) },
          { count: 1500, sub: "20 ms", at: r(91.63) },
          { count: 750, sub: "40 ms", at: r(92.73) },
          { count: 375, sub: "80 ms", at: r(93.47) },
        ]}
      />
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", gap: 30 }}>
        <Pill icon="clock" delay={r(95.3)} size={34}>
          1 frame / 80 ms
        </Pill>
        <Pill icon="bolt" delay={r(99.6)} size={34} solid>
          8× fewer steps
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The encoder as its eight blocks, with the one fact worth a tag (they are
 * the same blocks as the team's text model), then what its attention is
 * allowed to see: everything, in both directions.
 */
export const Encoder: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 130 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
          <BlockColumn
            label="Encoder"
            sub="attention blocks"
            blocks={8}
            blockWidth={300}
            blockHeight={44}
            blockText="attn"
            accent={WHISTLE}
            delay={r(103.5)}
            stagger={3}
          />
          <Pill icon="link" delay={r(106.3)} size={28}>
            same blocks as Needle
          </Pill>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Kicker delay={r(109.2)}>Looks both ways</Kicker>
          <BiAttention query={3} target={12} fanAt={r(109.4)} linkAt={r(112.4)} delay={r(103.8)} width={1060} height={460} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The decoder's shape and the reason it stays small: eight query heads wired
 * in groups onto two key-value heads.
 */
export const Decoder: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
        <BlockColumn
          label="Decoder"
          sub="width 512"
          blocks={8}
          blockWidth={300}
          blockHeight={44}
          blockText="attn"
          accent={WHISTLE}
          delay={r(116.4)}
          stagger={3}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <Kicker delay={r(119.0)}>Grouped-query attention</Kicker>
          <GroupMap
            sources={8}
            targets={2}
            sourceLabel="query heads"
            targetLabel="key-value heads"
            width={1040}
            height={380}
            delay={r(119.2)}
            note="KV cache ÷ 4"
            noteAt={r(122.6)}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The vocabulary as its size, the seven language tokens as the only bright
 * cells in it, then the consequence: no language classifier on the side,
 * just a first token that happens to be a language.
 */
export const Vocabulary: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [r(134.6), r(135.2)], [0, 1], { ...clamp, easing: EASE });
  const boxP = interpolate(frame, [r(133.4), r(133.9)], [0, 1], { ...clamp, easing: EASE });
  const words = ["guten", "Morgen", "zusammen"];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(133.25)}>
        <Kicker delay={r(124.4)}>Vocabulary</Kicker>
        <div style={{ height: 40 }} />
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <UnitGrid
            cols={64}
            rows={32}
            cell={13}
            gap={3}
            label="8,192"
            sub="text pieces"
            unit="1 cell = 4 pieces"
            accent={C.teal}
            delay={r(127.6)}
            litOver={30}
          />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 90,
                color: C.white,
                textShadow: textGlow(WHISTLE, 0.7),
                opacity: interpolate(frame, [r(129.6), r(130.0)], [0, 1], clamp),
              }}
            >
              + 7
            </div>
            {LANGUAGES.map((l, i) => (
              <Pill key={l} delay={r(130.2) + i * 3} size={28} solid style={{ width: 150, justifyContent: "center" }}>
                {l}
              </Pill>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={r(133.2)} to={r(140.22)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 90 }}>
          {/* The bolt-on that is not there. */}
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "26px 44px",
              borderRadius: 16,
              border: `2px dashed ${C.gray}88`,
              opacity: boxP * (1 - strike * 0.55),
              translate: `0px ${(1 - boxP) * 16}px`,
            }}
          >
            <Icon name="globe" size={52} color={C.gray} />
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.gray }}>Language ID model</span>
            <div
              style={{
                position: "absolute",
                left: -20,
                right: -20,
                top: "50%",
                height: 5,
                borderRadius: 3,
                background: C.danger,
                transformOrigin: "left center",
                scale: `${strike} 1`,
                boxShadow: glow(C.danger, 0.5),
              }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <div style={{ opacity: interpolate(frame, [r(136.8), r(137.2)], [0, 1], clamp) }}>
              <Waveform width={260} height={90} bars={22} color={WHISTLE} seed="lang" amplitude={0.8} />
            </div>
            <svg width={60} height={30} viewBox="0 0 60 30" style={{ opacity: interpolate(frame, [r(137.0), r(137.4)], [0, 1], clamp) }}>
              <path d="M2 15 H50 M38 4 L54 15 L38 26" stroke={C.gray} strokeWidth={3} fill="none" />
            </svg>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
              <Pill delay={r(137.4)} size={44} solid>
                DE
              </Pill>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 20,
                  color: WHISTLE,
                  letterSpacing: 2,
                  opacity: interpolate(frame, [r(137.9), r(138.3)], [0, 1], clamp),
                }}
              >
                TOKEN 1
              </div>
            </div>
            {words.map((w, i) => (
              <Pill key={w} delay={r(138.0) + i * 7} size={44} accent={C.gray} style={{ marginTop: -40 }}>
                {w}
              </Pill>
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
