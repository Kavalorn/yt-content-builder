import { appendFileSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { ConsoleLogger, type LogLevel } from "@nestjs/common";
import { REPO_ROOT } from "./config";

/**
 * Журнал сервера — у вікно і на диск.
 *
 * Сервер працює годинами й переважно без людини: конвеєр іде вночі, сторожі
 * трендів і лімітів прокидаються за розкладом. Доти все, що він казав, жило
 * лише в консолі — а консоль закривають разом із вікном. Питання «що сталося о
 * третій ночі» не мало відповіді взагалі.
 *
 * Тому той самий рядок іде двома шляхами: у вікно, як і раніше, та у файл дня.
 * Запис синхронний навмисно — падіння процесу не має забрати із собою рядок,
 * який його ж і пояснює.
 */

/** Скільки днів тримаємо журнали. Тиждень — це «вчора зламалось», два — із запасом. */
const KEEP_DAYS = 14;

/**
 * У тестах журнал лишається у вікні.
 *
 * Тест піднімає той самий застосунок, і без цієї перевірки кожен прогін лишав
 * би в репозиторії файл — до того ж із датою замороженого часу, тобто з
 * майбутнім або минулим у назві.
 */
const TO_FILE = !process.env.VITEST;

const LOGS = path.join(REPO_ROOT, "logs");

const stamp = (at: Date): string => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}${p(at.getMonth() + 1)}${p(at.getDate())}`;
};

const clock = (at: Date): string => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(at.getHours())}:${p(at.getMinutes())}:${p(at.getSeconds())}`;
};

/** Прибрати журнали, старші за межу. Тиха робота: помилка тут нічого не варта. */
function prune(): void {
  try {
    const edge = Date.now() - KEEP_DAYS * 86_400_000;
    for (const name of readdirSync(LOGS)) {
      if (!name.startsWith("api-") || !name.endsWith(".log")) continue;
      const file = path.join(LOGS, name);
      if (statSync(file).mtimeMs < edge) rmSync(file, { force: true });
    }
  } catch {
    /* немає теки або зайнятий файл — не привід псувати запуск */
  }
}

/**
 * Логер Nest, який ще й пише у файл.
 *
 * Успадкований від рідного `ConsoleLogger`, щоб вікно виглядало точно як
 * раніше: кольори, назва джерела, час. Дописується лише другий шлях.
 */
export class FileLogger extends ConsoleLogger {
  private day = "";

  private write(level: string, message: unknown, context?: string): void {
    if (!TO_FILE) return;

    const at = new Date();
    const today = stamp(at);
    if (today !== this.day) {
      try {
        mkdirSync(LOGS, { recursive: true });
      } catch {
        return;
      }
      this.day = today;
      prune();
    }

    const text = typeof message === "string" ? message : JSON.stringify(message);
    const where = context ? ` [${context}]` : "";
    try {
      appendFileSync(
        path.join(LOGS, `api-${today}.log`),
        `${clock(at)} ${level.padEnd(5)}${where} ${text}\n`,
        "utf8",
      );
    } catch {
      /* диск може бути зайнятий — вікно все одно вже все сказало */
    }
  }

  override log(message: unknown, context?: string): void {
    super.log(message as string, context as string);
    this.write("INFO", message, context);
  }

  override error(message: unknown, stack?: string, context?: string): void {
    super.error(message as string, stack as string, context as string);
    this.write("ERROR", message, context);
    if (stack) this.write("ERROR", stack, context);
  }

  override warn(message: unknown, context?: string): void {
    super.warn(message as string, context as string);
    this.write("WARN", message, context);
  }

  override debug(message: unknown, context?: string): void {
    super.debug(message as string, context as string);
    this.write("DEBUG", message, context);
  }

  override verbose(message: unknown, context?: string): void {
    super.verbose(message as string, context as string);
    this.write("TRACE", message, context);
  }

  override setLogLevels(levels: LogLevel[]): void {
    super.setLogLevels(levels);
  }
}

/** Один на процес: його ж бере і Nest, і код, що пише повз нього. */
export const logger = new FileLogger();
