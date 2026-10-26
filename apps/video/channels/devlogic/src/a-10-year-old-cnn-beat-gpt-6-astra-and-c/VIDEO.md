# A 10-Year-Old CNN Beat GPT-6 Astra and Claude at Cancer Diagnosis

Lynch Lab's study: Inception v3 (Google, 2015), fine-tuned for about 17 minutes,
against GPT-6 Astra and Claude Fable 5.1 on 200 biopsied skin lesions — 62% against
42% correct diagnoses, and what happens when the question becomes "can this patient go home?".

| | |
| --- | --- |
| Composition id | `A10YearOldCnnBeatGpt6AstraAndC` (registered in `src/Root.tsx`) |
| Resolution | 1920 × 1080 |
| FPS | 30 |
| Voice-over | 518.74 s (`AUDIO_DURATION`) |
| End card | 7 s (`OUTRO_DURATION`) → total 525.74 s |
| Voice | `public/audio/a-10-year-old-cnn-beat-gpt-6-astra-and-c-voice.wav` |
| Music bed | `public/audio/a-10-year-old-cnn-beat-gpt-6-astra-and-c-bed.mp3`, `volume={0.1}` |
| Logos | `public/resources/yt-video-68/logos/claude.svg`, `google.svg` |
| Base assets | `base_assets/yt-video-68/` |
| Timeline | `src/a-10-year-old-cnn-beat-gpt-6-astra-and-c/timeline.ts` |

## Acts

| # | Span (s) | File | Scenes |
| --- | --- | --- | --- |
| 1 | 0.00–82.55 | `scenes/Act1ColdOpen.tsx` | ShownAMelanoma · AskedAboutAMole · TwoHundredLesions · DecadeOld · StrangerFailure · SealedNumber |
| 2 | 82.55–166.90 | `scenes/Act2TheTest.tsx` | TheDoctor · PhotographedTwice · TheDraw · HardCases · OnePrompt · TheChallenger |
| 3 | 166.90–258.61 | `scenes/Act3Scoreboard.tsx` | Scoreboard · MelanomaRow · HarmlessGap · FavouriteAnswer · OtherWay · LikeSubscribe |
| 4 | 258.61–343.84 | `scenes/Act4GoHome.tsx` | GoHome · PatientMode · PresetThreshold · ResearchSetting · TheDial |
| 5 | 343.84–434.99 | `scenes/Act5CaseAgainst.tsx` | HomeGame · AskedOnce · Caveats · Gpt4vStudy · Gpt4oStudy |
| 6 | 434.99–518.74 | `scenes/Act6Specialists.tsx` | Baseline · PanDerm · DermNhs · FinalIrony · GoEngine · SeeADermatologist |
| — | 518.74–525.74 | `scenes/Outro.tsx` | `<EndCard />` |

The silences between acts belong to the last scene of the act before them, so
scenes tile the film without gaps. Like + subscribe (`SubscribeCard`) sits in act 3
at 249.26 s: `likeAt` 253.75, `pressAt` 254.35 (estimated from the sentence timing —
the narration says "like" before "subscribe").

## Colour logic

One hue per contender for the whole film (`components/cast.tsx`):

- **Inception v3** — channel neon `#15F2D6`. The film's protagonist and the headline winner.
- **GPT-6 Astra** — machine violet `C.minimax`. No logo on disk, so a drawn spark glyph.
- **Claude Fable 5.1** — amber `C.qwen`, sitting next to its own terracotta logo.
- **Danger red** `C.danger` — cancer, lesions that must not go home, melanomas sent home.
  Wrong answers in the 200-cell grids are a muted `#6E3A40` so a mostly-wrong grid doesn't scream.
- **Teal** — harmless lesions, context, "safe" side of every split.
- The six diagnoses carry their own tones (`DX`): four reds for the must-not-discharge
  classes, teal and slate for moles and seborrhoeic keratoses.

## Video-specific components

- `components/cast.tsx` — palette, names, the six diagnoses, `Mark` / `Name` (contender mark + name).
- `components/SealedCard.tsx` — the held-back "?" number: planted in act 1 (`SealedNumber`), opened in act 4 (`PresetThreshold`, 18 / 30).

All lesion imagery is drawn in code (`shared/Lesion.tsx`): the MILK10k photographs are CC BY-NC.
The melanoma interval bars in `Caveats` are Wilson 95% intervals computed from 13/30, 11/30 and 8/30.
