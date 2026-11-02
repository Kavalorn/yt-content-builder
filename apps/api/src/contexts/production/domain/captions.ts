import { SCRIPT_BLOCK_SPLIT, SpeechPairs } from "@ycb/contracts";
import type { Cue } from "./parse/toon";

/** Два рядки по 42 знаки — звична межа субтитрів: так вони не закривають пів кадру. */
const LINE_MAX = 42;
/** Із запасом: на двох рівних половинах довшою виходить то одна, то друга. */
const CUE_MAX = LINE_MAX * 2 - 4;
/** Довше субтитр висить, коли голос уже далеко. */
const CUE_MAX_SEC = 6;
/** Коротший субтитр не встигають прочитати. */
const CUE_MIN_SEC = 1.2;
/** Скільки субтитр лишається після останнього слова, коли далі тиша. */
const HOLD_SEC = 0.6;
/** Щоб два субтитри не стикались у той самий кадр. */
const GAP_SEC = 0.04;
/** Шматок речення, коротший за це, — сирота: окремим субтитром його не лишаємо. */
const PIECE_MIN = 16;
/** На скільки слів уперед шукати, де сценарій і `.toon` знову збіглись. */
const RESYNC = 12;
/** Менше спільних слів — озвучено вже не цей текст. */
const MATCH_MIN = 0.8;

