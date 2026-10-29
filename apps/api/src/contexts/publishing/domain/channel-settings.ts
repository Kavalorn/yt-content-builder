import {
  BPM_MAX,
  BPM_MIN,
  CHANNEL_SETTING_KEYS,
  PRIVACIES,
  type ChannelSettingKey,
  type ChannelSettings,
  type Privacy,
} from "@ycb/contracts";

/** Своє в кожного каналу: мова, категорія, приватність, стиль підкладки, ніша, монетизація. */

/** Як налаштування лежать у рядку каналу: `null` — як у конфігу. */
export type StoredSettings = { [K in ChannelSettingKey]: ChannelSettings[K] | null };

const LANGUAGE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;

const CATEGORY = /^\d{1,3}$/;

const CAPTION_MAX = 1000;

const NICHE_MAX = 300;

/** Година виходу — `"HH:MM"`, 24 години. */
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const isTimes = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length === 7 && value.every((t) => typeof t === "string" && TIME.test(t));

export type SettingsCheck =
  | { ok: true; value: Partial<ChannelSettings> }
  | { ok: false; error: string };

export class ChannelSettingsRules {
  /** Налаштування, якими канал живе насправді, — і що з них узято з конфігу. */
  static effective(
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

  /**
   * Години виходу з колонки. Зіпсований запис читається як відсутній: краще
   * типові години, ніж відкладена публікація, що падає на розборі.
   */
  static readTimes(raw: string | null): string[] | null {
    if (raw === null) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      return isTimes(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  /** Латка налаштувань, що прийшла ззовні. */
  static check(raw: unknown): SettingsCheck {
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

    if (body.publishTimes !== undefined) {
      if (!isTimes(body.publishTimes)) {
        return { ok: false, error: "години виходу — сім значень «ГГ:ХХ», з понеділка" };
      }
      out.publishTimes = [...body.publishTimes];
    }

    if (body.monetize !== undefined) {
      if (typeof body.monetize !== "boolean") return { ok: false, error: "монетизація — так чи ні" };
      out.monetize = body.monetize;
    }

    return { ok: true, value: out };
  }
}
