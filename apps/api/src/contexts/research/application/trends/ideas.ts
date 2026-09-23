import { config } from "../../../../platform/config";
import { callModel } from "../../../assistant/public-api";
import { trendIdeasPrompt } from "./ideas-prompt";
import type { Phrase } from "../../domain/trends/phrases";
import type { ScoredVideo } from "../../domain/trends/score";

/**
 * Необов'язковий останній крок: назвати теми словами.
 *
 * Свідомо влаштовано так, що без нього нічого не ламається. Уся дошка —
 * відхилення, швидкість, повторювані фрази — це арифметика над числами, які
 * YouTube і так віддає, і вона працює однаково при вимкненій моделі, на
 * вичерпаних лімітах і без інтернету до Anthropic. Модель тут не рахує й не
 * вирішує: вона читає готовий список і пропонує формулювання, яке людина
 * інакше склала б сама.
 *
 * Тому вмикається це окремим рядком у конфігу й типово вимкнене. Ціна питання
 * — один виклик на натискання, і платити за нього щоразу, коли просто
 * заглядаєш на дошку, немає за що.
 */

export const ideasEnabled = (): boolean => config.trends?.ideas?.enabled === true;

export type Idea = {
  title: string;
  /** У чому кут — одне речення. */
  angle: string;
  /** З чого в даних це випливає. Без цього ідея нічим не відрізняється від вигаданої. */
  why: string;
};

/** Скільки матеріалу віддаємо моделі. Більше — це вже не бриф, а звіт. */
const HITS = 20;
const PHRASES = 15;

const outlierText = (v: ScoredVideo) => (v.outlier ? `${v.outlier.toFixed(1)}x` : "unknown");

const ageText = (v: ScoredVideo) => {
  const days = Math.round(v.ageHours / 24);
  if (days <= 0) return "today";
  return days === 1 ? "yesterday" : `${days} days ago`;
};

export async function suggestIdeas(input: {
  niche: string;
  videos: ScoredVideo[];
  phrases: Phrase[];
  count?: number;
  signal?: AbortSignal;
  /**
   * Звідки кликати модель — з відео-аппи каналу: Claude Code читає її
   * `CLAUDE.md`, і ідеї мають бути під нішу цього каналу, а не сусіднього.
   */
  cwd: string;
}): Promise<Idea[]> {
  const count = input.count ?? 6;

  const prompt = trendIdeasPrompt({
    niche: input.niche,
    count,
    hits: input.videos.slice(0, HITS).map((v) => ({
      title: v.title,
      channel: v.channelTitle,
      outlier: outlierText(v),
      age: ageText(v),
    })),
    phrases: input.phrases.slice(0, PHRASES).map((p) => ({
      text: p.text,
      videos: p.videos,
      channels: p.channels,
    })),
  });

  const res = await callModel(
    // Задачі тут немає й бути не може: тема ще не стала відео. Через це виклик
    // не лягає в `claude_calls` — рахувати його нема до чого.
    { key: "script", jobId: null, signal: input.signal ?? new AbortController().signal, cost: () => {} },
    "trend-ideas",
    null,
    {
      prompt,
      profile: "script",
      needs: "text",
      cwd: input.cwd,
      // Уся фактура вже в промпті. Диск і мережа тут тільки додали б моделі
      // спокуси дописати те, чого в даних немає.
      tools: "none",
      timeoutMs: 300_000,
      override: config.trends?.ideas?.model
        ? { model: config.trends.ideas.model, effort: config.trends.ideas.effort ?? null }
        : null,
    },
  );

  return parseIdeas(res.result);
}

/**
 * Витягти масив із відповіді.
 *
 * Модель майже завжди додає щось поза JSON — це нормально й не привід валити
 * панель. Беремо перший масив у тексті й терпимо решту.
 */
export function parseIdeas(text: string): Idea[] {
  const match = /\[[\s\S]*\]/.exec(text);
  if (!match) return [];

  try {
    const parsed: unknown = JSON.parse(match[0]);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null)
      .map((v) => ({
        title: String(v.title ?? "").trim(),
        angle: String(v.angle ?? "").trim(),
        why: String(v.why ?? "").trim(),
      }))
      .filter((idea) => idea.title.length > 0);
  } catch {
    return [];
  }
}
