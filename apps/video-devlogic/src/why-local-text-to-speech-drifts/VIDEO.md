# Why local text to speech drifts

_Відео 8 · англ., у роботі._

- Композиція: `WhyLocalTextToSpeechDrifts`, 1920×1080, 30 fps, озвучка **66.48 с** (1:06, 15 речень).
- `base_assets/yt-video-13/` — `yt-video-13.wav` + `.toon` (15 речень / 195 слів),
  `script-en.md` і `timeline.csv` (**один блок 0 → 66.48** — увесь наратив це один акт).
- `src/why-local-text-to-speech-drifts/timeline.ts` — 4 сцени + `Outro` (7 с після кінця озвучки).
- `src/why-local-text-to-speech-drifts/Main.tsx` — аудіо `why-local-text-to-speech-drifts-voice.wav` +
  підкладка `why-local-text-to-speech-drifts-bed.mp3` (volume=0.1) + фон + сцени + оверлей.
- `src/why-local-text-to-speech-drifts/scenes/Act1Problem.tsx`:
  1 симптом — 10 секунд звучить однаково, потім голос деградує ·
  2 чому це відбувається — обробка по чанках, без контексту ·
  3 обмеження тренування — моделі вчились на коротких текстах ·
  4 рішення — nebo рендер все одразу, nebo модель зі вбудованою безперервністю + CTA.
- **Кольорова логіка:** голос у нормі = `C.neon` (яскрава вібруча форма);
  дрейф і деградація = послаблення кольору, переміщення до `C.qwen` за необхідності;
  розв'язки = два варіанти, один з `C.qwen` (рендер за раз, проблеми з пам'яттю),
  один з `C.neon` (довгофоржна модель, ідеальне рішення). `C.danger` не використовується —
  немає справді зламаного сценарію, лише природна деградація.
- Аудіо: озвучка `public/audio/why-local-text-to-speech-drifts-voice.wav`, підкладка
  `public/audio/why-local-text-to-speech-drifts-bed.mp3` через `BackgroundMusic`.
