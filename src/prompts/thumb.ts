import path from "node:path";

/**
 * Промпт, яким Клод малює мініатюру.
 *
 * Мініатюру робить той самий Remotion, що й відео, і з тієї ж причини, що й
 * сцени: усе намальоване кодом читається однаково на будь-якому екрані, а
 * заголовок виходить справжніми літерами потрібного шрифта. Дифузійна модель
 * тут була б зайвою ланкою — вона все одно не вміє писати кирилицю, і фон від
 * неї доводилось би затемнювати, щоб текст поверх нього хоч якось читався.
 *
 * Головна вимога, з якої випливає решта: мініатюру дивляться завширшки 168
 * пікселів. Це вшестеро менше за макет, і те, що на екрані виглядає «стильно й
 * повітряно», у стрічці перетворюється на сіру пляму.
 */

export type ThumbBrief = {
  title: string;
  description: string;
  slug: string;
  /** Ім'я композиції — з нього робиться id для `<Still>`. */
  compositionId: string;
  srcDir: string;
  /** Сценарій, якщо він уже є: з нього видно, про що відео насправді. */
  scriptPath?: string;
  /** Кадри з готового відео в `public/` — їх можна брати фоном. */
  stills: string[];
  /** Логотипи, які вже лежать у `public/resources/<dir>/logos`. */
  logos: string[];
  variants: number;
  /** Побажання людини після того, як вона побачила попередній варіант. */
  notes?: string;
};

const list = (items: string[]) =>
  items.length ? items.map((i) => `  - ${i}`).join("\n") : "  (none)";

