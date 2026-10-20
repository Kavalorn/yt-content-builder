# DeepSeek Open-Sources DeepInfer — But Not the Full Stack

_Відео 63 · англ._

- Композиція: `DeepseekOpenSourcesDeepinferButNot`, 1920×1080, 30 fps, озвучка **362.22 с**
  (6:02) + 7 с `Outro` (`EndCard`). Довжина — `TOTAL_DURATION` з `timeline.ts`.
- `base_assets/yt-video-63/` — `script-en.md`, `scene-notes.md`, `timeline.csv`,
  `yt-video-63.toon`, `sources/`.
- Аудіо: озвучка `public/audio/deepseek-open-sources-deepinfer-but-not-voice.wav`, підкладка
  `public/audio/deepseek-open-sources-deepinfer-but-not-bed.mp3` (`volume={0.1}`).
- Логотипи: `public/resources/yt-video-63/logos/` — deepseek, apache, nvidia, linux, python,
  vllm; у сценах через `components/Mark.tsx` (той самий `Logo`, `dir="yt-video-63"`).
  Huawei, SGLang і TensorRT-LLM знаків не мають — написані текстом.
- `src/deepseek-open-sources-deepinfer-but-not/timeline.ts` — 29 сцен у 5 актах, межі на
  початках речень; тиша між актами належить попередній сцені.
- Сцени `scenes/Act1ShortList.tsx` … `Act5Deploy.tsx`:
  1 короткий список (0–68 с) · 2 що в коробці (68–146) · 3 бракує №1: KV cache system
  (146–216, тут `SubscribeCard`, like 213.0 / subscribe 213.5) · 4 бракує №2 і №3: розділення
  prefill/decode і роутер реплік (216–288) · 5 розгортання, родовід, гараж (288–362).
- Компоненти відео (`components/`): `pieces.ts` — три відсутні частини з однаковими іконками й
  місцями в кожній сцені; `Unpacked.tsx` — смуга-інвентар акту 2, що заповнюється за
  абсолютним часом; `EngineIO.tsx` — двигун сам по собі (prompts → answers);
  `PieceHeader.tsx` — шапка «missing piece N of 3».
- Нові спільні: `ModuleBay` (акти 1–2), `KvCacheRow` (акт 3), `PrefillDecode` (акт 4).
- **Кольорова логіка:** те, що є в релізі, — `C.neon` (суцільна обводка, світіння);
  те, чого немає, — пунктир і штрихування, а мітка «not included» / рамка відсутнього —
  `C.danger`. Другорядне (CPU, пул decode, «inspiration») — `C.teal`. Бренд-кольори лише у
  самих логотипах.
- Факти з `scene-notes.md`: Apache 2.0; одна модель DeepSeek-V4.1-Flash (чекпойнт -1017);
  SM100 і Ascend 950; ядра FlashMLA, DeepGEMM, DeepEP, TileKernels, DeepSelect, TileLang;
  DSpark до 5 токенів; бенчмарки 4 GPU prefill / 64 decode в одному scale-up domain (чисел
  пропускної здатності немає — не малювати); EPLB; Linux, GCC 13+, Python 3.12, CUDA 13 /
  CANN 9.2. Архітектуру кеш-системи DeepSeek README не описує — не вигадувати.
