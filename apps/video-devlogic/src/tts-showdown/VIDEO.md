# TTS Showdown

_Відео 1._

- `src/tts-showdown/timeline.ts` — межі всіх сцен у секундах (звірені з `base_assets/*.toon`), `rel(start)` дає кадр за таймкодом озвучки.
- `src/tts-showdown/Main.tsx` — збирає аудіо + фон + сцени + оверлей.
- `src/tts-showdown/scenes/Act1Intro.tsx` … `Act7Verdict.tsx` — 41 сцена по актах.
- Композиція: `TTSShowdown`, 1920×1080, 30 fps.
- Додаткові акценти для порівняння двох моделей (поза базовою палітрою): Qwen = `#FFB23F` («червоний кут»), Chatterbox = основний неон `#15F2D6` («синій кут»).
