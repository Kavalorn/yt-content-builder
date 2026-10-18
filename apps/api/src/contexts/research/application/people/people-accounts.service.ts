import { Injectable } from "@nestjs/common";
import type { PeopleAdded } from "@ycb/contracts";
import { PersonHandle, type PersonRef } from "../../domain/people/handle";
import { PeoplePlatforms } from "../../infrastructure/people/people-platforms";
import { PeopleReadError } from "../../infrastructure/people/people-read.error";
import { PeopleRepository } from "../../infrastructure/people/people.repository";
import { ResearchError } from "../research.error";
import { PeopleConfig } from "./people.config";

/**
 * З чого почати стрічку людей про ШІ — кнопкою, коли в каналу ще порожньо.
 *
 * Не «цікаві блогери», а ті, чия думка рухає галузь: заміряно 2026-10-18 —
 * медіана вподобань останніх постів від двох тисяч (у Karpathy — 43 тис.),
 * писали протягом останніх двох місяців. Hassabis і Hinton за лайками
 * нижчі за решту, але це нобелівські лауреати. Маск не тут: десятки постів
 * на добу, переважно не про ШІ, — п'ять останніх щоразу були б шумом.
 *
 * Зноски звірено з описами профілів 2026-10-18; посади міняються, тож їх
 * правлять в інтерфейсі, а опис із профілю видно поруч.
 */
export const STARTER_PEOPLE: { handle: string; note: string }[] = [
  {
    handle: "karpathy",
    note: "Співзасновник OpenAI, колишній директор зі ШІ в Tesla (автопілот). Засновник Eureka Labs, автор курсу «Neural Networks: Zero to Hero» і терміна «vibe coding».",
  },
  {
    handle: "sama",
    note: "CEO OpenAI (ChatGPT, моделі GPT). Найчутніший голос індустрії про те, куди йдуть моделі й AGI.",
  },
  {
    handle: "DarioAmodei",
    note: "Співзасновник і CEO Anthropic (Claude). Колишній віцепрезидент з досліджень OpenAI, автор есе «Machines of Loving Grace».",
  },
  {
    handle: "ilyasut",
    note: "Співзасновник і колишній головний науковець OpenAI, співавтор AlexNet. Засновник Safe Superintelligence (SSI). Пише рідко — кожен пост подія.",
  },
  {
    handle: "demishassabis",
    note: "Співзасновник і голова Google DeepMind, головний науковець Alphabet, засновник і CEO Isomorphic Labs. Нобелівська премія з хімії 2024 — за AlphaFold.",
  },
  {
    handle: "geoffreyhinton",
    note: "«Хрещений батько» глибинного навчання. Нобелівська премія з фізики 2024 і премія Тюрінга 2018. Пішов з Google у 2023, щоб вільно говорити про ризики ШІ.",
  },
  {
    handle: "AndrewYNg",
    note: "Співзасновник Google Brain і Coursera, колишній головний науковець Baidu. Засновник DeepLearning.AI — головний популяризатор навчання ШІ.",
  },
  {
    handle: "satyanadella",
    note: "CEO Microsoft — найбільший партнер та інвестор OpenAI; Copilot у всіх продуктах компанії.",
  },
  {
    handle: "sundarpichai",
    note: "CEO Google та Alphabet: Gemini, DeepMind, пошук із ШІ.",
  },
  {
    handle: "gdb",
    note: "Співзасновник і президент OpenAI, колишній CTO Stripe. Пише про запуски й інженерну кухню OpenAI.",
  },
  {
    handle: "JeffDean",
    note: "Колишній головний науковець Google: TPU, Gemini, TensorFlow, MapReduce, Bigtable. Тепер — співзасновник і CEO стартапу Discovery Loop.",
  },
  {
    handle: "OfficialLoganK",
    note: "Працює над Gemini, Google AI Studio й Gemini API; раніше — зв'язки з розробниками в OpenAI. Першим анонсує новинки Gemini для розробників.",
  },
  {
    handle: "alexandr_wang",
    note: "Засновник Scale AI (дані для навчання моделей). З 2025 — головний ШІ-офіцер Meta, очолює Meta Superintelligence Labs.",
  },
];

