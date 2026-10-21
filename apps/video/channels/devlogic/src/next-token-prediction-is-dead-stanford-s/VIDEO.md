# Next-Token Prediction Is Dead: Stanford's NCM

_Відео yt-video-66 · англ._

- Композиція: `NextTokenPredictionIsDeadStanfordS`, 1920×1080, 30 fps, озвучка **489.11 с**
  (8:09) + 7 с кінцевої картки (`TOTAL_DURATION` = 496.11 с).
- Аудіо: `public/audio/next-token-prediction-is-dead-stanford-s-voice.wav` (озвучка),
  `public/audio/next-token-prediction-is-dead-stanford-s-bed.mp3` (підкладка, `volume={0.1}`).
- Логотипи: `public/resources/yt-video-66/logos/mistralai.svg`, `qwen.svg` — у сцені `Judges`
  (287.15 с), над назвами суддів.
- Сирі матеріали: `base_assets/yt-video-66/` (сценарій, таймлайн, транскрипт).
- `src/next-token-prediction-is-dead-stanford-s/timeline.ts` — 31 сцена в 6 актах, межі на
  початках речень, плюс `Outro`.
- `scenes/Act1Sharpen.tsx` … `Act6Verdict.tsx`:
  1 речення, що проявляється (0–80.59) · 2 два табори: зліва направо проти дифузії (80.59–161.98) ·
  3 драбина кодів і проба на TinyStories (161.98–252.89) · 4 лайк/підписка і табло LM1B /
  OpenWebText / XSum (252.89–336.12) · 5 швидкість як бюджет, судоку (336.12–411.83) ·
  6 чесний вердикт і закриття (411.83–489.11).
- `components/` — лише для цього відео: `palette.ts` (кольори таборів, чернетки WMT14,
  розвʼязок судоку), `CommitRow`, `DiffusionRow`, `PassStrip`, `TypedLine`, `DeadQuestion`.
- **Кольорова логіка:** NCM = `C.neon`; дифузійні моделі (DUO, MDLM, AURORA-LM, FMLM+, ELF) =
  `C.qwen`; зліва направо (next-token) = `C.gray`; помилки, обмеження, прослизання = `C.danger`;
  `C.teal` — другорядні лінії й людський референс.
- Дані — лише з нотаток сценариста (статті arXiv 2610.14162). Позиції підказок у судоку в
  статті не відновлювані: у `SudokuRules` маска ілюстративна, у `SudokuFocus` клітинки-підказки
  не показані, справжні тільки лічильники правильних клітинок по кроках.
