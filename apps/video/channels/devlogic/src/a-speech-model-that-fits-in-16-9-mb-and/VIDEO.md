# A Speech Model That Fits in 16.9 MB and Beats Whisper

- **Composition id:** `ASpeechModelThatFitsIn169MbAnd`
- **Resolution / fps:** 1920×1080, 30 fps
- **Voice-over:** 365.97 s (`AUDIO_DURATION`), plus a 7 s end card → 372.97 s total
- **Voice:** `public/audio/a-speech-model-that-fits-in-16-9-mb-and-voice.wav`
- **Music bed:** `public/audio/a-speech-model-that-fits-in-16-9-mb-and-bed.mp3`, `volume={0.1}`
- **Logos:** `public/resources/yt-video-45/logos/linux.svg`, `webassembly.svg` (Act 5, `Targets`, on 333.49 s)
- **Timeline:** `timeline.ts` — every scene boundary on a sentence start; act boundaries from the audio chunks

## Acts

| Act | Span | Scenes | What it carries |
| --- | --- | --- | --- |
| 1 · 16.9 MB | 0–64.5 s | SixteenNine, NineTimes, FiveOfEight, FirstToken, Suspicious, OpenItUp | The number, 8.6 Whistle-files inside Whisper base, 5 of 8 tiles, 5 s vs padded 30 s, the three questions, roadmap |
| 2 · Sound to tokens | 64.5–140.2 s | AudioIn, Halving, Encoder, Decoder, Vocabulary | Mel front end and the 250–3500 Hz band, 3000→375 frames, bidirectional encoder, 8 query / 2 KV heads, 8,192 + 7 language tokens |
| 3 · Refuses to recompute | 140.2–210.6 s | ComputeOnce, FiveBeams, DepthLadder, Silence, Subscribe | Cross-attention K/V filled once, 5 beams = 5 text caches, decoder depth ladder with locked encoder, silence gate, subscribe |
| 4 · Scoreboard | 210.6–286.9 s | Scoreboard, FairTest, Caveat, Speed | 5 — 3 board, methodology ledger + 86,000+, multilingual-checkpoint caveat, TTFT lanes 5.9 / 11.1 / 36.3 ms |
| 5 · The engine | 286.9–366 s | Engine, VoiceToTool, Extras, Targets, Api, Limits, MovedTheLine | Shared C++ engine, audio→tool-call in one call, timestamps/boost/embeddings, 17 targets, 3 functions + compare, limits, the line moving |

## Colour logic

- **Neon `#15F2D6`** — Whistle, always; anything the narration credits to it (wins, its lanes, its cache).
- **Amber (`C.qwen`)** — Whisper base, and only Whisper base: its file stack, its padded lanes, its three wins, the caveat.
- **Teal `#0F8A83`** — supporting structure: the encoder column, Needle's cartridge, secondary cells.
- **Gray** — what is skipped, unused or undecided (dashed blocks, `base.en`, Moonshine).
- **Danger red** — only for costs that are *not* paid: the struck "audio pass" ghosts, the struck language-ID box, the struck hallucination.

## Video-only components (`components/`)

- `palette.ts` — model colours, `SIDES`, the eight benchmarks in narration order, the seven language codes
- `FileStack.tsx` — `FileGlyph` and the "Whisper base laid out in Whistle-sized files" row
- `BiAttention.tsx` — encoder frames with a two-way attention fan and the 3 s → 12 s link
- `CrossKV.tsx` — per-layer K/V slabs filled once, learned gates, decode-step counter
- `Pill.tsx` — large icon + label tag used for short on-screen facts

The JSON in `VoiceToTool` is labelled "example output": the narration does not give the engine's schema.