export function thumbDesignPrompt(b: ThumbBrief): string {
  const file = `src/${b.slug}/Thumb.tsx`;
  const stillNames = b.stills.map((s) => path.basename(s));

  return `Design the YouTube thumbnail for this video as a Remotion still.

TITLE: ${b.title}
ABOUT: ${b.description}

Read CLAUDE.md first — palette, shared components and the rules of this repository come
from there. Then read src/thumbnail/props.ts (the props contract) and
src/thumbnail/Thumbnail.tsx (the generic fallback), and at least one existing scene file
under src/ to see how components in src/shared/ are actually used.
${b.scriptPath ? `Skim ${b.scriptPath} — it tells you what the video really promises.\n` : ""}
Create ${file}:

- \`export const Thumb: React.FC<ThumbProps>\` importing the type from "../thumbnail/props".
- The frame is exactly 1280x720. Design for it edge to edge; nothing important within
  24px of any edge, and keep the BOTTOM-RIGHT corner clear — YouTube stamps the duration
  badge over it, and the red progress bar covers the bottom edge on watched videos.
- \`variant\` in props selects between ${b.variants} genuinely different layouts,
  numbered 0..${b.variants - 1}. Different means different: composition, focal point and
  colour temperature, not the same picture with the headline moved 40px.
- Register it in src/Root.tsx as
  \`<Still id="Thumb${b.compositionId}" component={Thumb} width={1280} height={720} defaultProps={...} />\`
  next to the compositions already there. Import the props type, not a duplicate of it.

READABILITY IS THE WHOLE JOB. The thumbnail is seen 168px wide on a phone — six times
smaller than you are designing it. Therefore:

- NEVER set a fixed font-size on the headline. The text arrives as a prop and is a
  different length every time — three words today, nine tomorrow. Use fitText() from
  src/thumbnail/fit.ts: give it a box, it returns the largest size that fits and the
  wrapped lines. src/thumbnail/Thumbnail.tsx shows the exact pattern. A headline that
  runs off the frame is the single worst thing this composition can do, and a hardcoded
  fontSize guarantees it eventually.
- Give the headline the biggest box in the frame — roughly half its area — so fitText has
  room to stay large. Aim for 110-150px on a short headline; at 168px wide on a phone that
  is still only ~18px on screen.
- The frame gets overflow: "hidden" — a still is not a scrollable page.
- Use F.display from src/shared/theme (Montserrat ExtraBold, has Cyrillic). Never F.bold
  for a headline: the brand face is Latin-only and Ukrainian text silently falls back to a
  serif. F.mono and F.regular are fine for small marks like a badge.
- The headline text does not have to repeat the video title, and usually should not: the
  full title is already printed next to the thumbnail in the feed. Say the promise in as
  few words as the layout can hold at a large size.
- Contrast is not a gradient. Put the type on a solid or near-solid plate, or give it a
  hard dark shadow plus \`WebkitTextStroke\`. Thin type over a busy photo is unreadable at
  any size; over a photo it needs a plate.
- Two colours plus the accent, no more. Big shapes. A thumbnail is a poster, not a slide.
- No dead space. If half the frame carries nothing but background, the layout is not
  finished: put the headline there, or a shape, or a colour field, or imagery. Empty dark
  areas read as an unloaded image at feed size.
- Variants must differ in COMPOSITION, not in decoration. Moving the same headline block
  and swapping a row of labels for a row of dots is one layout, not three. Change what
  occupies the frame: headline left with art right, headline across the bottom third over
  a full-bleed image, headline centred on a solid colour field, and so on.

WHAT YOU CAN DRAW WITH:
- Everything in src/shared/ that needs no files, plus type, shapes and SVG you write.
- The channel mark: staticFile("brand/ChannelLogo.png") — always present.
- Frames from the finished video, already copied into public/ for you:
${list(stillNames.map((n) => `staticFile("thumb/${b.slug}/${n}")`))}
- Logos on disk:
${list(b.logos)}
- \`<Img>\` from remotion, never a plain <img>: it holds delayRender() until the image is
  decoded, and a plain tag captures an empty frame.

There is no image generation in this pipeline. Do not invent asset paths and do not
reference files that are not listed above — a missing file is a hard render failure, not a
blank space.

The props are passed per render: title, subtitle, badge, accent, logo, variant. Read them,
do not hardcode the text — the headline gets edited afterwards without touching your code.
${b.notes ? `\nWHAT TO CHANGE, from the person who saw the last render:\n${b.notes}\n` : ""}
Do not touch CLAUDE.md. The thumbnail is not a shared component and does not belong in
its registry — that table is for things other videos reuse.

Finally run \`npm run lint\` and keep fixing until it passes — no \`any\`, no ts-ignore. A
still gets rendered from your component the second you stop, and every variant must build.`;
}

/**
 * Три варіанти заголовка від моделі.
 *
 * Викликається на вимогу, з панелі кроку: типово мініатюра бере назву задачі, і
 * платити за виклик щоразу немає за що.
 */
export type TitlesBrief = {
  title: string;
  description: string;
  /** Початок сценарію — з нього видно і мову, і про що це насправді. */
  excerpt: string;
  current: string;
};

export function thumbTitlesPrompt(b: TitlesBrief): string {
  return `Ти придумуєш текст для мініатюри YouTube-відео.

Робоча назва: ${b.title}
Опис: ${b.description}
Поточний варіант на мініатюрі: ${b.current}

Початок сценарію:
"""
${b.excerpt}
"""

Дай РІВНО ТРИ варіанти заголовка для мініатюри.

Вимоги:
- тією ж мовою, що й сценарій вище;
- не більше 5 слів і не більше 34 символів кожен — довше фізично не влазить у два рядки;
- без крапки в кінці, без лапок, без емодзі, без ВЕЛИКИХ ЛІТЕР суцільно;
- обіцянка має відповідати сценарію: конкретика, а не «шокуюча правда» й «те, що від вас приховують»;
- три варіанти мають бути різними за кутом, а не переказом одного.

Останнім рядком відповіді виведи JSON-масив рівно з трьох рядків і нічого більше:
["перший","другий","третій"]`;
}
