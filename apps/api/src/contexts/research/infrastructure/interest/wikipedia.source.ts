import { Injectable } from "@nestjs/common";
import { Interest } from "../../domain/interest/interest";
import { InterestHttp, type SourceRead } from "./interest-http";

/**
 * Перегляди статті англійської Вікіпедії — найближче до «скільки людей про
 * це шукали», що віддають безкоштовно й без ключа.
 *
 * Англійської — бо аудиторія каналів англомовна, і саме там стаття про
 * технологію з'являється першою й читається найбільше. Рахуються лише люди
 * (`user`): пошукових роботів Вікімедіа відділяє сама.
 */

const WIKI_API = "https://en.wikipedia.org/w/api.php";
const PAGEVIEWS = "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user";

export type WikiArticle = { title: string; description: string | null; url: string };

type Page = {
  title: string;
  index?: number;
  missing?: boolean;
  invalid?: boolean;
  description?: string;
  pageprops?: { disambiguation?: string };
};

type QueryReply = { query?: { pages?: Page[] } };

type ViewsReply = { items?: { timestamp: string; views: number }[] };

export const articleUrl = (title: string) =>
  `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`;

/** `2026092000` → номер доби. */
const dayOfStamp = (stamp: string): number =>
  Interest.dayOf(Date.UTC(Number(stamp.slice(0, 4)), Number(stamp.slice(4, 6)) - 1, Number(stamp.slice(6, 8))));

@Injectable()
export class WikipediaSource {
  /**
   * Статті за словами — щоб людина обрала потрібну.
   *
   * Сторінки неоднозначності відкидаються: «React» — це перелік усього, що так
   * називається, і її перегляди не про бібліотеку.
   */
  async search(query: string, signal?: AbortSignal): Promise<WikiArticle[]> {
    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: query,
      gsrlimit: "8",
      prop: "description|pageprops",
      ppprop: "disambiguation",
      format: "json",
      formatversion: "2",
    });
    const { status, body } = await InterestHttp.json<QueryReply>(`${WIKI_API}?${params}`, signal);
    if (status !== 200) throw new Error(`Вікіпедія відповіла ${status}`);

    return (body?.query?.pages ?? [])
      .filter((p) => p.pageprops?.disambiguation === undefined)
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .slice(0, 5)
      .map((p) => ({ title: p.title, description: p.description ?? null, url: articleUrl(p.title) }));
  }

  /**
   * Назва статті так, як її знає Вікіпедія, — через перенаправлення.
   *
   * Перегляди рахуються окремо для кожної назви, і «ReactJS», що веде на
   * «React (software)», своїх переглядів майже не має.
   */
  async resolve(title: string, signal?: AbortSignal): Promise<string> {
    const params = new URLSearchParams({
      action: "query",
      titles: title,
      redirects: "1",
      prop: "pageprops",
      ppprop: "disambiguation",
      format: "json",
      formatversion: "2",
    });
    const { status, body } = await InterestHttp.json<QueryReply>(`${WIKI_API}?${params}`, signal);
    if (status !== 200) throw new Error(`Вікіпедія відповіла ${status}`);

    const page = body?.query?.pages?.[0];
    if (!page || page.missing || page.invalid) throw new Error(`статті «${title}» у Вікіпедії немає`);
    if (page.pageprops?.disambiguation !== undefined) {
      throw new Error(`«${page.title}» — сторінка неоднозначності, оберіть конкретну статтю`);
    }
    return page.title;
  }

  /** 404 тут — «переглядів за ці дні немає», а не помилка: так буває з новою статтею. */
  async read(article: string, from: number, to: number, signal?: AbortSignal): Promise<SourceRead> {
    const name = encodeURIComponent(article.replaceAll(" ", "_"));
    const url = `${PAGEVIEWS}/${name}/daily/${Interest.stamp(from)}00/${Interest.stamp(to)}00`;
    const { status, body } = await InterestHttp.json<ViewsReply>(url, signal);
    if (status === 404) return { points: [], toDay: null };
    if (status !== 200) throw new Error(`статистика Вікіпедії відповіла ${status}`);

    const points = (body?.items ?? [])
      .map((item) => ({ day: dayOfStamp(item.timestamp), value: item.views }))
      .filter((p) => p.day >= from && p.day <= to);
    const toDay = points.length ? Math.max(...points.map((p) => p.day)) : null;
    return { points, toDay };
  }
}