const SENTENCE_END = /[.!?…]["'”’»)\]]*$/;
const CLAUSE_END = /[,;:—–-]["'”’»)\]]*$/;
/** Крапка після скорочення речення не закінчує — як у чанкера озвучки. */
const ABBREV_END = /\b(?:Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Fig|vs|approx|e\.g|i\.e|etc|a\.m|p\.m|U\.S)\.$/;
/** Абревіатура, розписана для голосу по літерах: «A P I». */
const SPELLED = /\b[A-Z](?: [A-Z]){1,5}s?\b/g;
const NUMBER_WORD =
  "(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|" +
  "seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:-\\w+)?";
/** Число, написане для голосу: «nineteen eighty-three», «five percent», «two point zero». */
const SPELLED_NUMBER = new RegExp(
  `\\b${NUMBER_WORD}(?: (?:${NUMBER_WORD}|hundred|thousand|million|billion|trillion|percent|point))+\\b`,
  "gi",
);
/** Пара на місці, поки текст ріжеться на слова: без пробілів усередині. */
const SLOT = /\u0001(\d+)\u0002/g;

/** Слово сценарію: як його показати, як його вимовлено і коли. */
type Unit = {
  written: string;
  spoken: string[];
  /** Межа після слова: кінець речення чи абзацу — субтитр через неї не йде. */
  stop: boolean;
  start: number | null;
  end: number | null;
};

export type CaptionCue = { start: number; end: number; text: string };

/** Субтитри відео: стан і для кроку публікації, і для панелі. */
export type CaptionsState = {
  /** `.srt` поруч зі сценарієм; `null` — не склався. */
  file: string | null;
  language: string;
  cues: number;
  /** Коли доріжка лягла на YouTube; `null` — ще ні. */
  at: number | null;
  /** Чому не склались чи не лягли — словами. */
  problem: string | null;
  /** Причина в згоді каналу: допоможе лише перепідключення. */
  consent?: boolean;
};

/**
 * Субтитри з тексту сценарію й часу слів озвучки.
 *
 * Текст — ліва половина пар `{як пишеться|як читається}`, час — `.toon`, де
 * кожне слово начитки вирівняне по аудіо. Начитка — це права половина пар,
 * пропущена ще й крізь словник вимови сервісу озвучки («JSON» → «jason»), тож
 * слова зіставляються не один в один, а з пошуком, де вони знову збіглись.
 * Голос стоїть у відео з першого кадру, тож час начитки — це час ролика.
 */
export class Captions {
  static readonly LINE_MAX = LINE_MAX;

  /**
   * Сценарій, написаний ще без пар: числа словами й «A P I» пішли б у
   * субтитри як є, а це гірше за автоматичні субтитри YouTube.
   */
  static legacy(script: string): boolean {
    if (SpeechPairs.has(script)) return false;
    return (script.match(SPELLED)?.length ?? 0) + (script.match(SPELLED_NUMBER)?.length ?? 0) >= 3;
  }

  /** `Error` — коли сценарій розійшовся з озвученим настільки, що час уже не його. */
  static build(script: string, words: Cue[]): CaptionCue[] {
    const units = Captions.units(script);
    if (units.length === 0) return [];
    const matched = Captions.align(units, words);
    if (matched < MATCH_MIN) {
      throw new Error(
        `сценарій розійшовся з озвученим: збіглось ${Math.round(matched * 100)}% слів — переозвучте змінене`,
      );
    }
    Captions.fill(units);
    return Captions.timed(Captions.sentences(units).flatMap((s) => Captions.split(s)));
  }

  static srt(cues: CaptionCue[]): string {
    return cues.map((c, i) => `${i + 1}\n${Captions.stamp(c.start)} --> ${Captions.stamp(c.end)}\n${c.text}\n`).join("\n");
  }

  /** Розрив рядка там, де обидва рядки найближчі за довжиною; після розділового знака — охочіше. */
  static lines(text: string): string {
    if (text.length <= LINE_MAX) return text;
    let best = -1;
    let cost = Infinity;
    for (let at = text.indexOf(" "); at !== -1; at = text.indexOf(" ", at + 1)) {
      const longer = Math.max(at, text.length - at - 1);
      const c = longer - (CLAUSE_END.test(text.slice(0, at)) ? 6 : 0);
      if (c < cost) {
        cost = c;
        best = at;
      }
    }
    return best === -1 ? text : `${text.slice(0, best)}\n${text.slice(best + 1)}`;
  }

  /**
   * Слова сценарію. Пару спершу ховаємо в мітку без пробілів, тож
   * `{Apache 2.0|Apache two point zero},` лишається одним словом «Apache 2.0,» —
   * разом із розділовим знаком, що прилип до дужки.
   */
  private static units(script: string): Unit[] {
    const pairs: { written: string; spoken: string }[] = [];
    const text = script
      .split(SCRIPT_BLOCK_SPLIT)
      .join("\n\n")
      .replace(SpeechPairs.pattern(), (_, written: string, spoken: string) => {
        pairs.push({ written: written.trim(), spoken: spoken.trim() });
        return `\u0001${pairs.length - 1}\u0002`;
      });

    const units: Unit[] = [];
    for (const m of text.matchAll(/(\S+)(\s*)/g)) {
      const token = m[1]!;
      const written = token.replace(SLOT, (_, i: string) => pairs[Number(i)]!.written);
      const spoken = token
        .replace(SLOT, (_, i: string) => pairs[Number(i)]!.spoken)
        .split(/\s+/)
        .filter(Boolean);
      // Кінець речення — за вимовою: ліва половина `{U.S.|U S}` крапкою речення не закінчує.
      const last = spoken.at(-1) ?? written;
      const stop = m[2]!.includes("\n") || (SENTENCE_END.test(last) && !ABBREV_END.test(last));
      units.push({ written, spoken, stop, start: null, end: null });
    }
    return units;
  }

  /** Час кожному слову з `.toon`. Повертає, яку частку слів знайдено дослівно. */
  private static align(units: Unit[], words: Cue[]): number {
    const said = units.flatMap((u) => u.spoken.map((text) => ({ unit: u, key: Captions.key(text) })));
    const heard = words.map((w) => ({ ...w, key: Captions.key(w.text) }));
    const same = (a: number, b: number) => {
      const key = said[a]?.key;
      return Boolean(key) && key === heard[b]?.key;
    };
    // Збіг одного слова — ще не збіг: «the» є в кожному реченні. Потрібне й наступне.
    const anchor = (a: number, b: number) =>
      same(a, b) && (a + 1 >= said.length || b + 1 >= heard.length || same(a + 1, b + 1));
    const place = (from: number, to: number, start: number, end: number) => {
      for (let k = from; k < to; k++) {
        const u = said[k]!.unit;
        u.start = u.start === null ? start : Math.min(u.start, start);
        u.end = u.end === null ? end : Math.max(u.end, end);
      }
    };

    let i = 0;
    let j = 0;
    let matched = 0;
    while (i < said.length && j < heard.length) {
      if (same(i, j)) {
        place(i, i + 1, heard[j]!.start, heard[j]!.end);
        matched++;
        i++;
        j++;
        continue;
      }
      const skip = Captions.resync(anchor, i, j);
      // Ніде не збіглось — вважаємо, що це те саме слово, сказане інакше.
      const [di, dj] = skip ?? [1, 1];
      if (dj > 0) place(i, i + di, heard[j]!.start, heard[j + dj - 1]!.end);
      i += di;
      j += dj;
    }
    const countable = said.filter((s) => s.key).length;
    return countable === 0 ? 1 : matched / countable;
  }

  /** Найближча точка, де сценарій і начитка знову йдуть разом: `[слів сценарію, слів начитки]` до неї. */
  private static resync(anchor: (a: number, b: number) => boolean, i: number, j: number): [number, number] | null {
    for (let d = 1; d <= RESYNC * 2; d++) {
      for (let di = 0; di <= Math.min(d, RESYNC); di++) {
        const dj = d - di;
        if (dj <= RESYNC && anchor(i + di, j + dj)) return [di, dj];
      }
    }
    return null;
  }

  /** Слово без часу (у начитці його не знайшлось) стає на межу між сусідами. */
  private static fill(units: Unit[]): void {
    let last: number | null = null;
    for (const u of units) {
      if (u.start === null || u.end === null) {
        u.start = u.end = last;
      } else {
        last = u.end;
      }
    }
    let next: number | null = null;
    for (let k = units.length - 1; k >= 0; k--) {
      const u = units[k]!;
      if (u.start === null || u.end === null) u.start = u.end = next ?? 0;
      next = u.start;
    }
  }

  private static sentences(units: Unit[]): Unit[][] {
    const out: Unit[][] = [];
    let current: Unit[] = [];
    for (const u of units) {
      current.push(u);
      if (u.stop) {
        out.push(current);
        current = [];
      }
    }
    if (current.length) out.push(current);
    return out;
  }

  /**
   * Речення, що не влазить у субтитр, — навпіл, і так доти, доки влізе. Межа —
   * там, де половини найрівніші, охочіше після коми чи тире, і ніколи не так,
   * щоб збоку лишилось одне-два слова.
   */
  private static split(units: Unit[]): Unit[][] {
    const text = Captions.text(units);
    const sec = units.at(-1)!.end! - units[0]!.start!;
    if (units.length < 2 || (text.length <= CUE_MAX && sec <= CUE_MAX_SEC)) return [units];

    let best = 1;
    let cost = Infinity;
    for (let s = 1; s < units.length; s++) {
      const left = Captions.text(units.slice(0, s)).length;
      const right = text.length - left - 1;
      let c = Math.abs(left - right) / text.length;
      if (CLAUSE_END.test(units[s - 1]!.written)) c -= 0.35;
      if (Math.min(left, right) < PIECE_MIN) c += 1;
      if (c < cost) {
        cost = c;
        best = s;
      }
    }
    return [...Captions.split(units.slice(0, best)), ...Captions.split(units.slice(best))];
  }

  /** Субтитр тримається до наступного, якщо пауза коротка, і не менше, ніж його встигнуть прочитати. */
  private static timed(pieces: Unit[][]): CaptionCue[] {
    const cues = pieces.map((p) => ({
      start: p[0]!.start!,
      end: p.at(-1)!.end!,
      text: Captions.lines(Captions.text(p)),
    }));
    return cues.map((c, k) => {
      const next = cues[k + 1]?.start ?? Infinity;
      const wanted = Math.max(c.end + HOLD_SEC, c.start + CUE_MIN_SEC);
      const end = Math.min(wanted, next - GAP_SEC);
      return { ...c, end: Math.max(end, c.start + 0.1) };
    });
  }

  private static text(units: Unit[]): string {
    return units.map((u) => u.written).join(" ");
  }

  /** Слово для порівняння: без регістру й розділових — у `.toon` вони ті самі, але не завжди. */
  private static key(word: string): string {
    return word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  }

  private static stamp(sec: number): string {
    const ms = Math.max(0, Math.round(sec * 1000));
    const pad = (n: number, w = 2) => String(n).padStart(w, "0");
    return `${pad(Math.floor(ms / 3_600_000))}:${pad(Math.floor(ms / 60_000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
  }
}
