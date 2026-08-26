import type { ScoredVideo } from "./score";

/**
 * Про що зараз говорять — підрахунком словосполучень, без жодної моделі.
 *
 * Список окремих відео відповідає на питання «що вистрілило», але не на
 * питання «про що». Тему видно тільки тоді, коли кілька різних каналів
 * говорять одне й те саме різними словами, і саме це тут і шукається: не сенс,
 * а повторюваність.
 *
 * Це навмисно тупий підрахунок n-грам, а не ембеддинги й не кластеризація. У
 * межах однієї ніші люди називають ті самі речі тими самими словами, тож
 * дешевий спосіб дає майже те саме, що дорогий, — і працює на будь-якій
 * машині без жодного стороннього сервісу.
 *
 * Вага фрази — не кількість згадок, а сума «жару» відео, у яких вона є. Три
 * прохідні ролики з тим самим словом у назві не мають переважити один вибух:
 * нас цікавить, де тема зайшла, а не де її просто вимовили.
 */

/**
 * Слова, які нічого не кажуть про тему.
 *
 * Тут лише службові: прийменники, займенники, зв'язки. Оцінних — best, top,
 * new, ultimate — свідомо немає, хоч вони й найчастіші в назвах: це частина
 * теми («best ai tools»), і викидати їх означало б розривати фразу навпіл.
 */
const STOP = new Set<string>([
  // українська
  "і", "й", "та", "в", "у", "на", "з", "із", "зі", "за", "до", "від", "по", "при", "про",
  "як", "що", "це", "цей", "ця", "ці", "той", "та", "те", "ті", "для", "не", "ні", "а", "але",
  "або", "чи", "же", "б", "би", "ще", "вже", "тільки", "дуже", "всі", "все", "який", "яка",
  "які", "коли", "де", "чому", "так", "є", "був", "була", "було", "буде", "мене", "мені",
  "мій", "моя", "ваш", "тобі", "ти", "ви", "ми", "вони", "він", "вона", "воно", "свій", "їх",
  "нас", "вам", "нам", "тут", "там", "ось", "цього", "цьому", "щоб", "аби", "через", "після",
  "перед", "над", "під", "між", "без", "проти", "просто", "зараз", "теж", "також",
  // російська
  "и", "во", "со", "из", "к", "ко", "о", "об", "от", "по", "при", "про", "как", "что", "это",
  "этот", "эта", "эти", "тот", "те", "для", "не", "нет", "но", "или", "ли", "же", "бы", "еще",
  "уже", "только", "очень", "все", "всё", "который", "когда", "где", "почему", "так", "есть",
  "был", "была", "было", "будет", "мне", "мой", "моя", "тебе", "вы", "мы", "они", "он", "она",
  "оно", "свой", "их", "нас", "вам", "нам", "здесь", "там", "вот", "чтобы", "через", "после",
  "перед", "над", "под", "между", "без", "против", "просто", "сейчас", "тоже", "также",
  // англійська
  "the", "a", "an", "and", "or", "but", "of", "to", "in", "on", "for", "with", "at", "by",
  "from", "is", "are", "was", "were", "be", "been", "being", "this", "that", "these", "those",
  "it", "its", "i", "you", "we", "they", "he", "she", "my", "your", "our", "their", "how",
  "what", "why", "when", "where", "who", "which", "can", "could", "will", "would", "should",
  "do", "does", "did", "not", "no", "yes", "all", "any", "some", "into", "out", "up", "down",
  "so", "if", "than", "then", "just", "about", "after", "before", "over", "under", "more",
  "much", "very", "as", "am", "have", "has", "had", "there", "here", "now", "one", "two",
  "really", "actually", "literally", "again", "still", "even", "also", "too",
]);

/**
 * Розбір назви на слова.
 *
 * Плюс і решітка лишаються всередині слова навмисно: `c++`, `c#` і `f#` — це
 * назви, а не пунктуація, і без них ніша програмування розсипається на літери.
 */
