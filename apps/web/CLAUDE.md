# Інтерфейс (apps/web)

## Текст на екрані

Екран не пояснює себе абзацами. На ньому лише те, з чим працюють: назва, значення, стан, помилка й наступна дія. Пояснення відкриває той, кому воно потрібне.

- **Як і чому щось працює** — у `InfoTip` (ⓘ) поруч із тим, що пояснюється: біля заголовка, підпису чи кнопки. Абзаців під налаштуваннями немає.
- **Поле форми** — `Field`: пояснення в `info`, короткий стан справа в рядку підпису (`12/100`, «піде як 1024») — у `meta`. Під полем тексту немає.
- **`Note`** — тільки стан: «порожньо», «завантажую…», «обнулиться о 10:00». Одна коротка фраза, без «бо» й «тому що».
- **Порожній стан** — одна фраза й дія (кнопка чи посилання). Подробиці — в ⓘ.
- **Попередження**, від якого залежить дія, лишається видимим, але коротким: «немає відео-аппи — нові відео не заводяться». Чому саме так — в ⓘ.
- **Діалог підтвердження**: опис — одне речення про наслідки. Ціни й числа — окремим рядком.
- **Пояснення до вибору з кількох варіантів** (сортування, приватність) — один ⓘ біля перемикача зі списком усіх варіантів, а не рядок під ним про поточний.
- **`title`** на кнопці — для дрібного уточнення при наведенні, не для того, без чого не обійтись.
- ⓘ не кладуть у `<label>` перед полем: кнопка стала б тим, що підпис позначає. Для галочки — `<div className="flex items-center gap-1"><label>…</label><InfoTip>…</InfoTip></div>`.

`bun run lint` (`scripts/ui-copy.ts`) не пропускає в розмітці тексту, довшого за 60 символів, поза `InfoTip` і `info`. Якщо перевірка скаржиться, текст ховають або скорочують, а не обходять правило.

Перевірка бачить лише літерали. Опис, що приходить із даних (підпис набору моделей, нотатка до чогось), вона не впіймає — його кладуть за ⓘ самі.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
