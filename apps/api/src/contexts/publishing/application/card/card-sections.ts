import { Injectable } from "@nestjs/common";
import type { Act, Job, JobState, Source } from "../../../production/public-api";
import type { Section } from "../../domain/card-prompt";
import { Description } from "../../domain/description";
import { ProductionGateway, type Narration } from "../ports/production.gateway";

/** Цілий блок, але без сюрпризів. */
const SECTION_CHARS = 2000;

export type Sections = { sections: Section[]; fromScript: boolean };

/** З чого складається відео для картки: секції, акти й джерела. */
@Injectable()
export class CardSections {
  constructor(private readonly production: ProductionGateway) {}

  /**
   * Блоки сценарію з `timeline.csv` — межі провів автор. Запасний шлях —
   * начитка, порізана по часу: там межа може впасти посеред теми.
   */
  async of(state: JobState): Promise<Sections> {
    const acts = state.acts?.length ? state.acts : await this.acts(state);
    if (acts.length) {
      return {
        sections: acts.map((a, i) => ({ i, at: i === 0 ? 0 : Math.floor(a.start), text: CardSections.clean(a.text) })),
        fromScript: true,
      };
    }
    const narration = await this.production.narration(state);
    return { sections: narration.length ? CardSections.byClock(narration) : [], fromScript: false };
  }

  acts(state: JobState): Promise<Act[]> {
    return this.production.acts(state);
  }

  sources(job: Job, state: JobState): Promise<Source[]> {
    return this.production.sources(job, state);
  }

  private static clean(text: string): string {
    return text.replace(/\s+/g, " ").trim().slice(0, SECTION_CHARS);
  }

  /** Речення злипаються, поки шматок не набере типової довжини секції. */
  private static byClock(cues: Narration): Section[] {
    const every = Description.sectionSec();
    const out: Section[] = [];
    for (const cue of cues) {
      const text = cue.text.replace(/\s+/g, " ").trim();
      if (!text) continue;
      const last = out[out.length - 1];
      if (last && cue.start - last.at < every) {
        last.text = `${last.text} ${text}`;
        continue;
      }
      out.push({ i: out.length, at: out.length === 0 ? 0 : Math.floor(cue.start), text });
    }
    for (const section of out) section.text = CardSections.clean(section.text);
    return out;
  }
}