const WORD = /[\p{L}\p{N}][\p{L}\p{N}+#]*/gu;

const meaningful = (token: string): boolean => {
  if (STOP.has(token)) return false;
  // Однолітерні — шум. Короткі числа теж: «10» у назві означає що завгодно, а
  // от «2026» уже дата й частина теми.
  if (token.length < 2) return false;
  if (/^\d+$/.test(token)) return token.length === 4;
  return true;
};

/**
 * Назва → відрізки з підряд наступних значущих слів.
 *
 * Розриваємо саме на службових словах, а не викидаємо їх мовчки: інакше «ai
 * for beginners» перетворилось би на фразу «ai beginners», якої ніхто не
 * писав. Сусідство має лишатись справжнім, бо саме воно й робить фразу
 * впізнаваною.
 */
export function segments(title: string): string[][] {
  const out: string[][] = [];
  let run: string[] = [];

  for (const match of title.toLowerCase().matchAll(WORD)) {
    const token = match[0];
    if (meaningful(token)) run.push(token);
    else if (run.length) {
      out.push(run);
      run = [];
    }
  }

  if (run.length) out.push(run);
  return out;
}

/** Найдовша фраза, яку рахуємо. Довші вже майже завжди — назва одного відео. */
const MAX_GRAM = 3;

function grams(title: string): Set<string> {
  const out = new Set<string>();

  for (const run of segments(title)) {
    for (let n = 1; n <= MAX_GRAM; n++) {
      for (let i = 0; i + n <= run.length; i++) {
        out.add(run.slice(i, i + n).join(" "));
      }
    }
  }

  return out;
}

export type Phrase = {
  text: string;
  /** У скількох різних відео зустрілась. */
  videos: number;
  /** Сума «жару» цих відео — саме за нею фрази й шикуються. */
  weight: number;
  /** Скільки різних каналів про це говорять. Один канал — це не тема, а автор. */
  channels: number;
  /** Ідентифікатори відео, щоб дошка вміла показати, звідки фраза. */
  ids: string[];
};

export type PhraseOptions = {
  /** Менше цієї кількості відео — збіг, а не тема. */
  minVideos?: number;
  limit?: number;
};

export function phrases(videos: ScoredVideo[], opts: PhraseOptions = {}): Phrase[] {
  const minVideos = opts.minVideos ?? 2;
  const limit = opts.limit ?? 24;

  const found = new Map<string, { weight: number; ids: string[]; channels: Set<string> }>();

  for (const video of videos) {
    for (const gram of grams(video.title)) {
      const entry = found.get(gram) ?? { weight: 0, ids: [], channels: new Set<string>() };
      entry.weight += video.heat;
      entry.ids.push(video.id);
      entry.channels.add(video.channelId);
      found.set(gram, entry);
    }
  }

  const kept = [...found.entries()]
    .filter(([, e]) => e.ids.length >= minVideos)
    .map<Phrase>(([text, e]) => ({
      text,
      videos: e.ids.length,
      weight: e.weight,
      channels: e.channels.size,
      ids: e.ids,
    }));

  return trim(kept)
    .sort((a, b) => b.weight - a.weight || b.videos - a.videos || a.text.length - b.text.length)
    .slice(0, limit);
}

/**
 * Прибрати уламки довших фраз.
 *
 * «claude», «claude code» і «claude code hooks» з однаковою кількістю відео —
 * це одна тема, показана тричі, і два верхні рядки дошки вона з'їдає дарма.
 * Лишаємо найдовший варіант: він і найточніший.
 */
function trim(list: Phrase[]): Phrase[] {
  const byLength = [...list].sort((a, b) => b.text.split(" ").length - a.text.split(" ").length);
  const drop = new Set<string>();

  for (const long of byLength) {
    if (drop.has(long.text)) continue;
    for (const short of list) {
      if (short.text === long.text || drop.has(short.text)) continue;
      if (short.videos !== long.videos) continue;
      if (contains(long.text, short.text)) drop.add(short.text);
    }
  }

  return list.filter((p) => !drop.has(p.text));
}

/** Чи входить коротка фраза в довгу цілими словами, а не як підрядок. */
function contains(long: string, short: string): boolean {
  const a = long.split(" ");
  const b = short.split(" ");
  if (b.length >= a.length) return false;

  for (let i = 0; i + b.length <= a.length; i++) {
    if (b.every((word, j) => a[i + j] === word)) return true;
  }
  return false;
}