/** Нещодавно прочитаного вдруге не читаємо: людина та сама, пости ті самі. */
const FRESH_READ_MS = 10 * 60_000;
/** Зноска — кілька речень, не стаття. */
const NOTE_MAX = 600;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Список людей нашого каналу. */
@Injectable()
export class PeopleAccountsService {
  constructor(
    private readonly people: PeopleRepository,
    private readonly platforms: PeoplePlatforms,
  ) {}

  /**
   * Додати за іменем чи посиланням. Профіль читається одразу: і перевірка, що
   * така людина є й пости видно, і перші пости в стрічку — не чекаючи обходу.
   */
  async add(owner: string, raw: string): Promise<string> {
    const ref = PersonHandle.parse(raw);
    if (!ref) throw new ResearchError("це не схоже на акаунт X — вкажіть @ім'я або посилання на профіль");
    await this.ensure(ref);
    const id = PersonHandle.id(ref);
    this.people.follow(owner, id);
    return id;
  }

  /**
   * Кількох поспіль — з паузою, як в обході: X бачить усі запити разом.
   * Зноска зі списку лягає лише туди, де своєї ще немає: написане рукою
   * готовий список не переписує.
   */
  async addMany(owner: string, people: { handle: string; note?: string }[]): Promise<PeopleAdded> {
    const before = new Set(this.people.followedAccounts(owner).map((a) => a.id));
    const problems: string[] = [];
    let read = 0;
    for (const { handle, note } of people) {
      const ref = PersonHandle.parse(handle);
      if (!ref) continue;
      const id = PersonHandle.id(ref);
      if (!before.has(id)) {
        if (read++ > 0) await sleep(PeopleConfig.pauseMs());
        try {
          await this.add(owner, handle);
        } catch (error) {
          problems.push(`@${handle}: ${error instanceof Error ? error.message : String(error)}`);
          // X уже рахує наші запити — решта списку однаково впреться в те саме.
          if (error instanceof ResearchError && error.status === 429) break;
          continue;
        }
      }
      if (note && !this.people.account(id)?.note) this.people.setNote(id, note);
    }
    const after = this.people.followedAccounts(owner).filter((a) => !before.has(a.id)).length;
    return { added: after, problems };
  }

  /** Своя зноска «хто це». Порожня — прибрати; тоді за ⓘ лишається опис із профілю. */
  setNote(owner: string, id: string, raw: string | null): void {
    if (!this.people.follows(owner, id)) throw new ResearchError("цієї людини немає в списку каналу", 404);
    const note = (raw ?? "").trim();
    if (note.length > NOTE_MAX) throw new ResearchError(`зноска довша за ${NOTE_MAX} знаків`);
    this.people.setNote(id, note || null);
  }

  drop(owner: string, id: string): void {
    this.people.unfollow(owner, id);
  }

  toggle(owner: string, id: string, enabled: boolean): void {
    this.people.setEnabled(owner, id, enabled);
  }

  /** Дзвіночок: нові пости людини — у підписки. */
  setNotify(owner: string, id: string, on: boolean): void {
    if (!this.people.follows(owner, id)) throw new ResearchError("цієї людини немає в списку каналу", 404);
    this.people.setNotify(owner, id, on);
  }

  copy(from: string, to: string): number {
    return this.people.copy(from, to);
  }

  /** Людина в каталозі й свіжа. Невдале читання нової людини — відмова, а не порожній рядок у списку. */
  private async ensure(ref: PersonRef): Promise<void> {
    const id = PersonHandle.id(ref);
    const known = this.people.account(id);
    const now = Date.now();
    if (known && !known.error && known.checkedAt !== null && now - known.checkedAt < FRESH_READ_MS) return;

    try {
      const { posts, ...profile } = await this.platforms.read(ref);
      this.people.saveAccount({ id, platform: ref.platform, ...profile, at: now });
      this.people.savePosts(id, posts, now);
    } catch (error) {
      if (!(error instanceof PeopleReadError)) throw error;
      // Уже відома людина лишається, лише з позначкою; нова — не додається зовсім.
      if (known) this.people.markAccount(id, { error: error.message, at: now });
      throw new ResearchError(error.message, error.kind === "limited" ? 429 : 400);
    }
  }
}
