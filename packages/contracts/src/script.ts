/**
 * Межа блоку сценарію — окремий рядок `<--->`. Блок стає актом відео, а чанкер
 * озвучки (`apps/tts`, `_section_re`) ріже текст саме тут.
 *
 * Рисок може бути й більше: модель і людина пишуть розділювач на око, а не
 * рахують символи. «<---->» від моделі колись не впізнали, і весь сценарій
 * пішов однією секцією. Допуск той самий, що в чанкері: блоки тут мусять
 * збігатися з його секціями, інакше акти зсунуться.
 */
export const SCRIPT_BLOCK_MARK = "<--->";

/** Рядок, у якому лише межа. Без `g` — для `split`; для заміни — `new RegExp(…, "gm")`. */
export const SCRIPT_BLOCK_SPLIT = /^[ \t]*<-{3,}>[ \t]*$/m;

/** Пара `{як пишеться|як читається}`: жодна половина не містить дужок, риски й переносу. */
const SPEECH_PAIR = /\{([^{}|\n]+)\|([^{}|\n]+)\}/g;
/** Що лишилось від пари, яка не склалась: голос прочитав би це як є. */
const PAIR_DEBRIS = /[{}|]/g;

/**
 * Пари «як пишеться | як читається» в сценарії: `{GPT-5.5|G P T five point five}`,
 * `{1983|nineteen eighty-three}`.
 *
 * Сценарій пишеться для голосу: числа словами, абревіатури по літерах. Субтитрам
 * і всьому, що читають очима, потрібен звичайний запис, а з вимови його без моделі
 * не відновити: «one» — число чи займенник, «two point zero» — версія чи дріб.
 * Тож сценарист пише обидва одразу, і лише там, де вони розходяться. Голос
 * (`apps/tts`, `normalize_text`) бере праву половину, субтитри — ліву; та сама
 * заміна там, щоб довжина блоку тут і в чанкері рахувалась однаково.
 */
export const SpeechPairs = {
  /** Те, що прочитає голос. Довжину блоку чанкер міряє саме по ньому. */
  spoken(text: string): string {
    return text.replace(SPEECH_PAIR, (_, _written: string, spoken: string) => spoken.trim());
  },

  /** Те, що бачить глядач. */
  written(text: string): string {
    return text.replace(SPEECH_PAIR, (_, written: string) => written.trim());
  },

  has(text: string): boolean {
    return text.replace(SPEECH_PAIR, "\0").includes("\0");
  },

  /** Різні пари тексту — по одній на вимову, у порядку першої появи. */
  list(text: string): { written: string; spoken: string }[] {
    const seen = new Map<string, string>();
    for (const m of text.matchAll(SPEECH_PAIR)) {
      const spoken = m[2]!.trim();
      if (!seen.has(spoken)) seen.set(spoken, m[1]!.trim());
    }
    return [...seen].map(([spoken, written]) => ({ written, spoken }));
  },

  /** Пари, що не склались: шматок навколо кожної зайвої дужки чи риски. */
  faults(text: string): string[] {
    const rest = text.replace(SPEECH_PAIR, (m) => " ".repeat(m.length));
    return [...rest.matchAll(PAIR_DEBRIS)].map((m) =>
      text
        .slice(Math.max(0, m.index - 25), m.index + 25)
        .replace(/\s+/g, " ")
        .trim(),
    );
  },

  /** Шаблон пари — для коду, що ріже текст сам (субтитри). Із `g`: перед `exec` скидати `lastIndex`. */
  pattern(): RegExp {
    return new RegExp(SPEECH_PAIR.source, "g");
  },
};

/**
 * Скільки посилань у «Референсах» на одне відео.
 *
 * Кожне — окремий похід у мережу перед сценарієм, і на двадцяти посиланнях
 * він починався б за півгодини після натискання кнопки. Форма знає межу, щоб
 * «додати всі» знайдені не довело до відмови при створенні задачі.
 */
export const REFS_MAX = 12;
