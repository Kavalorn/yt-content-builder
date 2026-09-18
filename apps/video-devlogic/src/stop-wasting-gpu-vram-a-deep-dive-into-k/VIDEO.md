# Stop Wasting GPU VRAM: A Deep Dive into KV Cache

| | |
| --- | --- |
| Composition id | `StopWastingGpuVramADeepDiveIntoK` |
| Resolution | 1920 × 1080 |
| FPS | 30 |
| Voice-over | 448.20 s exactly (`public/audio/stop-wasting-gpu-vram-a-deep-dive-into-k-voice.wav`) |
| End card | 7 s after the narration → `TOTAL_DURATION` = 455.20 s |
| Music bed | `public/audio/stop-wasting-gpu-vram-a-deep-dive-into-k-bed.mp3`, `volume={0.1}` |
| Timeline | `src/stop-wasting-gpu-vram-a-deep-dive-into-k/timeline.ts` |
| Entry | `src/stop-wasting-gpu-vram-a-deep-dive-into-k/Main.tsx` |
| Scenes | `scenes/Act1WhyItSlows.tsx` … `Act6PagedAttention.tsx`, `scenes/Outro.tsx` |
| Video-only components | `components/AttentionMatrix.tsx` — the causal Q×K score grid |

## Assets

There are none. No `public/resources/yt-video-20/` folder exists and nothing on screen
loads a file, so `Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock` and `VramFormula` are
all out of bounds here — every diagram is type, CSS shapes and hand-written SVG. The only
file the composition touches besides the two audio tracks is `brand/ChannelLogo.png`, in
`Overlay` and on the end card.

## Acts

Act boundaries are the chunk boundaries of the recording and cannot move. Scene
boundaries inside an act always sit on the start of a sentence.

| Act | Span | Scenes | What it establishes |
| --- | --- | --- | --- |
| 1 · Why it slows | 0 – 77.47 | 6 | Two identical requests, one short and one long; token-by-token generation; the redundant recompute; the term "KV cache" |
| 2 · Attention | 77.47 – 158.86 | 6 | Q / K / V, the filing cabinet, the causal score grid, and the observation that past K and V are constants |
| 3 · The cache | 158.86 – 227.98 | 5 | Prefill in one parallel pass, the reserved VRAM region, one decode step, quadratic → linear |
| 4 · The memory bill | 227.98 – 298.65 | 6 | Compute traded for memory, per-token cost, context × batch, OOM. Carries the single subscribe beat (280.14 – 290.70) |
| 5 · Architectures | 298.65 – 372.12 | 6 | MHA → MQA → GQA as `GroupMap` fan-ins; the MQA quality cost as a needle, not a number |
| 6 · Paged attention | 372.12 – 448.20 | 6 | Contiguous over-allocation, fragmentation, fixed-size pages, and the closing chain of trades |

## Colour logic

The channel palette does the arguing; nothing here gets a hue it has not earned.

- `C.neon` — the cached, the kept, the thing that works. Queries, the KV cache once it is
  in memory, everything paged attention makes possible.
- `C.teal` — memory that is already resident and being *read* rather than computed: the
  cached rows of `AttentionMatrix`, the model weights in `MemoryStack`, the K/V cells that
  have landed in the GPU-memory panel.
- `C.danger` — waste and failure, and only those: the flashing recompute in `TokenStream`,
  the work columns, the cache segment past the card's ceiling, fragmentation gaps, the
  OOM line, and MHA wherever it stands next to a cheaper layout.
- `C.qwen` (amber) — Keys, throughout. From the folder tabs in the filing cabinet to the
  target row of every `GroupMap`, amber is always "the thing being shared".
- `C.minimax` (violet) — Values, throughout, for the same reason. The V card, the document
  in the cabinet, the third sequence in the paged arena.
- `C.gray` — prompt tokens, axis labels, captions. Anything the eye should read once and
  then stop looking at.
