/** Кого саме мали на увазі: майданчик і ім'я акаунта на ньому. */
export type PersonRef = { platform: "x"; handle: string };

/** Ім'я на X: латиниця, цифри й підкреслення, до п'ятнадцяти знаків. */
const X_HANDLE = /^[A-Za-z0-9_]{1,15}$/;

/** Шляхи x.com, які не є профілями: адреса `x.com/home` — це не людина на ім'я home. */
const X_RESERVED = new Set([
  "home",
  "explore",
  "search",
  "notifications",
  "messages",
  "settings",
  "i",
  "intent",
  "share",
  "login",
  "signup",
  "tos",
  "privacy",
]);

export class PersonHandle {
  /**
   * Що вставили в поле: `@karpathy`, `karpathy`, адресу профілю чи навіть
   * посилання на пост — з нього береться автор. `null` — не схоже на людину.
   */
  static parse(raw: string): PersonRef | null {
    const input = raw.trim();
    if (!input) return null;

    const bare = input.replace(/^@/, "");
    if (X_HANDLE.test(bare)) return X_RESERVED.has(bare.toLowerCase()) ? null : { platform: "x", handle: bare };

    let url: URL;
    try {
      url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    } catch {
      return null;
    }
    const host = url.hostname.toLowerCase().replace(/^(www\.|mobile\.)/, "");
    if (host !== "x.com" && host !== "twitter.com") return null;

    const first = url.pathname.split("/").filter(Boolean)[0] ?? "";
    if (!X_HANDLE.test(first) || X_RESERVED.has(first.toLowerCase())) return null;
    return { platform: "x", handle: first };
  }

  /** Id акаунта в нашому каталозі: регістр у X імені не розрізняє. */
  static id(ref: PersonRef): string {
    return `${ref.platform}:${ref.handle.toLowerCase()}`;
  }

  static profileUrl(ref: PersonRef): string {
    return `https://x.com/${ref.handle}`;
  }
}
