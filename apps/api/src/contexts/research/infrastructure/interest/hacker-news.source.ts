import { Injectable } from "@nestjs/common";
import { Interest } from "../../domain/interest/interest";
import { InterestHttp, type SourceRead } from "./interest-http";

/**
 * Скільки уваги тема набрала на Hacker News: сума балів дописів за добу, у
 * назві яких вона згадана.
 *
 * Бали, а не кількість дописів: десять посилань, за які ніхто не проголосував,
 * — це спам, а одне на тисячу балів — те, про що говорила вся стрічка.
 *
 * Шукається фразою цілими словами і лише в назві. Без цього Algolia шукає з
 * префіксом і з помилками, і «bun» знаходить «Bunker», «Bunny» і «bundling».
 */

const SEARCH = "https://hn.algolia.com/api/v1/search_by_date";

/** Більше Algolia за один запит не віддає — і не гортає далі. */
const PAGE = 1000;

/**
 * Скільки запитів дозволено на один ряд.
 *
 * Дуже загальне слово («AI») за два роки — десятки тисяч дописів і десятки
 * запитів. Далі це вже не тема, а весь Hacker News.
 */
const MAX_REQUESTS = 150;

type Reply = { nbHits?: number; hits?: { created_at_i?: number; points?: number | null }[] };

@Injectable()
export class HackerNewsSource {
  async read(phrase: string, from: number, to: number, signal?: AbortSignal): Promise<SourceRead> {
    const perDay = new Map<number, number>();
    const budget = { left: MAX_REQUESTS };
    await this.collect(phrase, from * 86_400, (to + 1) * 86_400, perDay, budget, signal);

    // Hacker News видно цілком: доба без дописів — це прочитаний нуль, а не пропуск.
    const points = [];
    for (let day = from; day <= to; day += 1) points.push({ day, value: perDay.get(day) ?? 0 });
    return { points, toDay: to };
  }

  /**
   * Вікно, у якому дописів більше, ніж віддають за раз, ділиться на стільки
   * рівних частин, скільки сторінок у ньому набереться, — з запасом, бо дописи
   * лягають нерівно.
   */
  private async collect(
    phrase: string,
    start: number,
    end: number,
    perDay: Map<number, number>,
    budget: { left: number },
    signal?: AbortSignal,
  ): Promise<void> {
    if (budget.left <= 0) throw new Error("тема надто загальна для Hacker News — уточніть назву");
    budget.left -= 1;

    const params = new URLSearchParams({
      query: `"${phrase.replaceAll('"', "")}"`,
      tags: "story",
      numericFilters: `created_at_i>=${start},created_at_i<${end}`,
      hitsPerPage: String(PAGE),
      restrictSearchableAttributes: "title",
      queryType: "prefixNone",
      typoTolerance: "false",
      attributesToRetrieve: "created_at_i,points",
      attributesToHighlight: "",
      analytics: "false",
    });
    const { status, body } = await InterestHttp.json<Reply>(`${SEARCH}?${params}`, signal);
    if (status !== 200) throw new Error(`Hacker News відповів ${status}`);

    const hits = body?.hits ?? [];
    const total = body?.nbHits ?? hits.length;
    if (total > hits.length && end - start > 3_600) {
      const parts = Math.max(2, Math.ceil((total / PAGE) * 1.5));
      const step = Math.ceil((end - start) / parts);
      for (let at = start; at < end; at += step) {
        await this.collect(phrase, at, Math.min(end, at + step), perDay, budget, signal);
      }
      return;
    }

    for (const hit of hits) {
      if (!hit.created_at_i) continue;
      const day = Interest.dayOf(hit.created_at_i * 1000);
      perDay.set(day, (perDay.get(day) ?? 0) + (hit.points ?? 0));
    }
  }
}
