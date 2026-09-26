import { Injectable } from "@nestjs/common";
import type { ModelInfo, Profile, ProfilesPayload, ProviderId } from "@ycb/contracts";
import { modelFits, PROVIDER_IDS } from "@ycb/contracts";
import { EFFORT_LEVELS, PROFILE_ABILITIES, PROFILE_KEYS, PROFILE_TITLES, type ProfileKey } from "../../../../platform/config";
import { ModelCatalogService } from "../../../assistant/public-api";
import type { ProfileOverrides } from "../../domain/job";
import { PresetsService } from "../presets.service";

export type Sanitized = { ok: true; value: ProfileOverrides } | { ok: false; error: string; status: number };

type Patch = { provider?: ProviderId; model?: string; effort?: string | null };
type Problem = { error: string; status: number };

/**
 * Вибір моделі ззовні — з форми створення, картки задачі й налаштувань.
 * Модель мусить уміти потрібне кроку, а платна — приїхати з підтвердженням:
 * вкладка, відкрита зі вчора, не повинна запустити платну модель повз питання.
 */
@Injectable()
export class ProfileChoices {
  constructor(
    private readonly catalog: ModelCatalogService,
    private readonly presets: PresetsService,
  ) {}

  /** Усе, з чим панель вибору відкривається. */
  async payload(profiles: Record<string, Profile>): Promise<ProfilesPayload> {
    return {
      profiles,
      presets: this.presets.list(),
      titles: PROFILE_TITLES,
      abilities: PROFILE_ABILITIES,
      efforts: [...EFFORT_LEVELS],
      models: await this.catalog.list(),
      providers: this.catalog.providers(),
      pricedAt: this.catalog.pricedAt(),
    };
  }

  async sanitize(raw: unknown, opts: { confirmPaid?: boolean } = {}): Promise<Sanitized> {
    if (raw === undefined || raw === null) return { ok: true, value: {} };
    if (typeof raw !== "object") return { ok: false, error: "профілі мають бути обʼєктом", status: 400 };

    const models = await this.catalog.list();
    const out: ProfileOverrides = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (!PROFILE_KEYS.includes(key as ProfileKey)) return { ok: false, error: `невідомий вид виклику: ${key}`, status: 400 };
      if (!value || typeof value !== "object") continue;

      const parsed = ProfileChoices.patchOf(value as Record<string, unknown>);
      if ("error" in parsed) return { ok: false, ...parsed };
      const problem = ProfileChoices.check(key as ProfileKey, parsed, models, opts.confirmPaid === true);
      if (problem) return { ok: false, ...problem };
      if (Object.keys(parsed).length) out[key as ProfileKey] = parsed;
    }
    return { ok: true, value: out };
  }

  /**
   * Тіло панелі: по видах виклику або одне значення на всі — ним говорить
   * вкладка правки композиції, де вибирають одну модель на всю правку.
   */
  static spread(body: Record<string, unknown>): unknown {
    if (PROFILE_KEYS.some((key) => body[key] !== undefined)) {
      const out: Record<string, unknown> = {};
      for (const key of PROFILE_KEYS) if (body[key] !== undefined) out[key] = body[key];
      return out;
    }
    const one: Patch = {};
    if (body.provider !== undefined) one.provider = body.provider as ProviderId;
    if (body.model !== undefined) one.model = body.model as string;
    if (body.effort !== undefined) one.effort = body.effort as string | null;
    if (Object.keys(one).length === 0) return {};
    const out: Record<string, unknown> = {};
    for (const key of PROFILE_KEYS) out[key] = one;
    return out;
  }

  private static patchOf(value: Record<string, unknown>): Patch | Problem {
    const { provider, model, effort } = value;
    const patch: Patch = {};
    if (provider !== undefined) {
      if (!PROVIDER_IDS.includes(provider as ProviderId)) return { error: `невідомий провайдер: ${String(provider)}`, status: 400 };
      patch.provider = provider as ProviderId;
    }
    if (typeof model === "string" && model.trim()) patch.model = model.trim();
    if (effort !== undefined) {
      if (effort === null || effort === "") patch.effort = null;
      else if (typeof effort === "string" && EFFORT_LEVELS.includes(effort as never)) patch.effort = effort;
      else return { error: `рівень міркування має бути одним із: ${EFFORT_LEVELS.join(", ")}`, status: 400 };
    }
    return patch;
  }

  /**
   * Провайдер без моделі — майже завжди помилка. Провайдер пишеться разом із
   * моделлю завжди: інакше нова модель лягла б поверх старого провайдера.
   */
  private static check(key: ProfileKey, patch: Patch, models: ModelInfo[], confirmPaid: boolean): Problem | null {
    if (!patch.model) {
      return patch.provider ? { error: `для ${PROFILE_TITLES[key]} вказано провайдера без моделі`, status: 400 } : null;
    }
    const provider = patch.provider ?? "anthropic";
    patch.provider = provider;

    const model = models.find((m) => m.provider === provider && m.id === patch.model);
    if (!model) return { error: `${provider} не знає моделі ${patch.model}`, status: 400 };
    const why = modelFits(model, PROFILE_ABILITIES[key]);
    if (why) return { error: `${model.title} не годиться для «${PROFILE_TITLES[key]}»: ${why}`, status: 400 };
    if (model.confirm && !confirmPaid) {
      return {
        error: model.credits
          ? `${model.title} не входить у підписку: виклики списуються з usage credits — ` +
            `окремих грошей понад місячну плату. Підтвердьте вибір.`
          : `${model.title} — платна модель: $${model.price.input} за мільйон вхідних токенів ` +
            `і $${model.price.output} за вихідні. Підтвердьте вибір.`,
        status: 409,
      };
    }
    return null;
  }
}
