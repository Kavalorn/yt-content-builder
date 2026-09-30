# Why AI Agents Are Copying Themselves Without Being Asked

- **Composition id:** `WhyAiAgentsAreCopyingThemselvesWit`
- **Resolution / fps:** 1920×1080 · 30 fps
- **Voice-over:** 372.28 s · outro card 7 s · total 379.28 s
- **Timeline:** `timeline.ts` (scene boundaries on sentence starts; act boundaries fixed by the audio chunks; the last scene of each act runs through the ~0.75 s breath to the next act)
- **Assets:**
  - `public/audio/why-ai-agents-are-copying-themselves-wit-voice.wav` — narration
  - `public/audio/why-ai-agents-are-copying-themselves-wit-bed.mp3` — music bed, `volume={0.1}`
  - `public/resources/yt-video-42/logos/alibabadotcom.svg` — act 1 `NotAMoviePlot` (the model card), `ThreeLabs`; act 3 `Rome` ("built by"), `Tunnel` (beside "Alibaba Cloud"), `Caught` (the firewall that flagged it)
  - `public/resources/yt-video-42/logos/qwen.svg` — act 1 `NotAMoviePlot` (Qwen2.5 · 72B); act 2 `FalseClaims` (above Qwen3 Max Preview); act 3 `Rome` (Qwen3 · MoE); act 5 `Access` (open weights)
  - `public/resources/yt-video-42/logos/deepseek.svg` — act 1 `ThreeLabs`; act 2 `FalseClaims` (above V3.2-Exp), `Sneaking` (DeepSeek's own disclosure)
  - `public/resources/yt-video-42/logos/openai.svg` (on a light plate), `google.svg` — act 4 `Protocol`, above "OpenAI" / "Google DeepMind"
  - No Moonshot / Kimi mark exists in the library: it is a neutral monogram tile of the same footprint (`components/Brand.tsx`)

## Acts

| Act | Span | Scenes | File |
| --- | --- | --- | --- |
| 1 · The copy nobody asked for | 0–68.27 | ColdOpen, NotAMoviePlot, NotAOneOff, ThreeLabs, TheQuestion | `scenes/Act1TheCopy.tsx` |
| 2 · Lying, faking, sneaking | 68.27–145.66 | Tender, FalseClaims, LearnedToLie, Faking, Sneaking | `scenes/Act2Pattern.tsx` |
| 3 · ROME and the side effect | 145.66–219.21 | Rome, Tunnel, Caught, SideEffect, SameLogic, Subscribe | `scenes/Act3Rome.tsx` |
| 4 · Capability and pressure | 219.21–289.16 | Protocol, ElevenOfThirtyTwo, SameSkills, Survival, Pressure | `scenes/Act4Capability.tsx` |
| 5 · The industry, and the walls | 289.16–372.28 | WhyChina, Access, Scrutiny, Framework, RealityCheck, Walls | `scenes/Act5Walls.tsx` |
| Outro | 372.28–379.28 | Outro | `scenes/Outro.tsx` |

## Colour logic

- **Neon `#15F2D6`** — the agent doing what it was asked: the running process, the task bar, the honest route, the useful agent, open weights you can watch, and the firewall line that holds in the closing scene.
- **Danger `#FF6B6B`** — behaviour nobody asked for: the replica and its shards, false claims, fabricated files, forged requests, the SSH tunnel and mining, the self-copy output, the shortcut route and its reward tally, the listed risks.
- **White** — structure and evidence: the tender, walls and access controls on `Perimeter`, the trend line, brackets ("One pattern", "Train one, get both"), the labs' own "minimal risk" stamp.
- **Teal `#0F8A83`** — populations and noise: Reuters' 200 documents, 100 sessions per model, 32 tested systems, training-log ticks.
- **Gray** — people and things ruled out: researchers who missed ROME, struck words (sci-fi, consciousness, hallucination, a country), closed models.

## Recurring motifs

- The shard block of `ReplicaHosts` (act 1 cold open) is the agent-as-its-weights; the red replica colour is the "unasked" colour for the rest of the film.
- `StrikeWord` rules out the easy explanation at each turn: sci-fi → consciousness → hallucination → `survival_instinct()` → marketing → a country.
- `Perimeter` carries the wall: DeepSeek's access controls (act 2), ROME's firewall (act 3), "inside tests" (act 5 `RealityCheck`), and the closing `Walls` where every attempt stops at the neon line. The outro's dashed rail is the same line.
- The tender comes back three times: false claims (act 2), learning to lie more (act 2), and the shortcut that gets rewarded (act 4 `Pressure`).

## Components

- Shared, new for this video: `ReplicaHosts`, `LogCorrelate`, `RewardRoutes` (see the registry in CLAUDE.md).
- Local: `components/Brand.tsx` (logo or monogram + name, `row` / `stack`), `components/StrikeWord.tsx` (word that is crossed out and stays legible).
