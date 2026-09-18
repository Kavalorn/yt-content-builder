# Top 5 Local LLM Tools and Models in 2026

_Відео 9 · англ., у роботі._

- Композиція: `Top5LocalLlmToolsAndModelsIn2026`, 1920×1080, 30 fps, озвучка **66.79 с**
  (9 речень), на основі https://pinggy.io/blog/top_5_local_llm_tools_and_models/.
- `base_assets/yt-video-14/` — `yt-video-14.wav` + `.toon` (9 речень / 197 слів),
  `script-en.md` і `timeline.csv` (**один блок 0 → 66.79** — увесь наратив це один
  безперервний абзац, без блокових меж усередині).
- `public/resources/yt-video-14/MANIFEST.md` — 7 марок Simple Icons (CC0); `ollama.svg`
  і `lmstudio.svg` навмисно взяті у білому варіанті (`/ffffff`) — дефолтний чорний
  контур на `C.bg` не читається; `llama.cpp` без марки (не бренд, а проєкт на GitHub) —
  подано типографічним моно-написом.
- `src/top-5-local-llm-tools-and-models-in-2026/timeline.ts` — 9 сцен по 5 актах +
  `Outro` (7 с після кінця озвучки). Межі актів тут не з `timeline.csv` (блок один), а
  тематичні — кожна межа сцени все одно стоїть на початку речення з `.toon`.
- `src/top-5-local-llm-tools-and-models-in-2026/Main.tsx` — аудіо
  `top-5-local-llm-tools-and-models-in-2026-voice.wav` + підкладка
  `top-5-local-llm-tools-and-models-in-2026-bed.mp3` (volume=0.1) + фон + сцени + оверлей.
- `src/top-5-local-llm-tools-and-models-in-2026/scenes/Act1Hook.tsx` … `Act5Verdict.tsx` ·
  `Outro.tsx`:
  1 ретеншн-хук — «own your AI, or rent it forever» ·
  2 інструментарій — Ollama, LM Studio, llama.cpp, vLLM, по одній сцені кожен ·
  3 заклик підписатись ·
  4 моделі, що наздоганяють — Llama, Qwen, Mistral, DeepSeek, офлайн-приватність ·
  5 вердикт — рекап «інструмент → роль», фінальна репліка «not a downgrade, a choice».
- **Кольорова логіка:** локальне / твоє = `C.neon` (усі чотири інструменти — це
  завжди «own»-сторона); орендоване / платний API = `C.qwen` (той самий бурштин, що
  й у qwen-27b позначає «за API, під вендором»); `C.danger` не використовується —
  сценарій не описує жодної поламаної чи ризикованої ситуації.
- **Наскрізний прийом:** роль-чипи інструментів (`SPEED` / `COMFORT` / `CONTROL` /
  `SCALE`), призначені в акті 2 по одному на сцену, повторюються без пояснень у
  рекапі акту 5 — глядач впізнає пару «інструмент → чип» ще до того, як голос
  договорить речення.
