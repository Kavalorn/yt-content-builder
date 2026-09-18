# Monorepo smoke test: why local models need a GPU queue

- Composition id: `MonorepoSmokeTestWhyLocalModelsNee`
- Resolution: 1920×1080, 30 fps
- Voice-over: `audio/monorepo-smoke-test-why-local-models-nee-voice.wav`, 55.06s exact
- Music bed: `audio/monorepo-smoke-test-why-local-models-nee-bed.mp3`, volume 0.1
- Timeline: `timeline.ts` — `AUDIO_DURATION = 55.06`, `OUTRO_DURATION = 7`
- Base assets: `base_assets/yt-video-33/` (script, timeline.csv, toon — not read again
  after this pass; the narration is fully captured in the scene files)

No `public/resources/yt-video-33/` folder exists and nothing here reads from one —
every scene is drawn in code with the shared component library. The only file
dependency is the channel mark in `Overlay`/`Outro`, from `public/brand/`.

## Acts

1. **Every service wants the card** (0.00–30.24s) — a single 8GB GPU, three
   services (voice/music/image) that each fit alone, and what happens when two
   start at once: an out-of-memory crash, then the fix — one long-lived
   service per model, weights held resident so the loading cost is paid once.
2. **One queue, one GPU** (30.99–55.06s) — a single queue gates the card; every
   other service unloads and frees memory before a job starts; the job runs
   alone and hands off to the next; cancelling and a 15s stall timeout follow
   the same discipline.

## Colour logic

Straight off the channel palette (`CLAUDE.md` rule 6): `C.neon` for the voice
service and everything the fix itself draws (the queue, the GPU, the
resolution beats); `C.teal` for the music service; `C.qwen` (amber) for the
image service, kept as a third accent so the three services stay visually
distinct without inventing a new hue; `C.danger` only for the actual failure
states — the memory overflow and the OOM crash — never for anything that
merely happens to be second in line.
