import {
  BPM_MAX,
  BPM_MIN,
  CHANNEL_SETTING_KEYS,
  PRIVACIES,
  type ChannelSettingKey,
  type ChannelSettings,
  type Privacy,
} from "@ycb/contracts";

/**
 * Своє в кожного каналу: мова, категорія, приватність, стиль підкладки, ніша.
 *
 * Два правила, і обидва про те, щоб нічого не змінилось непомітно.
 *
 * Порожнє поле в базі означає «як у `config.json`». Так живе канал, що був до
 * цих налаштувань: для нього все лишилось рівно таким, яким було. Новий канал
 * заводиться вже з записаними значеннями — і правка конфігу його не зачіпає.
 *
 * Перевірка суворіша за YouTube там, де помилка дорога й непомітна: категорію
 * з літерою чи мову «Українська» замість `uk` Google прийме мовчки або
 * відмовить уже посеред вивантаження готового відео.
 */

/** Як налаштування лежать у рядку каналу: `null` — як у конфігу. */
export type StoredSettings = { [K in ChannelSettingKey]: ChannelSettings[K] | null };

/** Налаштування, якими канал живе насправді, — і що з них узято з конфігу. */
export function effectiveSettings(
  stored: StoredSettings,
  fallback: ChannelSettings,
): { settings: ChannelSettings; inherited: ChannelSettingKey[] } {
  const inherited = CHANNEL_SETTING_KEYS.filter((key) => stored[key] === null);
  const settings = { ...fallback };
  for (const key of CHANNEL_SETTING_KEYS) {
    const own = stored[key];
    if (own !== null) Object.assign(settings, { [key]: own });
  }
  return { settings, inherited };
}

const LANGUAGE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;
const CATEGORY = /^\d{1,3}$/;
const CAPTION_MAX = 1000;
const NICHE_MAX = 300;

export type SettingsCheck =
  | { ok: true; value: Partial<ChannelSettings> }
  | { ok: false; error: string };

/**
 * Латка налаштувань, що прийшла ззовні.
 *
 * Чужі поля мовчки пропускаються — форма надсилає те, що змінила. Невірне
 * значення, навпаки, спиняє всю латку: краще не записати нічого, ніж записати
 * половину й лишити людину певною, що збереглось усе.
 */
export function checkSettings(raw: unknown): SettingsCheck {
  if (!raw || typeof raw !== "object") return { ok: false, error: "налаштування мають бути обʼєктом" };
  const body = raw as Record<string, unknown>;
  const out: Partial<ChannelSettings> = {};

  if (body.language !== undefined) {
    const value = typeof body.language === "string" ? body.language.trim() : "";
    if (!LANGUAGE.test(value)) return { ok: false, error: "мова — код на кшталт en, uk, pt-BR" };
    out.language = value;
  }

  if (body.categoryId !== undefined) {
    const value = String(body.categoryId ?? "").trim();
    if (!CATEGORY.test(value)) return { ok: false, error: "категорія — номер категорії YouTube" };
    out.categoryId = value;
  }

  if (body.privacy !== undefined) {
    if (!PRIVACIES.includes(body.privacy as Privacy)) {
      return { ok: false, error: `приватність — одна з: ${PRIVACIES.join(", ")}` };
    }
    out.privacy = body.privacy as Privacy;
  }

  if (body.musicCaption !== undefined) {
    const value = typeof body.musicCaption === "string" ? body.musicCaption.trim() : "";
    if (value.length < 3) return { ok: false, error: "опишіть підкладку хоч кількома словами" };
    if (value.length > CAPTION_MAX) return { ok: false, error: `опис підкладки — до ${CAPTION_MAX} символів` };
    out.musicCaption = value;
  }

  if (body.musicBpm !== undefined) {
    const value = Number(body.musicBpm);
    if (!Number.isInteger(value) || value < BPM_MIN || value > BPM_MAX) {
      return { ok: false, error: `темп — ціле число від ${BPM_MIN} до ${BPM_MAX}` };
    }
    out.musicBpm = value;
  }

  if (body.niche !== undefined) {
    const value = typeof body.niche === "string" ? body.niche.trim() : "";
    if (value.length > NICHE_MAX) return { ok: false, error: `ніша — до ${NICHE_MAX} символів` };
    out.niche = value;
  }

  return { ok: true, value: out };
}
