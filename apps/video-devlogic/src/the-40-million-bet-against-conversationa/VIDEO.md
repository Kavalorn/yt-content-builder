# The $40 Million Bet Against Conversational AI

| | |
| --- | --- |
| Composition id | `The40MillionBetAgainstConversationa` |
| Resolution | 1920 × 1080 |
| FPS | 30 |
| Voice-over | 467.08 s (`public/audio/the-40-million-bet-against-conversationa-voice.wav`) |
| End card | 7 s after the narration → `TOTAL_DURATION` = 474.08 s = 14 222 frames |
| Music bed | `public/audio/the-40-million-bet-against-conversationa-bed.mp3`, `volume={0.1}` |
| Timeline | `src/the-40-million-bet-against-conversationa/timeline.ts` |
| Scenes | `scenes/ActN*.tsx`, one file per act, plus `scenes/Outro.tsx` |
| Video-only components | `components/Outputs.tsx`, `components/SemanticGate.tsx` |
| Source transcript | `base_assets/yt-video-32/` (script, `timeline.csv`, `.toon`) |

## How time works in this film

Act boundaries are the chunk boundaries of the recording and cannot move. Every scene
boundary inside an act sits on the start of a spoken sentence.

Every beat in every scene is keyed to the **absolute** voice-over timestamp through
`const at = rel(start)`, where `start` is the scene's own start handed in as a prop. So a
number written in a scene file is the same number you read in the transcript — `at(266.5)`
is 266.5 s into the recording, wherever that scene happens to begin. Do not mix `off()`
into these files: `off` measures from the top of the scene, and fed an absolute timestamp
it returns a frame hundreds of frames past the end of the scene, which shows up as a beat
that simply never appears rather than as an error. `off` is used in exactly one place —
`scenes/Outro.tsx`, which has no narration to be absolute against.

Multi-state scenes use `Phase`, which gates opacity and leaves the scene clock alone, so
the absolute timestamps keep working inside it. `Beat` is not used anywhere in this film,
because it re-bases the clock and would silently break every one of those numbers.

## Downloaded assets: none

There is no `public/resources/yt-video-32/`. Everything on screen is drawn in code, so
`Logo`, `PhotoPlate`, `SourceFrame`, `QuoteBlock` and `VramFormula` are off limits in this
film — they read files that do not exist here. The only file read from disk is the channel
mark in `Overlay` and on the end card, out of `public/brand/`.

## New shared components this film added

| File | Why it exists |
| --- | --- |
| `src/shared/ControlLoop.tsx` | The Doom demo is a deadline claim, not a stunt: a loop closing 10× a second gives everything inside it 100 ms. `FlowChain` draws a pipeline that ends, so it cannot say the output comes back as the next input, and it has nowhere to put the budget. |
| `src/shared/CostSheet.tsx` | Two bills for the same work, where the second one has a line that is on the invoice and costs nothing. `BarCompare` flattens a rate into one number and cannot draw "not charged"; a row that disappears reads as a service never offered, so the zeroed row keeps its place and only the figure changes. |

## Video-only components

| File | What it is |
| --- | --- |
| `components/Outputs.tsx` | `ProseOutput` and `TypedOutput` — the two answer shapes the film keeps putting side by side. They return in acts 1, 3, 4 and 6 so the viewer stops needing the caption. |
| `components/SemanticGate.tsx` | The closing image: named inputs, a gate body, one typed value out. A gate is a part you solder in, which is the whole thesis; `FlowChain` would draw the same three things as boxes and lose it. |

## Colour logic

The film is one argument — *a model that talks is the wrong part for a backend* — so
colour encodes which side of that argument a thing is on, and never changes meaning:

| Colour | Meaning |
| --- | --- |
| `C.neon` | the typed path: Jev, closed answer sets, probabilities, calibration, anything measured in milliseconds |
| `C.ai` (Tailwind blue) | the conversational model and everything it drags in — prompts, chain of thought, per-token billing. Deliberately the AI-default blue |
| `C.danger` | the cost of talking: the 3.2 s bar, the missing comma, the output premium, a confident wrong answer |
| `C.qwen` | system 2 and human judgement — deliberate effort, the answer humans preferred, the review queue |
| `C.teal` | pipeline stages the frame is not arguing about (auth, database, the write) |
| `C.gray` | present but unlit: unpicked options, unreachable outputs, captions |

The two-system split in act 2 fixes `C.neon` = recognise and `C.qwen` = work it out, and
acts 3–6 keep paying that back: every neon thing later in the film is something the model
recognises in one pass.

## Act map

| Act | Span | Scenes | What it has to land |
| --- | --- | --- | --- |
| 1 · The bet | 0–28.43 s | `FortyMillion`, `Bottleneck`, `RefusesToWrite`, `NoExplanation` | $40M, the request waterfall where 97% is prose, the two answer shapes, the title card |
| 2 · Two systems | 28.43–119.81 s | `TwoSystems`, `SystemOne`, `SystemTwo`, `OneArchitecture`, `RestaurantTip`, `Founders` | dual-process theory, human reaction times, 17 × 24, `P(next token)`, 12 orders of magnitude between a tip and a forward pass |
| 3 · The parallel sampler | 119.81–199.51 s | `MeetJev`, `OneWordAtATime`, `FiftySteps`, `ParallelSampler`, `StrictTypes`, `SpeedNeedsTrust` | one pass per token, 48 decode steps for one object, the declared answer space, four probabilities at once |
| 4 · What milliseconds buy | 199.51–291.54 s | `Subscribe`, `LatencyScale`, `DoomLoop`, `Economics`, `WikipediaPaths`, `HalfTheBattle` | the like/subscribe beat, 70 ms vs 5 min on a log axis, the 10 Hz loop and its 100 ms budget, two bills, 255 paths |
| 5 · Zero hallucinations | 291.54–384.44 s | `TheClaim`, `TrainedToSoundSure`, `BrierScore`, `NineOutOfTen`, `ClosedDomain`, `ConfidenceRouting` | the redacted claim, what preference training rewards, `(p − outcome)²`, 1 tile in 10, the confidence branch |
| 6 · State engineering | 384.44–467.08 s | `PromptEra`, `StateEngineering`, `LogicGate`, `TwoDirections`, `ProbabilitiesNotText`, `TheQuestion` | a real shipped system prompt, the retry loop, the gate, the fork in the industry, the act-1 waterfall redrawn |

The call to subscribe is scene `Act4SpeedAndPrice.Subscribe` at 199.51 s — it is in the
script, so it is not optional and it does not move.

## Things on screen that are not in the narration

Everything below is checkable and was added because the voice cannot carry it. If any of
it is ever questioned, it is the part to check first, not the script:

- dual-process theory is attributed to Daniel Kahneman, 2011 (act 2)
- human reaction figures: gist of a photo ≈ 13 ms, face ≈ 170 ms (act 2)
- a forward pass costs ≈ 2 FLOPs per parameter per token, hence 1.2 TFLOP for a 600B
  model — that is the whole basis of the 12-orders-of-magnitude claim (act 2)
- the chat-API bill in act 4 is GPT-4o's public shape: $2.50 per million in, $10.00 out,
  a 4× premium. TypeSafe's $42 per billion is the script's own number, restated as
  $0.04 per million so the two sheets are comparable
- $7 per hour ÷ 36,000 decisions ≈ $0.0002 each (act 4), from the script's own 10 Hz
- the Brier curves are `(1 − p)²` when right and `p²` when wrong (act 5)
