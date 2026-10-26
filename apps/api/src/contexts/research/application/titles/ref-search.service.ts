import { Injectable } from "@nestjs/common";
import { REFS_MAX, type FoundRefs } from "@ycb/contracts";
import { TitleIdeaRules } from "../../domain/titles/ideas";
import { RefSearchRules } from "../../domain/titles/ref-search";
import { ChannelProfileService } from "../channel-profile.service";
import { ResearchError } from "../research.error";
import { TextModelService } from "../text-model/text-model.service";
import { lines, TitleMaterialReader, type TitleMaterialInput } from "./title-material";

/** Модель шукає, відкриває й перевіряє кожну сторінку — це хвилини, а не секунди. */
const SEARCH_TIMEOUT_MS = 480_000;

export type RefSearchInput = TitleMaterialInput & {
  owner: string;
  targetSec?: unknown;
  provider?: unknown;
  model?: unknown;
  confirmPaid?: unknown;
};

/**
 * Кнопка біля «Референсів»: модель іде в мережу від того, що вже у формі, —
 * субтитрів чужого відео, статті, звіту чи самої назви — і приносить
 * першоджерела й те, чого бракує. Додає їх у поле людина: усі разом чи
 * вибрані. Модель та, що пише сценарій: вона ж потім ці сторінки читатиме.
 */
@Injectable()
export class RefSearchService {
  constructor(
    private readonly models: TextModelService,
    private readonly material: TitleMaterialReader,
    private readonly profiles: ChannelProfileService,
  ) {}

  async find(input: RefSearchInput): Promise<FoundRefs> {
    // Готовий текст сюди не йде: у ручному режимі референси не потрібні.
    const fields = { ...TitleMaterialReader.fields(input), script: "" };
    const { title, description, research, refs } = fields;
    if (!title && !description && !research && refs.length === 0) {
      throw new ResearchError("додайте референс або напишіть назву — нема від чого шукати");
    }
    // Усе поле, а не лише ті вісім рядків, що модель прочитає: межа й «уже є» — про все.
    const links = TitleIdeaRules.refLines(lines(input.refs), Infinity).flatMap((r) => (r.url ? [r.url] : []));
    const room = REFS_MAX - links.length;
    if (room <= 0) throw new ResearchError(`у «Референсах» уже ${REFS_MAX} посилань — більше на одне відео не можна`);

    const choice = this.models.parse(input);
    this.models.assertReady(choice.provider);
    const { known } = await this.models.check(choice, input.confirmPaid, "пошуку референсів");

    const { sources, basis } = await this.material.read(fields);
    if (basis === "title" && !title && !description) {
      throw new ResearchError("жодного референсу не вдалося прочитати, а назви й опису ще немає — нема від чого шукати", 502);
    }

    const started = Date.now();
    const tools = this.models.webTools(choice);
    const channel = this.profiles.basics(input.owner);
    // Що модель справді відкрила: решту адрес вона могла й вигадати.
    const opened = new Set<string>();
    const res = await this.models.ask(
      RefSearchRules.prompt({
        basis,
        title,
        description,
        targetSec: TitleMaterialReader.target(input.targetSec),
        refs: sources,
        research,
        channel: channel && { title: channel.title, niche: channel.niche },
        room,
        tools,
      }),
      "ref-search",
      choice,
      {
        timeoutMs: SEARCH_TIMEOUT_MS,
        onToolResult: (name, args, result) => {
          const url = (args as { url?: unknown } | null)?.url;
          if (name === tools.fetch && result.ok && typeof url === "string") opened.add(RefSearchRules.key(url));
        },
      },
    );

    const found = RefSearchRules.parse(res.result, links);
    if (!found) throw new ResearchError("модель відповіла не списком посилань — спробуйте ще раз або іншою моделлю", 502);

    return {
      found: found.slice(0, room).map((f) => ({ ...f, opened: opened.has(RefSearchRules.key(f.url)) })),
      basis,
      refs: TitleMaterialReader.refStatus(sources),
      provider: choice.provider,
      model: choice.model,
      modelTitle: known.title,
      durationMs: Date.now() - started,
    };
  }
}
