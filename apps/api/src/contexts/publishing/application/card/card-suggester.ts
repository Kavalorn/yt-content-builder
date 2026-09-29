import { Injectable } from "@nestjs/common";
import { readText } from "../../../../platform/files";
import { ModelCallService, type CallContext } from "../../../assistant/public-api";
import type { Job, JobState } from "../../../production/public-api";
import { DESCRIPTION_MAX, type Card } from "../../domain/card";
import { CardPrompt } from "../../domain/card-prompt";
import { CardReply } from "../../domain/card-reply";
import { Description, type Chapter } from "../../domain/description";
import { ProductionGateway } from "../ports/production.gateway";
import { CardSections } from "./card-sections";
import { CardService } from "./card.service";

const EXCERPT_CHARS = 6000;
const TIMEOUT_MS = 600_000;

export type CardSuggestion = { titles: string[]; description: string | null; tags: string[] };

/**
 * Назви, опис і теги від моделі — кнопкою. Опис збирає наш код: модель дає
 * обіцянку, назви розділів за номером секції й хештеги, а таймкоди, пошту й
 * джерела ставимо ми — вигадати таймкод модель не може.
 */
@Injectable()
export class CardSuggester {
  constructor(
    private readonly calls: ModelCallService,
    private readonly cards: CardService,
    private readonly sections: CardSections,
    private readonly production: ProductionGateway,
  ) {}

  async suggest(ctx: CallContext, brief: { job: Job; state: JobState; card: Card }): Promise<CardSuggestion> {
    const excerpt = brief.state.scriptPath
      ? (await readText(brief.state.scriptPath).catch(() => "")).slice(0, EXCERPT_CHARS)
      : "";
    const durationSec = brief.state.voiceSec ?? null;
    const { sections, fromScript } = await this.sections.of(brief.state);
    const sources = await this.sections.sources(brief.job, brief.state);

    const res = await this.calls.call(ctx, "publish-card", null, {
      prompt: CardPrompt.build({
        title: brief.job.title,
        description: brief.job.description,
        sections,
        fromScript,
        excerpt,
        durationSec,
        currentTitle: brief.card.title,
        currentDescription: brief.card.description,
      }),
      profile: "publish",
      needs: "text",
      tools: "none",
      // CLAUDE.md теки каналу — пам'ять проєкту: картка пишеться під нішу каналу.
      cwd: this.production.appRoot(brief.job),
      timeoutMs: TIMEOUT_MS,
    });

    const parsed = CardReply.parse(res.result);
    const starts = sections.map((s) => s.at);
    const chapters = parsed.chapters.flatMap<Chapter>((c) => {
      const at = CardReply.chapterAt(c, starts);
      return at === null ? [] : [{ at, title: c.title }];
    });

    const contact = this.cards.contactFor(brief.job);
    // Опис рядком — стара форма відповіді й запасний вихід без обіцянки.
    const fallback = parsed.description ? Description.withContact(parsed.description, contact) : null;
    const description = parsed.hook
      ? Description.compose({
          hook: parsed.hook,
          chapters,
          sources,
          hashtags: parsed.hashtags.length ? parsed.hashtags : parsed.tags,
          durationSec,
          contact,
        })
      : fallback;

    return {
      titles: parsed.titles,
      description: description ? description.slice(0, DESCRIPTION_MAX) : null,
      tags: parsed.tags,
    };
  }
}
