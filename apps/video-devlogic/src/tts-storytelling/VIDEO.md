# Best TTS for Storytelling to Run Locally

_Відео 3 · англ., у роботі._

- Композиція: `TTSStorytelling`, 1920×1080, 30 fps, озвучка **948.51 с** (15:49).
- `base_assets/yt-video-3/` — `script-en.md` (12 блоків через `---`), `yt-video-3.toon`
  (255 речень + 2850 слів), `yt-video-3.wav`, `timeline.csv` (**межі 12 блоків з
  таймкодами** — з нього взяті межі актів).
- `public/resources/yt-video-3/FACT-CHECK.md` — **читати перед будь-якою правкою тексту**.
  Перший драфт мав 6 хибних тверджень із вторинних джерел; там же список того, що
  лишилось неперевіреним.
- `src/tts-storytelling/timeline.ts` — 61 сцена по 12 актах, межі на початках речень,
  плюс `Outro` (7 с після кінця озвучки). Довжина композиції — `TOTAL_DURATION`,
  тож затухання музики автоматично лягає на кінцеву картку.
- `src/tts-storytelling/scenes/Outro.tsx` — фінальна картка «Subscribe»: логотип
  каналу на повний розмір, пульсуюча неонова кнопка, хвиля. Єдине місце, де
  візуал працює без озвучки.
- `src/tts-storytelling/scenes/Act1ColdOpen.tsx` … `Act12Configs.tsx`:
  1 холодне відкриття · 2 три критерії · 3 залізо · 4 Kokoro · 5 Qwen 3 TTS ·
  6 Chatterbox · 7 IndexTTS 2 · 8 Step-Audio-EditX · 9 VibeVoice і його видалення ·
  10 ліцензії · 11 ремесло · 12 конфігурації.
- **Кольорова логіка:** локальне/відкрите/перевірене = `C.neon`; пастка, відкликане,
  провал = `C.danger`; «перевір сам» (вендорська заява, кастомна ліцензія) = `C.qwen`.
- Аудіо: озвучка `public/audio/tts-storytelling-voice.wav`, підкладка —
  `public/audio/bt-long.mp3` через `BackgroundMusic`.
  **Увага: підкладок дві, і вони різні.** `bt.mp3` — 791 с, із `base_assets/bt.wav`,
  звучить у TTS Showdown. `bt-long.mp3` — 1111 с, закодований із
  `base_assets/yt-video-2/bt.wav` (`ffmpeg -c:a libmp3lame -b:a 192k`), той самий
  трек, що у Frontend AI. Оригінали у форматі float WAV важать 300–430 МБ, тому в
  `public/` лежать лише mp3.
