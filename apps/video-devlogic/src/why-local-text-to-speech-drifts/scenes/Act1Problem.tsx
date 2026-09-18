import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Reveal } from "../../shared/Reveal";
import { Waveform } from "../../shared/Waveform";
import { Kicker, Title, Sub, Highlight } from "../../shared/Type";
import { C, EASE, F } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/**
 * Scene 1: The symptom (0–12.3s)
 * Visual: Voice waveform degrading over time, showing identical→broken progression.
 * "Local text to speech sounds identical for the first ten seconds, then something
 * breaks. The voice flattens, the accent disappears, the emotion leaks out. By
 * minute three, you're listening to a different person."
 */
export const Symptom: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  // Then begins to degrade at the "breaks" word (~4.5s)
  const degradation = interpolate(frame, [r(4.5), r(7.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const colorShift = interpolate(degradation, [0, 1], [0, 120]); // Hue shift

  // Text appears after waveforms establish
  const textEnter = interpolate(frame, [r(8), r(9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={off(0.2)}>
        <Kicker delay={0}>Voice drift</Kicker>
        <Title delay={off(0.8)}>Identical for ten seconds</Title>

        <div style={{ height: 80 }} />

        {/* Three waveforms showing degradation */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-around",
            gap: 60,
            marginBottom: 60,
          }}
        >
          {/* Fresh sample */}
          <div style={{ textAlign: "center" }}>
            <Waveform
              bars={12}
              width={140}
              height={80}
              color={C.neon}
              seed="sample-1"
              speed={0.5}
            />
            <Sub delay={off(1.5)} style={{ marginTop: 20, opacity: 0.7 }}>
              0–10s
            </Sub>
          </div>

          {/* Mid-degradation */}
          <div style={{ textAlign: "center", opacity: 0.6 + degradation * 0.2 }}>
            <Waveform
              bars={12}
              width={140}
              height={80}
              color={`hsl(${180 + colorShift * 0.5}, 100%, 50%)`}
              seed="sample-2"
              speed={0.4}
            />
            <Sub delay={off(2.5)} style={{ marginTop: 20, opacity: 0.5 }}>
              30–60s
            </Sub>
          </div>

          {/* Fully degraded */}
          <div style={{ textAlign: "center", opacity: 0.3 + degradation * 0.3 }}>
            <Waveform
              bars={12}
              width={140}
              height={80}
              color={`hsl(${180 + colorShift}, 100%, 40%)`}
              seed="sample-3"
              speed={0.2}
            />
            <Sub delay={off(3.5)} style={{ marginTop: 20, opacity: 0.4 }}>
              3 minutes
            </Sub>
          </div>
        </div>

        <div style={{ height: 40 }} />

        {/* Result text */}
        {textEnter > 0 && (
          <div
            style={{
              opacity: textEnter,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 32,
              color: C.white,
              lineHeight: 1.4,
            }}
          >
            You're listening to <Highlight>a different person</Highlight>
          </div>
        )}
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * Scene 2: Why it happens (12.3–31.42s)
 * Visual: Chunk-based processing diagram, showing context reset at boundaries.
 * "This is voice drift, and it happens because most local TTS engines process
 * audio in chunks, like subtitles - each sentence gets its own little container,
 * its own fresh state. The model has no memory of what came before. No continuity.
 * So you get a voice that resets and reinvents itself on every boundary. Some
 * vendors claim they fixed this by feeding context forward between chunks, but
 * that only works if the model actually saw those chunks during training. Most didn't."
 */
export const WhyItHappens: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  const titleEnter = interpolate(frame, [r(0), r(1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Chunks appear one at a time
  const chunk1 = interpolate(frame, [r(3), r(3.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const chunk2 = interpolate(frame, [r(5), r(5.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const chunk3 = interpolate(frame, [r(7), r(7.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Reset visual appears at "resets and reinvents"
  const resetVis = interpolate(frame, [r(14), r(15.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Context warning appears at "fed context forward"
  const contextWarning = interpolate(frame, [r(19), r(20.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={off(0.2)}>
        {titleEnter > 0 && (
          <Title
            delay={0}
            style={{
              opacity: titleEnter,
              marginBottom: 80,
            }}
          >
            Processed in chunks
          </Title>
        )}

        {/* Chunk visualization */}
        <div
          style={{
            display: "flex",
            gap: 30,
            justifyContent: "center",
            marginBottom: 60,
          }}
        >
          {/* Chunk 1 */}
          {chunk1 > 0 && (
            <div
              style={{
                padding: "20px 30px",
                borderRadius: 8,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}11`,
                opacity: chunk1,
                transform: `scaleY(${chunk1})`,
                transformOrigin: "top",
                minWidth: 140,
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 14,
                  color: C.gray,
                  marginBottom: 8,
                }}
              >
                Sentence 1
              </div>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 18,
                  color: C.white,
                }}
              >
                "Local text..."
              </div>
            </div>
          )}

          {/* Chunk 2 */}
          {chunk2 > 0 && (
            <div
              style={{
                padding: "20px 30px",
                borderRadius: 8,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}11`,
                opacity: chunk2,
                transform: `scaleY(${chunk2})`,
                transformOrigin: "top",
                minWidth: 140,
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 14,
                  color: C.gray,
                  marginBottom: 8,
                }}
              >
                Sentence 2
              </div>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 18,
                  color: C.white,
                }}
              >
                "to speech..."
              </div>
            </div>
          )}

          {/* Chunk 3 */}
          {chunk3 > 0 && (
            <div
              style={{
                padding: "20px 30px",
                borderRadius: 8,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}11`,
                opacity: chunk3,
                transform: `scaleY(${chunk3})`,
                transformOrigin: "top",
                minWidth: 140,
              }}
            >
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 14,
                  color: C.gray,
                  marginBottom: 8,
                }}
              >
                Sentence 3
              </div>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 18,
                  color: C.white,
                }}
              >
                "sounds..."
              </div>
            </div>
          )}
        </div>

        <div style={{ height: 60 }} />

        {/* Reset concept */}
        {resetVis > 0 && (
          <div
            style={{
              opacity: resetVis,
              padding: "30px 40px",
              borderRadius: 8,
              background: `${C.qwen}22`,
              border: `2px dashed ${C.qwen}`,
              textAlign: "center",
              marginBottom: 40,
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 28,
                color: C.white,
                marginBottom: 8,
              }}
            >
              Fresh state
            </div>
            <Sub delay={0} style={{ opacity: 0.7 }}>
              No memory of what came before
            </Sub>
          </div>
        )}

        {/* Context forward warning */}
        {contextWarning > 0 && (
          <div
            style={{
              opacity: contextWarning,
              padding: "20px 30px",
              borderRadius: 8,
              background: `${C.danger}22`,
              border: `2px dashed ${C.danger}`,
              textAlign: "center",
            }}
          >
            <Sub delay={0} style={{ color: C.danger }}>
              Context forwarding only works if model saw it during training
            </Sub>
          </div>
        )}
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * Scene 3: Training limitations (31.42–53.26s)
 * Visual: Training data types showing short-form bias, then long-form gap.
 * "Most didn't. They learned to predict the next sound in isolation. If you're
 * hitting drift after ten minutes, your TTS was trained on short reads - podcasts,
 * audiobooks, sentences. Long-form synthesis just wasn't the intended use case."
 */
export const TrainingLimitations: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  const headerEnter = interpolate(frame, [r(0), r(1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Training data categories appear
  const podcastAppear = interpolate(frame, [r(5), r(5.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const audiobookAppear = interpolate(frame, [r(8), r(8.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const sentenceAppear = interpolate(frame, [r(11), r(11.8)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Gap visualization
  const gapAppear = interpolate(frame, [r(16), r(17.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={off(0.2)}>
        {headerEnter > 0 && (
          <Title
            delay={0}
            style={{
              opacity: headerEnter,
              marginBottom: 80,
            }}
          >
            Trained on short reads
          </Title>
        )}

        {/* Training data categories */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 30,
            marginBottom: 80,
            maxWidth: 1200,
          }}
        >
          {/* Podcasts */}
          {podcastAppear > 0 && (
            <div
              style={{
                padding: "30px",
                borderRadius: 8,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}11`,
                opacity: podcastAppear,
                transform: `scaleY(${podcastAppear})`,
                transformOrigin: "top",
              }}
            >
              <div
                style={{
                  fontSize: 40,
                  marginBottom: 16,
                }}
              >
                🎙️
              </div>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 24,
                  color: C.white,
                  marginBottom: 8,
                }}
              >
                Podcasts
              </div>
              <Sub delay={0} style={{ opacity: 0.7 }}>
                minutes
              </Sub>
            </div>
          )}

          {/* Audiobooks */}
          {audiobookAppear > 0 && (
            <div
              style={{
                padding: "30px",
                borderRadius: 8,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}11`,
                opacity: audiobookAppear,
                transform: `scaleY(${audiobookAppear})`,
                transformOrigin: "top",
              }}
            >
              <div
                style={{
                  fontSize: 40,
                  marginBottom: 16,
                }}
              >
                📚
              </div>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 24,
                  color: C.white,
                  marginBottom: 8,
                }}
              >
                Audiobooks
              </div>
              <Sub delay={0} style={{ opacity: 0.7 }}>
                chapters
              </Sub>
            </div>
          )}

          {/* Sentences */}
          {sentenceAppear > 0 && (
            <div
              style={{
                padding: "30px",
                borderRadius: 8,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}11`,
                opacity: sentenceAppear,
                transform: `scaleY(${sentenceAppear})`,
                transformOrigin: "top",
              }}
            >
              <div
                style={{
                  fontSize: 40,
                  marginBottom: 16,
                }}
              >
                ✏️
              </div>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 24,
                  color: C.white,
                  marginBottom: 8,
                }}
              >
                Sentences
              </div>
              <Sub delay={0} style={{ opacity: 0.7 }}>
                seconds
              </Sub>
            </div>
          )}
        </div>

        {/* The gap */}
        {gapAppear > 0 && (
          <div
            style={{
              opacity: gapAppear,
              padding: "40px 50px",
              borderRadius: 8,
              background: `${C.danger}22`,
              border: `2px solid ${C.danger}`,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 32,
                color: C.danger,
                marginBottom: 12,
              }}
            >
              Long-form synthesis
            </div>
            <Sub delay={0} style={{ color: C.danger }}>
              Never was the intended use case
            </Sub>
          </div>
        )}
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * Scene 4: The fix (53.26–66.42s)
 * Visual: Two solutions side by side with their tradeoffs.
 * "The fix isn't elegant. It's either render the whole thing at once - memory
 * permitting - or find a model that was actually trained on long-form content,
 * where continuity was baked in from the start. Subscribe if you're building tools that speak."
 */
export const TheFix: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const r = rel(start);

  const headerEnter = interpolate(frame, [r(0), r(1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Solution 1 appears
  const sol1Appear = interpolate(frame, [r(2.5), r(3.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // Solution 2 appears
  const sol2Appear = interpolate(frame, [r(4.5), r(5.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // CTA appears at "Subscribe"
  const ctaAppear = interpolate(frame, [r(9), r(10.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
      <Reveal delay={off(0.2)}>
        {headerEnter > 0 && (
          <Title
            delay={0}
            style={{
              opacity: headerEnter,
              marginBottom: 80,
            }}
          >
            Two solutions
          </Title>
        )}

        {/* Solutions side by side */}
        <div
          style={{
            display: "flex",
            gap: 50,
            justifyContent: "center",
            marginBottom: 80,
            maxWidth: 1200,
          }}
        >
          {/* Solution 1: Render all at once */}
          {sol1Appear > 0 && (
            <div
              style={{
                flex: 1,
                padding: "40px",
                borderRadius: 8,
                border: `2px solid ${C.qwen}`,
                background: `${C.qwen}11`,
                opacity: sol1Appear,
                transform: `scaleY(${sol1Appear})`,
                transformOrigin: "top",
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 28,
                  color: C.white,
                  marginBottom: 16,
                }}
              >
                Render all at once
              </div>
              <Sub delay={0} style={{ opacity: 0.7, marginBottom: 16 }}>
                ✓ Perfect continuity
              </Sub>
              <Sub delay={0} style={{ color: C.danger }}>
                ✗ Memory intensive
              </Sub>
            </div>
          )}

          {/* Solution 2: Long-form trained model */}
          {sol2Appear > 0 && (
            <div
              style={{
                flex: 1,
                padding: "40px",
                borderRadius: 8,
                border: `2px solid ${C.neon}`,
                background: `${C.neon}11`,
                opacity: sol2Appear,
                transform: `scaleY(${sol2Appear})`,
                transformOrigin: "top",
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 28,
                  color: C.white,
                  marginBottom: 16,
                }}
              >
                Long-form trained model
              </div>
              <Sub delay={0} style={{ opacity: 0.7, marginBottom: 16 }}>
                ✓ Memory efficient
              </Sub>
              <Sub delay={0} style={{ color: C.neon }}>
                ✓ Baked-in continuity
              </Sub>
            </div>
          )}
        </div>

        <div style={{ height: 60 }} />

        {/* CTA */}
        {ctaAppear > 0 && (
          <div
            style={{
              opacity: ctaAppear,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 36,
                color: C.neon,
                marginBottom: 8,
              }}
            >
              Subscribe
            </div>
            <Sub delay={0} style={{ opacity: 0.6 }}>
              if you're building tools that speak
            </Sub>
          </div>
        )}
      </Reveal>
    </AbsoluteFill>
  );
};
