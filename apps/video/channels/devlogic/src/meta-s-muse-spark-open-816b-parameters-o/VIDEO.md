# Meta's Muse Spark Open: 816B Parameters, Only 42B Active

- Composition id: `MetaSMuseSparkOpen816bParametersO`
- 1920×1080, 30 fps
- Voice-over: 374.95 s, + 7 s outro → 381.95 s total
- Voice: `public/audio/meta-s-muse-spark-open-816b-parameters-o-voice.wav`
- Music bed: `public/audio/meta-s-muse-spark-open-816b-parameters-o-bed.mp3` at `volume={0.1}`
- Logos: `public/resources/yt-video-57/logos/` — meta, apple (always plated), nvidia, amd, huggingface, vllm. Use `components/Mark.tsx`, which binds `Logo` to this folder.
- Timeline: `timeline.ts`. Scene boundaries are on sentence starts. Every timestamp inside a scene is the absolute voice-over time, passed through `rel(start)`.

## Acts

| Act | Span | Scenes |
| --- | --- | --- |
| 1 · 816B, and the sliver that works | 0–63.87 | Colossus, OnADesk, Sliver, ThreeClaims, TakeApart, QuietWord |
| 2 · Mixture of experts: two bills | 63.87–138.78 | TheGap, Router, Library, TwoBills, DenseCrawl, WhereToPut |
| 3 · Two Mac Studios, one terabyte | 138.78–207.49 | TwoMacs, DoTheMath, Bandwidth, IceCubes, Resolve, Subscribe |
| 4 · A million tokens, and eyes | 207.49–280.79 | MillionTokens, StaysInView, Eyes, NotSupported, VisionScores, OnPaper |
| 5 · The claim, and the word "American" | 280.79–374.95 | VsNemotron, TopRows, CodingRows, American, Asterisks, Kernels, WhereToGet, Shape |

## Through-line

`ParamField` with 816 cells (one cell per billion parameters) is the film's single picture. It
floods teal in the cold open, lights 42 scattered cells per token in act 1, and runs dense next to
sparse in act 2. It also sits in the memory pool in act 3 and returns over the two Macs in the
close. The claim headline (`components/ClaimHeadline.tsx`, Meta's wording "US", always
attributed) appears in act 1, as a question at the top of act 5, and with "US" lit after the coding
rows.

## Colour logic

- `neon` #15F2D6: Muse Spark Open, the active 42B, anything that fits or is read per token.
- `teal` #0F8A83: the total 816B, the stored mass of weights and the memory bill.
- `qwen` amber: rivals in benchmark charts. Chinese labs (Kimi K3, GLM 5.3, Qwen3.8) share it so "the best coding numbers come from Chinese labs" can be seen in the chart. It also marks the dense rule and 16-bit weights in act 2–3.
- `gray`: Nemotron 3 Ultra, Inkling, Beam, Mistral Large 4, idle parameters, struck options.
- `danger`: overflow past 1 TB, "not supported", the gaps where Muse trails.

All benchmark figures are Meta's own table (Muse at "xhigh"; multimodal tests with tools).
Inkling and Beam carry no country tag.
