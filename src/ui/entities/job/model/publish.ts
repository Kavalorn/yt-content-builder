import type { JobSummary, Privacy } from "@/shared/api";
import { fmt } from "@/shared/lib";

/**
 * Доля відео на каналі — одним рядком.
 *
 * Список задач відповідає на два питання, і друге з них — «воно вже на
 * YouTube?». Відповідь складається з трьох різних джерел: чи є `videoId`, з
 * якою приватністю воно лягло і чи призначено годину, коли стане публічним.
 * Читати їх нарізно в кожній картці означає щоразу складати ту саму головоломку,
 * тому вона складається тут — один раз і з назвою.
 *
 * Окремий випадок, заради якого це й заведено: відео вже на каналі, але
 * приватне. Вивантаження відбулось, а публікації — ні, і сплутати ці два стани
 * найлегше саме тоді, коли ціна помилки найвища.
 */

export type PublishTone = "on-air" | "planned" | "waiting" | "idle" | "bad";

export type PublishLine = {
  tone: PublishTone;
  /** Головне: що з відео просто зараз. */
  label: string;
  /** Подробиця, без якої головне читається неоднозначно. */
  hint: string | null;
  /** Подробиця — не пояснення, а вада: щось поїхало не так, як просили. */
  flaw: boolean;
};

const PRIVACY: Record<Privacy, string> = {
  private: "приватно",
  unlisted: "за посиланням",
  public: "публічно",
};

const privacyLabel = (privacy: string | null) =>
  privacy ? (PRIVACY[privacy as Privacy] ?? privacy) : "на каналі";

/**
 * Час відкладеної публікації, який ще попереду.
 *
 * Дата в минулому — не помилка: YouTube уже перемкнув відео на публічне, а
 * поле лишилось. Обіцяти «вийде вчора» не можна.
 */
function ahead(iso: string | null): number | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) && ts > Date.now() ? ts : null;
}

export function publishLine(job: JobSummary): PublishLine {
  const { publish } = job;
  const step = job.steps.find((s) => s.key === "publish");

  if (publish.videoId) {
    const flaw = publish.thumbOk ? null : "мініатюра не доїхала";
    const at = ahead(publish.scheduledAt);

    if (at) {
      return {
        tone: "planned",
        label: `вийде ${fmt.stamp(at)}`,
        hint: flaw ?? `на каналі, поки ${privacyLabel(publish.privacy)}`,
        flaw: flaw !== null,
      };
    }

    const shown = publish.privacy === "public" || publish.privacy === "unlisted";
    return {
      tone: shown ? "on-air" : "planned",
      label: `на каналі · ${privacyLabel(publish.privacy)}`,
      hint: flaw ?? (publish.publishedAt ? `вивантажено ${fmt.stamp(publish.publishedAt)}` : null),
      flaw: flaw !== null,
    };
  }

  // Скільки ще роботи до кінця прогону — і є відповідь на «коли очікується».
  const eta = job.leftSec ? `≈ ${fmt.span(job.leftSec)} роботи` : null;

  if (step?.status === "failed" || job.status === "failed") {
    return { tone: "bad", label: "на канал не поїхало", hint: job.error ?? null, flaw: true };
  }

  if (job.status === "cancelled") {
    return { tone: "idle", label: "скасовано", hint: null, flaw: false };
  }

  if (step?.status === "running") {
    return { tone: "on-air", label: "вантажиться на канал", hint: null, flaw: false };
  }

  if (step?.status === "waiting" || step?.status === "awaiting_input") {
    return { tone: "waiting", label: "чекає вашого «Опублікувати»", hint: null, flaw: false };
  }

  if (step?.status === "skipped") {
    return { tone: "idle", label: "публікацію пропущено", hint: null, flaw: false };
  }

  /*
   * Годину виставили наперед, а відео ще не на каналі.
   *
   * Картку публікації тепер заповнюють задовго до вивантаження, тож дата
   * з'являється раніше за саме відео. Сказати про неї треба — це план каналу,
   * — але не тими словами, що про викладене: там годину тримає YouTube, а тут
   * поки лише ми.
   */
  const wanted = ahead(publish.scheduledAt);
  if (wanted) {
    return {
      tone: "planned",
      label: `намічено на ${fmt.stamp(wanted)}`,
      hint: eta ?? "ще не на каналі",
      flaw: false,
    };
  }

  return {
    tone: "idle",
    label: step?.mode === "confirm" ? "спитає перед вивантаженням" : "поїде на канал само",
    hint: eta,
    flaw: false,
  };
}

/** Відео вже лежить на YouTube — байдуже, видиме воно чи ні. */
export const isOnChannel = (job: JobSummary) => Boolean(job.publish.videoId);
