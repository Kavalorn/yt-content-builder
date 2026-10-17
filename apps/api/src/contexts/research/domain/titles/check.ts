/**
 * Оцінка назви до того, як за неї сяде сценарист: чи напишеться з матеріалу
 * змістовний сценарій, що виконає обіцянку назви й кута.
 *
 * Питання не «чи гарна тема», а «чи є чим заплатити за обіцянку». Цікава тема
 * під назвою, що обіцяє більше, ніж є в матеріалі, — це відео з водою або з
 * вигаданими цифрами, і оцінка в нього низька.
 */

import { TitleIdeaRules, type ReadRef, type ResearchText, type TitleBasis } from "./ideas";

const SCORE_MAX = 10;

/** Найбільше пунктів у списках «є» і «бракує»: далі вже не огляд, а переказ. */
const POINTS_MAX = 4;

/** Довший пункт — уже абзац. */
const POINT_MAX = 300;

export type CheckBrief = {
  basis: TitleBasis;
  title: string;
  /** Кут — бриф, з якого писатиметься сценарій. Порожньо — лише назва. */
  description: string;
  /** Скільки хвилин тексту треба наповнити. `null` — не сказали. */
  targetSec: number | null;
  refs: ReadRef[];
  /** Показати моделі референси цілком, а не уривками. */
  fullRefs?: boolean;
  script: string;
  research?: ResearchText | null;
};

export type TitleCheckReply = {
  score: number;
  verdict: string;
  has: string[];
  missing: string[];
  /** Як підсилити назву чи кут; порожньо — нічого міняти не треба. */
  fix: string;
};

const QUESTION: Record<TitleBasis, (minutes: string) => string> = {
  research: (m) =>
    `Can a substantive script${m} be written from the research report above, delivering exactly what the title and the angle promise?`,
  refs: (m) =>
    `Can a substantive script${m} be written from the references above, delivering exactly what the title and the angle promise?`,
  script: () => "The narration above is already written. Does it deliver exactly what the title and the angle promise?",
  title: (m) =>
    `No material was given: the scriptwriter will work from memory and web search. Is the promise of the title and the angle specific enough and deliverable in a substantive script${m}? Name the promises that hinge on fresh numbers or facts nobody has checked yet.`,
};

const SCALE = `SCORE is an integer from 1 to ${SCORE_MAX}:
10 — every promise of the title and the angle is backed by concrete material — numbers, names, mechanisms, examples — enough for the full length without padding;
8 — the core promise is backed; a small gap the scriptwriter closes by narrowing the angle or with common knowledge;
6 — only part of the promise is backed; the title or the angle promises something the material merely touches, so the script would pad or stay vague;
4 — the material is mostly about something else, or too thin for the length;
2 — the title promises what the material does not contain or contradicts: the video would mislead the viewer.
Judge the promise, not the topic: a strong topic under an overpromising title still scores low. Be strict — a 9 or a 10 has to be earned.`;

const FORMAT = `Reply in exactly this format, in Ukrainian, and nothing else:
SCORE: <1-${SCORE_MAX}>
VERDICT: <one sentence, at most 25 words>
HAS: <a promise the material backs, with its concrete fact>
HAS: <…one to ${POINTS_MAX} such lines>
MISSING: <a promise the material does not back, or a gap for the length>
MISSING: <…zero to ${POINTS_MAX} such lines>
FIX: <how to change the title or the angle so the material carries it, with the new title in English — or "—" when nothing needs changing>`;

/** `SCORE: 7`, `**Score:** 7/10`, «ОЦІНКА — 7». */
const SCORE_RE = /^[\s*_>•-]*(?:score|оцінка)[\s*_]*[:=—–-][\s*_]*(\d{1,2})(?:[.,]\d+)?\s*(?:\/\s*10)?/i;

/** Рядок із міткою: `HAS: …`; мітка без тексту відкриває список пунктами нижче. */
const LABEL_RE = /^[\s*_>•-]*(verdict|has|missing|fix)[\s*_]*[:：][\s*_]*(.*)$/i;

const BULLET_RE = /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/;

/** «Нічого міняти» — словами моделі. */
const NOTHING = /^(?:—|-|none|nothing|n\/a|немає|нічого|не треба|не потрібно)\.?$/i;

const clean = (s: string) =>
  s
    .replace(/\*\*|__/g, "")
    .replace(/\s+/g, " ")
    .trim();

const clip = (s: string) => (s.length > POINT_MAX ? `${s.slice(0, POINT_MAX - 1).trimEnd()}…` : s);

export class TitleCheckRules {
  static readonly SCORE_MAX = SCORE_MAX;

  static prompt(b: CheckBrief): string {
    const minutes = b.targetSec ? ` of about ${Math.max(1, Math.round(b.targetSec / 60))} minutes of narration` : "";
    const video = [
      `Title: ${b.title.trim()}`,
      `Angle — the brief the script will be written from: ${b.description.trim() || "(none — only the title)"}`,
    ];
    if (b.targetSec) video.push(`Target length: ${Math.max(1, Math.round(b.targetSec / 60))} minutes`);

    return [
      "You are a YouTube script editor. Before anyone writes the script, judge whether this title and its angle can carry a substantive video — one where every minute carries facts, not padding.",
      `<video>\n${video.join("\n")}\n</video>`,
      ...TitleIdeaRules.material(b),
      QUESTION[b.basis](minutes),
      SCALE,
      FORMAT,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  /** Відповідь моделі — в оцінку. Немає рядка з числом — `null`: без нього решта нічого не варта. */
  static parse(raw: string): TitleCheckReply | null {
    let score: number | null = null;
    const out: TitleCheckReply = { score: 0, verdict: "", has: [], missing: [], fix: "" };
    let section: "has" | "missing" | null = null;

    for (const line of raw.replace(/```[\w-]*/g, "").split(/\r?\n/)) {
      const scored = SCORE_RE.exec(line);
      if (scored) {
        score ??= Math.max(1, Math.min(SCORE_MAX, Number(scored[1])));
        section = null;
        continue;
      }

      const labelled = LABEL_RE.exec(line);
      if (labelled) {
        const label = labelled[1]!.toLowerCase();
        const value = clean(labelled[2] ?? "");
        if (label === "verdict") out.verdict ||= clip(value);
        else if (label === "fix") out.fix ||= NOTHING.test(value) ? "" : clip(value);
        else {
          section = label as "has" | "missing";
          if (value) TitleCheckRules.add(out[section], value);
        }
        continue;
      }

      // Пункти під міткою без тексту: «HAS:» і далі список.
      const bullet = BULLET_RE.exec(line);
      if (bullet && section) TitleCheckRules.add(out[section], clean(bullet[1]!));
    }

    return score === null ? null : { ...out, score };
  }

  private static add(list: string[], value: string): void {
    if (value && !NOTHING.test(value) && list.length < POINTS_MAX) list.push(clip(value));
  }
}
