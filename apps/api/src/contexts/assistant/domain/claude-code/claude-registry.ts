import { ClaudeFamily, type Price } from "./claude-family";

/** Модель із реєстру, вшитого у виконуваний файл Claude Code. */
export type RegistryModel = {
  id: string;
  family: string;
  name: string;
  /** Id, під яким модель ходить до Anthropic напряму, — його й повертає `resolvedModel`. */
  firstParty: string | null;
  pricing: string | null;
  /** Вікно контексту в токенах. */
  window: number | null;
};

export type ClaudeRegistry = { models: RegistryModel[]; tiers: Record<string, Price> };

const OBJECT_MAX_CHARS = 12_000;

/**
 * Розбір мініфікованого JS із виконуваного файлу. Файл читається шматками
 * з перекриттям, тож та сама модель може трапитись двічі — повтор пропускається.
 */
export class ClaudeRegistryScanner {
  static empty(): ClaudeRegistry {
    return { models: [], tiers: {} };
  }

  static scan(text: string, into: ClaudeRegistry): void {
    ClaudeRegistryScanner.scanModels(text, into);
    ClaudeRegistryScanner.scanTiers(text, into);
  }

  static findModel(registry: ClaudeRegistry | null, resolved: string): RegistryModel | null {
    if (!registry) return null;
    const bare = resolved.replace(/\[.*\]$/, "");
    return (
      registry.models.find((m) => m.firstParty === bare || m.id === bare) ??
      registry.models.find((m) => bare.startsWith(`${m.id}-`)) ??
      null
    );
  }

  private static scanModels(text: string, into: ClaudeRegistry): void {
    const head = /\{id:"(claude-[a-z0-9-]+)",family:"([a-z]+)"/g;
    for (let match = head.exec(text); match; match = head.exec(text)) {
      const id = match[1]!;
      if (into.models.some((m) => m.id === id)) continue;
      const body = ClaudeRegistryScanner.balancedObject(text, match.index);
      if (!body) continue;
      into.models.push({
        id,
        family: match[2]!,
        name: body.match(/display_name:"([^"]+)"/)?.[1] ?? ClaudeFamily.titleFromId(id),
        firstParty: body.match(/first_party:"([^"]+)"/)?.[1] ?? null,
        pricing: body.match(/pricing:"([^"]+)"/)?.[1] ?? null,
        window: ClaudeRegistryScanner.number(body.match(/context:\{window:([\d.e+]+)/)?.[1]),
      });
    }
  }

  /** Тарифи шукаються за будовою `ім'я:{input:…,output:…,…cache_read:…}`: ключ таблиці мініфікатор перейменовує. */
  private static scanTiers(text: string, into: ClaudeRegistry): void {
    const tier = /([a-z0-9_]+):\{input:([\d.e+]+),output:([\d.e+]+)[^{}]*?cache_read:([\d.e+]+)/g;
    for (let match = tier.exec(text); match; match = tier.exec(text)) {
      const input = ClaudeRegistryScanner.number(match[2]);
      const output = ClaudeRegistryScanner.number(match[3]);
      const cacheRead = ClaudeRegistryScanner.number(match[4]);
      if (input !== null && output !== null && cacheRead !== null) {
        into.tiers[match[1]!] ??= { input, output, cacheRead };
      }
    }
  }

  /** Об'єкт від відкривальної дужки до парної; `null` — його обрізав край шматка. */
  private static balancedObject(text: string, start: number): string | null {
    let depth = 0;
    const end = Math.min(text.length, start + OBJECT_MAX_CHARS);
    for (let i = start; i < end; i++) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}" && --depth === 0) return text.slice(start, i + 1);
    }
    return null;
  }

  private static number(raw: string | undefined): number | null {
    if (raw === undefined) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }
}
