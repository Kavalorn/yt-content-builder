# Voxtral 3 Beats Whisper and Scribe v2 in…

- Composition id: `Voxtral3BeatsWhisperAndScribeV2In`
- 1920×1080, 30 fps
- Voice-over: 366.16 s, + 7 s outro → 373.16 s total
- Voice: `public/audio/voxtral-3-beats-whisper-and-scribe-v2-in-voice.wav`
- Music bed: `public/audio/voxtral-3-beats-whisper-and-scribe-v2-in-bed.mp3` at `volume={0.1}`
- Logos: `public/resources/yt-video-64/logos/` — mistralai, googlegemini, google, microsoft (always plated). Use `components/marks.tsx`, which binds `Logo` to this folder. ElevenLabs, OpenAI, Pyannote and Alibaba have no file: `InitialMark` puts a plain initial in a ring where a logo would stand.
- Timeline: `timeline.ts`. Scene boundaries sit on sentence starts; act boundaries are the audio chunk boundaries. Every timestamp inside a scene is absolute voice-over time passed through `rel(start)`.

## Acts

| Act | Span | Scenes |
| --- | --- | --- |
| 1 · The headline | 0–63.31 | HundredWords, OneHourMeeting, Headline, Languages, SpeakersPrice, HiddenRow, Roadmap |
| 2 · The chart behind the claim | 63.31–141.26 | BenchSetup, TwoRuns, FleursChart, Unlabeled, NoSeparateScore, HonestVersion |
| 3 · Who said what, and jargon | 141.26–218.29 | WhoSaidWhat, DiarizationScores, Jargon, TakesAHint, Subscribe |
| 4 · The name the headline leaves out | 218.29–286.0 | RowTwo, SecondBoard, LiveTranscription, Spotlight |
| 5 · Who should switch | 286.0–366.16 | WhoSwitches, MiniModel, BothModels, VoiceAgent, HappyWithScribe, YourOwnAudio |

## Through-lines

- `components/FleursBoard.tsx` is Mistral's main FLEURS chart, defined once: act 1 teases two rows of it, act 2 reads it and shifts it from "language given" to "language guessed", act 4 comes back to row two and reveals the redacted Microsoft name, act 5 reuses it for Mini.
- `components/passage.ts` holds the exact 100-word meeting passage and the error sets (Whisper 15, Voxtral 4) that `WordErrors` flips in the cold open, so the counters read as a rate.
- `components/HeroStat.tsx` — one big figure per panel for two-card frames; `components/Pill.tsx` — mono status pill, `dashed` for what is absent or withheld.

## Colour logic

- `neon` #15F2D6: Voxtral Small, its scores, the strongest case to switch.
- `teal` #0F8A83: Voxtral Mini, structure.
- `qwen` amber: Microsoft AI Transcribe 2 — the name the headline leaves out — and caveats.
- `gray`: the named rivals (Gemini, Scribe, GPT Transcribe, Whisper) and the rest of the field.
- `danger`: misheard words, wrong-speaker words, Gemini's jump when it has to guess the language.

All benchmark figures are Mistral's own launch charts (FLEURS, cpWER, key-phrase recall, Artificial Analysis word error index).
