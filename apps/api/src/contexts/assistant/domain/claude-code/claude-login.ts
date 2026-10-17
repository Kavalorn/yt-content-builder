/** Виклик Claude, що впав на вході в акаунт. */
export type SignInProblem = { message: string; at: number };

export type LoginOutcome = { ok: boolean; output: string };

/** Запущений `claude auth login`: живе, поки людина не ввійде або не передумає. */
export type LoginProcess = {
  /** Сторінка входу — CLI друкує її першою. */
  readonly url: Promise<string>;
  /** CLI виходить сам — і після колбеку браузера на цій машині, і після коду. */
  readonly done: Promise<LoginOutcome>;
  submit(code: string): void;
  cancel(): void;
};

/** Посилання в терміналі може їхати всередині OSC 8 — тоді воно двічі, і обидва однакові. */
const URL = /https:\/\/[^\s\x07\x1b"'<>]+/;
const TERMINAL_CODES = /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b\[[0-9;?]*[ -/]*[@-~]/g;
const FAILED = /Login failed:\s*([^\n]+)/;
const NOISE = /^(?:Opening browser|If the browser didn't open|Paste code here)/;

/** Що друкує `claude auth login` і що він чекає у відповідь. */
export class ClaudeLoginOutput {
  static urlOf(line: string): string | null {
    return URL.exec(line)?.[0] ?? null;
  }

  /** Сторінка входу показує код як `code#state`; без другої половини CLI його відкидає й чекає далі. */
  static isCode(code: string): boolean {
    const [value, state] = code.trim().split("#");
    return !!value && !!state;
  }

  /** «Login failed: …» — це й є причина; решта виводу — запрошення, а не пояснення. */
  static failureOf(output: string): string {
    const plain = output.replace(TERMINAL_CODES, "");
    const said = FAILED.exec(plain)?.[1]?.trim();
    if (said) return said;
    const tail = plain
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !NOISE.test(line))
      .slice(-3)
      .join(" ");
    return tail || "CLI вийшов без пояснень";
  }
}
