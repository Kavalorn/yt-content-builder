import type { ModelInfo } from "@ycb/contracts";
import { ClaudeFamily, type Price } from "./claude-family";
import { ClaudeRegistryScanner, type ClaudeRegistry, type RegistryModel } from "./claude-registry";
import { CliModelDescription } from "./cli-model-description";
import type { ClaudeCatalogSnapshot } from "./claude-catalog-snapshot";
import type { CliModel, CliModels } from "./cli-models";
import { CliVersion } from "./cli-version";

/** Ціна, якої ніхто не назвав. Від'ємна — як у живому каталозі OpenRouter. */
export const UNKNOWN_PRICE: Price = { input: -1, output: -1, cacheRead: -1 };

const CREDITS_NOTE = "поза підпискою — списує usage credits";
const DEFAULT_CONTEXT_K = 200;

/**
 * Моделі підписки такими, як їх бачить Claude Code: список — із рукостискання
 * CLI, ціни й вікна — з реєстру в його виконуваному файлі.
 */
export class ClaudeSubscriptionCatalog {
  constructor(
    private readonly cli: CliModels,
    private readonly registry: ClaudeRegistry | null,
    private readonly version: string | null,
  ) {}

  static fromSnapshot(snapshot: ClaudeCatalogSnapshot): ClaudeSubscriptionCatalog {
    return new ClaudeSubscriptionCatalog(snapshot.cli, snapshot.registry, snapshot.version);
  }

  /**
   * `default` — вказівник на модель, яка вже є в списку, тому пропускається.
   * Недоступні стають у кінець із причиною; недоступна під назвою, що вже є
   * серед доступних, — хвіст застарілих налаштувань, і її не показуємо.
   */
  models(): ModelInfo[] {
    const out: ModelInfo[] = [];
    const seen = new Set<string>();

    for (const item of this.cli.models) {
      if (seen.has(item.value) || this.isRedundantDefault(item)) continue;
      seen.add(item.value);
      out.push(this.toModel(item, null));
    }

    const availableTitles = new Set(out.map((m) => m.title.toLowerCase()));
    for (const item of this.cli.unavailable) {
      if (seen.has(item.value)) continue;
      const model = this.toModel(item, ClaudeSubscriptionCatalog.blockedReason(item, this.version));
      if (availableTitles.has(model.title.toLowerCase())) continue;
      seen.add(item.value);
      out.push(model);
    }

    return out;
  }

  /**
   * Відповідь, що суперечить сама собі: «оновіться до 2.1.280», сказане
   * версією 2.1.280. Так відповідає щойно оновлений CLI, поки не підтягнув
   * налаштувань акаунта.
   */
  isStale(): boolean {
    const version = this.version;
    if (!version) return false;
    return this.cli.unavailable.some((model) => {
      const required = CliVersion.requiredBy(model);
      return required !== null && !CliVersion.isOlder(version, required);
    });
  }

  /** Найсвіжіша з потрібних версій CLI: оновлення до неї покриває решту. */
  wantedUpdate(): string | null {
    return this.cli.unavailable
      .map((model) => CliVersion.requiredBy(model))
      .filter((v): v is string => v !== null && (!this.version || CliVersion.isOlder(this.version, v)))
      .reduce<string | null>((top, v) => (!top || CliVersion.isOlder(top, v) ? v : top), null);
  }

  static blockedReason(model: CliModel, version: string | null): string {
    const required = CliVersion.requiredBy(model);
    if (required && version && !CliVersion.isOlder(version, required)) {
      return "Claude Code уже потрібної версії, але ще не підхопив налаштувань акаунта — список оновиться з наступною звіркою";
    }
    if (required) return `потрібен Claude Code ${required}+${version ? `, зараз ${version}` : ""}`;
    return model.description?.trim() || "Claude Code каже, що ця модель зараз недоступна";
  }

  private isRedundantDefault(item: CliModel): boolean {
    const resolvedOf = (m: CliModel) => m.resolvedModel ?? m.value;
    return (
      item.value === "default" &&
      this.cli.models.some((other) => other.value !== "default" && resolvedOf(other) === resolvedOf(item))
    );
  }

  private toModel(item: CliModel, unavailable: string | null): ModelInfo {
    // У недоступних `resolvedModel` — службова мітка (`cc-update-required-1`), а не id.
    const resolved = unavailable || !item.resolvedModel ? item.value : item.resolvedModel;
    const entry = unavailable ? null : ClaudeRegistryScanner.findModel(this.registry, resolved);
    const title = this.titleOf(item, entry, resolved, unavailable);
    const family = entry?.family ?? ClaudeFamily.of(unavailable ? title : resolved);
    const known = ClaudeFamily.profile(family);
    const description = CliModelDescription.parse(item.description);
    const credits = description.requiresCredits || !ClaudeFamily.isIncludedInSubscription(family);

    return {
      provider: "anthropic",
      id: item.value,
      title,
      power: known?.power ?? 2,
      rank: known?.rank ?? "нова",
      purpose: [known?.purpose ?? description.rest, description.usage, credits ? CREDITS_NOTE : null]
        .filter(Boolean)
        .join(" · "),
      price: this.priceOf(entry) ?? known?.price ?? UNKNOWN_PRICE,
      contextK: this.contextKOf(item, entry) ?? known?.contextK ?? DEFAULT_CONTEXT_K,
      free: false,
      confirm: credits,
      credits,
      vision: true,
      reasoning: true,
      tools: true,
      efforts: item.supportedEffortLevels?.length ? [...item.supportedEffortLevels] : [],
      ...(!unavailable && item.resolvedModel ? { resolved: item.resolvedModel } : {}),
      ...(unavailable ? { unavailable } : {}),
    };
  }

  private titleOf(item: CliModel, entry: RegistryModel | null, resolved: string, unavailable: string | null): string {
    if (unavailable) return (item.displayName ?? item.value).replace(/\s*\(disabled\)\s*$/i, "");
    return (
      entry?.name ??
      CliModelDescription.leadingTitle(item.description) ??
      (resolved.startsWith("claude-") ? ClaudeFamily.titleFromId(resolved) : (item.displayName ?? item.value))
    );
  }

  private priceOf(entry: RegistryModel | null): Price | undefined {
    return entry?.pricing ? this.registry?.tiers[entry.pricing] : undefined;
  }

  private contextKOf(item: CliModel, entry: RegistryModel | null): number | undefined {
    if (/\[1m\]$/i.test(item.value)) return 1000;
    return entry?.window ? Math.round(entry.window / 1000) : undefined;
  }
}
