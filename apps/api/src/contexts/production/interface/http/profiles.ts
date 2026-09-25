import type { ModelInfo, Profile, ProfilesPayload, ProviderId } from "@ycb/contracts";
import { modelFits, PROVIDER_IDS } from "@ycb/contracts";
import {
  EFFORT_LEVELS,
  PROFILE_ABILITIES,
  PROFILE_KEYS,
  PROFILE_TITLES,
  type ProfileKey,
} from "../../../../platform/config";
import { AssistantBridge } from "../../../assistant/public-api";
import type { ProfileOverrides } from "../../infrastructure/persistence/jobs.repository";
import { listPresets } from "../../application/presets";

/**
 * Вибір моделі, який приходить ззовні.
 *
 * Перевірка одна на два входи — форму створення й панель у картці задачі.
 * Інакше у формі можна було б завести модель, яка не вміє потрібного, і
 * дізнатись про це через годину, коли до цього виклику дійде черга.
 *
 * Тут же стоїть і застава від випадкових витрат: платна модель приймається
 * лише разом із підтвердженням. Перевіряти це на сервері обов'язково — вкладка,
 * відкрита зі вчора, не повинна вміти запустити платну модель повз питання.
 */

/** Усе, з чим панель вибору відкривається. */
export async function profilesPayload(
  profiles: Record<string, Profile>,
): Promise<ProfilesPayload> {
  return {
    profiles,
    presets: listPresets(),
    titles: PROFILE_TITLES,
    abilities: PROFILE_ABILITIES,
    efforts: [...EFFORT_LEVELS],
    models: await AssistantBridge.catalog.list(),
    providers: AssistantBridge.catalog.providers(),
    pricedAt: AssistantBridge.catalog.pricedAt(),
  };
}

export type Sanitized =
  | { ok: true; value: ProfileOverrides }
  | { ok: false; error: string; status: number };

type Patch = { provider?: ProviderId; model?: string; effort?: string | null };

const isProvider = (v: unknown): v is ProviderId => PROVIDER_IDS.includes(v as ProviderId);

/**
 * Перевірити один вид виклику.
 *
 * Провайдер без моделі змінює лише половину вибору, і це майже завжди помилка:
 * моделі одного провайдера в іншого не існує. Тому їх вимагаємо разом.
 */
function checkOne(
  key: ProfileKey,
  patch: Patch,
  models: ModelInfo[],
  confirmPaid: boolean,
): { error: string; status: number } | null {
  if (!patch.model) {
    return patch.provider
      ? { error: `для ${PROFILE_TITLES[key]} вказано провайдера без моделі`, status: 400 }
      : null;
  }

  // Провайдер завжди записується разом із моделлю, навіть коли його не
  // прислали. Інакше нова модель лягла б поверх старого провайдера, і в базі
  // з'явилась би пара, якої не існує: `openrouter` + `haiku`.
  const provider = patch.provider ?? "anthropic";
  patch.provider = provider;

  const model = models.find((m) => m.provider === provider && m.id === patch.model);
  if (!model) {
    return {
      error: `${provider} не знає моделі ${patch.model}`,
      status: 400,
    };
  }

  const why = modelFits(model, PROFILE_ABILITIES[key]);
  if (why) {
    return { error: `${model.title} не годиться для «${PROFILE_TITLES[key]}»: ${why}`, status: 400 };
  }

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

export async function sanitizeProfiles(
  raw: unknown,
  opts: { confirmPaid?: boolean } = {},
): Promise<Sanitized> {
  if (raw === undefined || raw === null) return { ok: true, value: {} };
  if (typeof raw !== "object") return { ok: false, error: "профілі мають бути обʼєктом", status: 400 };

  const models = await AssistantBridge.catalog.list();
  const out: ProfileOverrides = {};

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!PROFILE_KEYS.includes(key as ProfileKey)) {
      return { ok: false, error: `невідомий вид виклику: ${key}`, status: 400 };
    }
    if (!value || typeof value !== "object") continue;

    const { provider, model, effort } = value as {
      provider?: unknown;
      model?: unknown;
      effort?: unknown;
    };
    const patch: Patch = {};

    if (provider !== undefined) {
      if (!isProvider(provider)) {
        return { ok: false, error: `невідомий провайдер: ${String(provider)}`, status: 400 };
      }
      patch.provider = provider;
    }
    if (typeof model === "string" && model.trim()) patch.model = model.trim();
    if (effort !== undefined) {
      if (effort === null || effort === "") patch.effort = null;
      else if (typeof effort === "string" && EFFORT_LEVELS.includes(effort as never)) {
        patch.effort = effort;
      } else {
        return {
          ok: false,
          error: `рівень міркування має бути одним із: ${EFFORT_LEVELS.join(", ")}`,
          status: 400,
        };
      }
    }

    const problem = checkOne(key as ProfileKey, patch, models, opts.confirmPaid === true);
    if (problem) return { ok: false, ...problem };

    if (Object.keys(patch).length) out[key as ProfileKey] = patch;
  }

  return { ok: true, value: out };
}

/**
 * Тіло панелі: або окремо по видах виклику, або одне значення на всі.
 *
 * Друга форма лишилась тому, що нею і далі говорить вкладка правки композиції:
 * там вибирають одну модель на всю правку, і розписувати її по чотирьох видах
 * не було б чого.
 */
export function spreadProfiles(body: Record<string, unknown>): unknown {
  const perKey = PROFILE_KEYS.some((key) => body[key] !== undefined);
  if (perKey) {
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
