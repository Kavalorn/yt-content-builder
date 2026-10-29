import { Injectable } from "@nestjs/common";
import { readText } from "../../../../platform/files";
import { ModelCallService, type CallContext } from "../../../assistant/public-api";
import type { Job, JobState } from "../../../production/public-api";
import { DESCRIPTION_MAX, type Card } from "../../domain/card";
import { CardPrompt, type HookAsk, type PublishBrief } from "../../domain/card-prompt";
import { CardReply } from "../../domain/card-reply";
import { Description, type Chapter } from "../../domain/description";
import { ProductionGateway } from "../ports/production.gateway";
import { CardSections } from "./card-sections";
import { CardService } from "./card.service";

const EXCERPT_CHARS = 6000;
const TIMEOUT_MS = 600_000;

type Brief = { job: Job; state: JobState; card: Card };

export type CardSuggestion = {
  titles: string[];
  /** Варіанти першого рядка опису. Опис складено з першого з них. */
  hooks: string[];
  description: string | null;
  tags: string[];
};

/**
 * Назви, опис і теги від моделі — кнопкою. Опис збирає наш код: модель дає
 * обіцянки, назви розділів за номером секції й хештеги, а таймкоди, пошту й
 * джерела ставимо ми — вигадати таймкод модель не може.
 *
 * Обіцянок кілька, а в опис іде перша: решта — на вибір під полем, і
 * поміняти перший рядок — це правка тексту, а не ще один виклик моделі.
 */
@Injectable()
export class CardSuggester {
  constructor(
    private readonly calls: ModelCallService,
    private readonly cards: CardService,
    private readonly sections: CardSections,
    private readonly production: ProductionGateway,
  ) {}

  async suggest(ctx: CallContext, brief: Brief): Promise<CardSuggestion> {
    const b = await this.briefOf(brief);
    const { sections, durationSec } = b;
    const sources = await this.sections.sources(brief.job, brief.state);

    const parsed = CardReply.parse(await this.ask(ctx, "publish-card", brief.job, CardPrompt.build(b)));
    const starts = sections.map((s) => s.at);
    const chapters = parsed.chapters.flatMap<Chapter>((c) => {
      const at = CardReply.chapterAt(c, starts);
      return at === null ? [] : [{ at, title: c.title }];
    });

    const contact = this.cards.contactFor(brief.job);
    // Опис рядком — стара форма відповіді й запасний вихід без обіцянки.
    const fallback = parsed.description ? Description.withContact(parsed.description, contact) : null;
    const hook = parsed.hooks[0];
    const description = hook
      ? Description.compose({
          hook,
          chapters,
          sources,
          hashtags: parsed.hashtags.length ? parsed.hashtags : parsed.tags,
          durationSec,
          contact,
        })
      : fallback;

    return {
      titles: parsed.titles,
      hooks: parsed.hooks,
      description: description ? description.slice(0, DESCRIPTION_MAX) : null,
      tags: parsed.tags,
    };
  }

  /**
   * Ще варіанти першого рядка — і нічого більше: назви, розділи й теги вже
   * стоять, і перекручувати їх заради одного рядка нема чого. Те, що модель
   * усе ж повторила, відкидаємо.
   */
  async hooks(ctx: CallContext, brief: Brief, ask: HookAsk): Promise<string[]> {
    const prompt = CardPrompt.hooks(await this.briefOf(brief), ask);
    const seen = new Set(ask.avoid.map((h) => h.toLowerCase()));
    return CardReply.parse(await this.ask(ctx, "publish-hooks", brief.job, prompt)).hooks.filter(
      (h) => !seen.has(h.toLowerCase()),
    );
  }

  private async briefOf({ job, state, card }: Brief): Promise<PublishBrief> {
    const excerpt = state.scriptPath ? (await readText(state.scriptPath).catch(() => "")).slice(0, EXCERPT_CHARS) : "";
    const { sections, fromScript } = await this.sections.of(state);
    return {
      title: job.title,
      description: job.description,
      sections,
      fromScript,
      excerpt,
      durationSec: state.voiceSec ?? null,
      currentTitle: card.title,
      currentDescription: card.description,
    };
  }

  private async ask(ctx: CallContext, label: string, job: Job, prompt: string): Promise<string> {
    const res = await this.calls.call(ctx, label, null, {
      prompt,
      profile: "publish",
      needs: "text",
      tools: "none",
      // CLAUDE.md теки каналу — пам'ять проєкту: картка пишеться під нішу каналу.
      cwd: this.production.appRoot(job),
      timeoutMs: TIMEOUT_MS,
    });
    return res.result;
  }
}
