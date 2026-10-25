import { SCRIPT_BLOCK_MARK, SCRIPT_BLOCK_SPLIT } from "./script";
import { CHARS_PER_SEC } from "./steps";
import type { VoiceTake } from "./wire";

/**
 * Озвучка по частинах у пісочниці голосу.
 *
 * Довгий текст модель постачальника за один запит читає гірше: подача пливе, а
 * один збій коштує всього запису. Тож текст ділиться тим самим рядком `<--->`,
 * що й сценарій відео, на частини по півтори-дві хвилини, і кожна частина —
 * окремий запит зі своєю перевіркою. Склеює їх сервер, як локальна озвучка.
 */

/** Секунди звуку на частину: ціль і стеля. */
export const VOICE_PART_SEC = { target: 105, max: 120 } as const;

/** Із запису, коротшого за це, темп не міряється: на кількох словах він випадковий. */
const PACE_MIN_CHARS = 200;

/** Рядок, що закінчує речення. Решта — заголовок чи перенос: після них не ріжемо. */
const SENTENCE_END = /[.!?…]["'»”)\]]*$/;

/** Межа речення всередині рядка — разом із пробілом, щоб склеїти назад як було. */
const SENTENCE_GAP = /(?<=[.!?…]["'»”)\]]*)([ \t]+)/;

/** Точка після скорочення речення не закінчує. */
const ABBREV = /\b(?:Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|vs|etc|e\.g|i\.e|No|approx)\.$/i;

const BREAK = `\n\n${SCRIPT_BLOCK_MARK}\n\n`;

/** Рядок без кінця речення й не довший за це — заголовок («Chapter 2: The Ship»), а не перенос. */
const HEADING_MAX = 60;

/**
 * Наскільки межа перед заголовком краща за будь-яку іншу — у частках цілі:
 * заради розділу частина може розійтися з рівною десь на чверть. Більше — і
 * «півтори-дві хвилини» перестали б бути правдою.
 */
const HEADING_PULL = 0.25;

/** Шматок тексту й те, що стояло після нього, — щоб зібрати текст назад без змін. */
type Unit = { text: string; sep: string; heading: boolean };

const size = (units: readonly Unit[]) =>
  units.reduce((sum, u, i) => sum + u.text.length + (i < units.length - 1 ? u.sep.length : 0), 0);

/** Рядки секції; рядок без кінця речення липне до наступного. */
function lines(section: string): Unit[] {
  const tokens = section.split(/(\n[ \t]*(?:\n[ \t]*)*)/);
  const out: Unit[] = [];
  for (let i = 0; i < tokens.length; i += 2) {
    const text = tokens[i]!;
    const sep = tokens[i + 1] ?? "";
    const prev = out.at(-1);
    if (prev && !SENTENCE_END.test(prev.text.trimEnd())) {
      prev.text += prev.sep + text;
      prev.sep = sep;
    } else {
      const line = text.trim();
      out.push({ text, sep, heading: line.length <= HEADING_MAX && !SENTENCE_END.test(line) });
    }
  }
  return out;
}

/** Абзац, довший за частину, — по реченнях. */
function sentences(unit: Unit): Unit[] {
  const tokens = unit.text.split(SENTENCE_GAP);
  const out: Unit[] = [];
  for (let i = 0; i < tokens.length; i += 2) {
    const prev = out.at(-1);
    if (prev && ABBREV.test(prev.text)) {
      prev.text += prev.sep + tokens[i]!;
      prev.sep = tokens[i + 1] ?? "";
    } else {
      out.push({ text: tokens[i]!, sep: tokens[i + 1] ?? "", heading: !out.length && unit.heading });
    }
  }
  out.at(-1)!.sep = unit.sep;
  return out;
}

/**
 * Рівно `n` груп поспіль, якомога рівніших і не довших за `max` (довшою буває
 * лише група з однієї одиниці, яку нема де різати); `null` — так не вийде.
 *
 * Не жадібно, як `_pack` у чанкері: жадібний розклад на десяти абзацах по 30 с
 * дає 3+3+3+1, і остання частина звучить пів хвилини. Тут перебір усіх меж
 * динамікою — одиниць сотні, груп десятки, це мілісекунди.
 */
function partition(units: Unit[], n: number, max: number): Unit[][] | null {
  const count = units.length;
  // pos[k] — знаки одиниць до k разом із їхніми роздільниками.
  const pos = [0];
  for (const u of units) pos.push(pos.at(-1)! + u.text.length + u.sep.length);
  const span = (i: number, j: number) => pos[j]! - pos[i]! - units[j - 1]!.sep.length;
  const aim = span(0, count) / n;
  // Межа перед заголовком розділу дешевша: частина й розділ починаються разом.
  const pull = (HEADING_PULL * aim) ** 2;

  // cost[g][j] — найкращий розклад перших j одиниць на g груп; from — де почалась остання.
  const cost = Array.from({ length: n + 1 }, () => new Array<number>(count + 1).fill(Infinity));
  const from = Array.from({ length: n + 1 }, () => new Array<number>(count + 1).fill(-1));
  cost[0]![0] = 0;
  for (let g = 1; g <= n; g++) {
    for (let j = g; j <= count; j++) {
      for (let i = j - 1; i >= g - 1; i--) {
        const len = span(i, j);
        if (len > max && j - i > 1) break;
        const total = cost[g - 1]![i]! + (len - aim) ** 2 - (i > 0 && units[i]!.heading ? pull : 0);
        if (total < cost[g]![j]!) {
          cost[g]![j] = total;
          from[g]![j] = i;
        }
      }
    }
  }
  if (!Number.isFinite(cost[n]![count]!)) return null;

  const groups: Unit[][] = [];
  for (let g = n, j = count; g > 0; g--) {
    const i = from[g]![j]!;
    groups.unshift(units.slice(i, j));
    j = i;
  }
  return groups;
}

function splitSection(section: string, perSec: number): string {
  const target = VOICE_PART_SEC.target * perSec;
  const max = VOICE_PART_SEC.max * perSec;

  const units = lines(section).flatMap((u) => (u.text.length > max ? sentences(u) : [u]));
  const total = size(units);
  // Скільки частин: щоб кожна влізла в межу й була якомога ближче до цілі.
  return balanced(units, Math.max(Math.ceil(total / max), Math.round(total / target) || 1), max)
    .map(joined)
    .join(BREAK);
}

/** Найменше груп, починаючи з `n`, на яке одиниці діляться рівно й не довше за `max`. */
function balanced(units: Unit[], n: number, max: number): Unit[][] {
  // Не ділиться на стільки — одиниці завеликі для рівного поділу — беремо на одну більше.
  for (; ; n++) {
    if (n >= units.length) return units.map((u) => [u]);
    const groups = partition(units, n, max);
    if (groups) return groups;
  }
}

const joined = (g: Unit[]) => g.map((u, i) => u.text + (i < g.length - 1 ? u.sep : "")).join("");

/** Чий темп міряти: модель, голос, клон і швидкість. */
export type PaceOf = { model: string; voice: string | null; clone: string | null; speed: number | null };

export const VoiceParts = {
  /** Частини тексту між рядками `<--->` — так, як їх озвучуватимуть. */
  blocks(text: string): string[] {
    return text
      .replace(/\r\n?/g, "\n")
      .split(SCRIPT_BLOCK_SPLIT)
      .map((b) => b.trim())
      .filter(Boolean);
  },

  /** Знаки, що підуть моделі: без рядків-меж. */
  chars(text: string): number {
    return VoiceParts.blocks(text).reduce((sum, b) => sum + b.length, 0);
  },

  /**
   * Розставляє межі так, щоб кожна частина звучала півтори-дві хвилини.
   *
   * Межі, що вже стоять, лишаються: між ними ділиться лише те, що довше за
   * частину, — тож повторне натискання нічого не міняє, а розділ, відмічений
   * руками, не зіллється з сусіднім. Різати намагається між абзацами; абзац,
   * довший за частину, — між реченнями. Після рядка без кінця речення
   * (заголовок «Chapter 2») межі не буває: він іде з тим, що під ним; а перед
   * заголовком межа ляже охочіше, ніж будь-де, — див. `HEADING_PULL`.
   */
  split(text: string, charsPerSec: number): string {
    return VoiceParts.blocks(text)
      .map((b) => splitSection(b, charsPerSec))
      .join(BREAK);
  },

  /**
   * Текст частини → шматки не довші за `max` знаків, рівні й між реченнями, —
   * коли постачальник не встигає озвучити частину одним запитом. Речення,
   * довше за `max`, лишається цілим: різати посеред речення гірше за довгий запит.
   */
  pieces(text: string, max: number): string[] {
    const units = lines(text.trim()).flatMap(sentences);
    return balanced(units, Math.ceil(size(units) / max), max).map((g) => joined(g).trim());
  },

  /**
   * Знаків на секунду в цієї моделі цим голосом — з того, що вона вже
   * озвучила. Темп у моделей і клонів різний (Fish Audio голосом Julia —
   * 12.7, голосом daniil — 16.5), і загальне число різало б частини на
   * дві з половиною хвилини замість двох. `measured: false` — записів не
   * було, і це число каналу з поправкою на швидкість.
   */
  pace(takes: readonly VoiceTake[], of: PaceOf): { charsPerSec: number; measured: boolean } {
    let chars = 0;
    let sec = 0;
    for (const t of takes) {
      if (t.model !== of.model || (t.clone ?? null) !== of.clone) continue;
      // Клон говорить своїм голосом, хоч би що стояло в полі голосу.
      if (!of.clone && t.voice !== of.voice) continue;
      if ((t.speed ?? 1) !== (of.speed ?? 1)) continue;
      // Паузи між частинами — не мова.
      const spoken = t.parts?.length ? t.parts.reduce((s, p) => s + (p.end - p.start), 0) : t.durationSec;
      const n = VoiceParts.chars(t.text);
      if (!spoken || n < PACE_MIN_CHARS) continue;
      chars += n;
      sec += spoken;
    }
    return sec > 0
      ? { charsPerSec: chars / sec, measured: true }
      : { charsPerSec: CHARS_PER_SEC * (of.speed ?? 1), measured: false };
  },
};
