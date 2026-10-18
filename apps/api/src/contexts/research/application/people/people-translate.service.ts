import { Injectable } from "@nestjs/common";
import type { PeopleQuote, PeopleTranslation } from "@ycb/contracts";
import { PostTranslation } from "../../domain/people/translation";
import { PeopleRepository, type FeedPostRow, type TranslationRow } from "../../infrastructure/people/people.repository";
import { SummaryModelService } from "../news/summary/summary-model.service";
import { TurnQueue } from "../news/summary/turn-queue";
import { ResearchError } from "../research.error";
import { TextModelService } from "../text-model/text-model.service";

/** Як у змістів новин: кілька кнопок підряд не піднімуть кілька процесів моделі. */
const PARALLEL = 2;

/**
 * Переклад поста українською — кнопкою біля нього.
 *
 * Модель — та сама, що складає короткий зміст новин (вибір у «Статтях»): це
 * та сама коротка текстова робота, і другий перемикач моделі нічого б не
 * дав. Переклад спільний для всіх каналів і лежить, доки лежить пост; пост
 * відредагували — старий переклад уже не про той текст, кнопка складе новий.
 */
@Injectable()
export class PeopleTranslateService {
  private readonly queue = new TurnQueue(PARALLEL);
  /** Друга кнопка чекає на першу, а не кличе модель ще раз. */
  private readonly running = new Map<string, Promise<PeopleTranslation>>();

  constructor(
    private readonly people: PeopleRepository,
    private readonly model: SummaryModelService,
    private readonly models: TextModelService,
  ) {}

  /** Готові переклади сторінки — лише ті, що з нинішнього тексту. */
  translationsOf(posts: { id: string; text: string }[]): Map<string, PeopleTranslation> {
    const texts = new Map(posts.map((p) => [p.id, p.text]));
    return new Map(
      this.people
        .translations(posts.map((p) => p.id))
        .filter((row) => texts.get(row.postId) === row.source)
        .map((row) => [row.postId, PeopleTranslateService.toWire(row)]),
    );
  }

  /** Готовий — одразу; немає чи застарів — скласти. `force` — скласти заново. */
  translate(id: string, force = false): Promise<PeopleTranslation> {
    const post = this.people.post(id);
    if (!post) return Promise.reject(new ResearchError("поста вже немає — стрічка його прибрала", 404));

    if (!force) {
      const ready = this.translationsOf([post]).get(id);
      if (ready) return Promise.resolve(ready);
    }

    const pending = this.running.get(id);
    if (pending) return pending;
    const job = this.queue.run(() => this.compose(post)).finally(() => this.running.delete(id));
    this.running.set(id, job);
    return job;
  }

  private async compose(post: FeedPostRow): Promise<PeopleTranslation> {
    const usable = await this.model.usable();
    const quote = PeopleTranslateService.quote(post);
    const prompt = PostTranslation.prompt({
      name: post.name,
      handle: post.handle,
      text: post.text,
      quote: quote ? { name: quote.name, text: quote.text } : null,
    });
    const res = await this.models.ask(prompt, "people-translate", usable.choice);
    const parts = PostTranslation.parse(res.result, quote !== null);
    if (!parts) throw new ResearchError("модель відповіла порожнім — спробуйте ще раз або іншою моделлю", 502);

    const row: TranslationRow = {
      postId: post.id,
      source: post.text,
      text: parts.text,
      quote: parts.quote,
      provider: usable.choice.provider,
      model: usable.choice.model,
      modelTitle: usable.known?.title ?? usable.choice.model,
      costUsd: res.costUsd,
      createdAt: Date.now(),
    };
    // Поки модель думала, обхід міг пост прибрати.
    if (this.people.post(post.id)) this.people.saveTranslation(row);
    return PeopleTranslateService.toWire(row);
  }

  private static quote(post: FeedPostRow): PeopleQuote | null {
    if (!post.quoteJson) return null;
    try {
      return JSON.parse(post.quoteJson) as PeopleQuote;
    } catch {
      return null;
    }
  }

  private static toWire(row: TranslationRow): PeopleTranslation {
    return { text: row.text, quote: row.quote, modelTitle: row.modelTitle, at: row.createdAt };
  }
}
