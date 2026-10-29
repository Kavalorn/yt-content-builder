import { Injectable } from "@nestjs/common";
import { readText } from "../../../../platform/files";
import { ModelCallService } from "../../../assistant/public-api";
import { References, type RefReading } from "../../domain/refs";
import { ScriptBlocks } from "../../domain/script-blocks";
import { ShortSentences } from "../../domain/short-sentences";
import type { StepContext } from "../pipeline/pipeline-step";
import { ScriptPrompt, type ScriptBrief } from "../prompts/script";

type Reading = { opened: Set<string>; read: Set<string>; failed: Map<string, string>; research: boolean };
type ToolResult = { ok: boolean; text: string };

/**
 * Що модель зробила з джерелами — і чи відкрила звіт дослідження. `found` —
 * прочитані сторінки, яких людина не давала: модель знайшла їх сама.
 */
export type ScriptReading = RefReading & { research: boolean; found: string[] };

/**
 * Текст пише модель — і лишає слід, що вона зробила з джерелами. Виклик
 * WebFetch — ще не прочитане: 404 чи порожня оболонка — теж виклик.
 */
@Injectable()
export class ScriptWriter {
  constructor(private readonly calls: ModelCallService) {}

  async write(ctx: StepContext, brief: ScriptBrief): Promise<ScriptReading> {
    const reading: Reading = { opened: new Set(), read: new Set(), failed: new Map(), research: false };
    const byFile = ScriptWriter.downloaded(brief, reading);

    ctx.progress({ done: 0, total: 2, message: "пишу текст" });
    await this.calls.call(ctx, "script", "script", {
      prompt: ScriptPrompt.build(brief, this.calls.dialectFor(ctx.jobId, "script")),
      profile: "script",
      needs: "agent",
      // Писати текст на диск і читати джерела — рівно це, і нічого більше.
      tools: "coding",
      web: true,
      // З теки каналу: там його конституція.
      cwd: ctx.app.root,
      onTool: (name, input) => ScriptWriter.trace(ctx, reading, name, input),
      onToolResult: (name, input, result) => ScriptWriter.outcome(ctx, reading, byFile, brief, name, input, result),
    });

    ScriptWriter.report(ctx, brief, reading);
    const found = [...reading.read].filter((url) => !brief.refs.some((ref) => url.startsWith(ref.url)));
    if (found.length > 0) ctx.log(`добрано джерел: ${found.length} — ${found.join(", ")}`);
    return { ...reading, found };
  }

  /**
   * Речення коротші за шість слів, що пережили промпт, — тій самій сесії ще раз,
   * лише їх. Що лишилось і після цього — у журнал дослівно: третього заходу немає.
   * Збій виклику кроку не валить: текст уже написано, а короткі речення — не брак.
   */
  async mergeShort(ctx: StepContext, scriptPath: string): Promise<void> {
    const short = ShortSentences.find(ScriptBlocks.of(await readText(scriptPath)));
    if (short.length === 0) return;

    ctx.log(`речень коротших за ${ShortSentences.MIN_WORDS} слів: ${short.length} — переписую тією ж сесією`);
    ctx.progress({ done: 1, total: 2, message: "переписую короткі речення" });
    try {
      await this.calls.call(ctx, "script-short", "script", {
        prompt: ScriptPrompt.mergeShort(scriptPath, short, this.calls.dialectFor(ctx.jobId, "script")),
        profile: "script",
        needs: "agent",
        tools: "coding",
        cwd: ctx.app.root,
      });
    } catch (error) {
      if (ctx.signal.aborted) throw error;
      ctx.log(`короткі речення не переписались: ${(error as Error).message}`, "warn");
    }

    const left = ShortSentences.find(ScriptBlocks.of(await readText(scriptPath)));
    if (left.length === 0) return;
    ctx.log(
      `лишились речення коротші за ${ShortSentences.MIN_WORDS} слів (${left.length}): ` +
        left.map((s) => `блок ${s.block} — «${s.text}»`).join("; "),
      "warn",
    );
  }

  /** Завантажене сервером: ім'я файлу → посилання; не завантажене — поки «не прочиталось». */
  private static downloaded(brief: ScriptBrief, reading: Reading): Map<string, string> {
    const byFile = new Map<string, string>();
    brief.sources?.forEach((f, i) => {
      const ref = brief.refs[i];
      if (!ref) return;
      if (f.file !== null) byFile.set(ScriptWriter.baseName(f.file), ref.url);
      else reading.failed.set(ref.url, f.why);
    });
    return byFile;
  }

  private static trace(ctx: StepContext, reading: Reading, name: string, input: unknown): void {
    if (name !== "WebFetch" && name !== "WebSearch") return;
    const args = input as { url?: string; query?: string } | undefined;
    const what = args?.url ?? args?.query;
    if (!what || reading.opened.has(what)) return;
    reading.opened.add(what);
    ctx.log(`${name === "WebFetch" ? "читаю" : "шукаю"}: ${what}`, "debug");
  }

  private static outcome(
    ctx: StepContext,
    reading: Reading,
    byFile: Map<string, string>,
    brief: ScriptBrief,
    name: string,
    input: unknown,
    result: ToolResult,
  ): void {
    if (name === "Read" || name === "read") {
      const args = (input ?? {}) as { file_path?: string; path?: string };
      const file = args.file_path ?? args.path;
      if (file) ScriptWriter.readLocal(ctx, reading, byFile, brief, ScriptWriter.baseName(file), result.ok);
      return;
    }
    // Файли модель охоче читає й шелом — `cat` одразу кількох. Без цього
    // прочитане так виглядало б невідкритим, і журнал скаржився б на рівному місці.
    if (name === "Bash" || name === "bash") {
      const command = ((input ?? {}) as { command?: string }).command?.toLowerCase() ?? "";
      const research = brief.research ? [ScriptWriter.baseName(brief.research.file)] : [];
      for (const base of [...byFile.keys(), ...research]) {
        if (command.includes(base)) ScriptWriter.readLocal(ctx, reading, byFile, brief, base, result.ok);
      }
      return;
    }
    if (name !== "WebFetch") return;
    const url = (input as { url?: string } | undefined)?.url;
    if (!url) return;
    if (result.ok) {
      reading.read.add(url);
      reading.failed.delete(url);
    } else if (!reading.read.has(url)) {
      const why = ScriptWriter.reasonOf(result.text);
      reading.failed.set(url, why);
      ctx.log(`не прочиталось: ${url} — ${why}`, "debug");
    }
  }

  /** Відкритий файл на диску — звіт дослідження чи завантажене сервером джерело. */
  private static readLocal(
    ctx: StepContext,
    reading: Reading,
    byFile: Map<string, string>,
    brief: ScriptBrief,
    base: string,
    ok: boolean,
  ): void {
    const research = brief.research;
    if (research && base === ScriptWriter.baseName(research.file)) {
      if (ok && !reading.research) ctx.log(`читаю дослідження: ${research.name}`, "debug");
      reading.research ||= ok;
      return;
    }
    const url = byFile.get(base);
    if (!url || !ok || reading.read.has(url)) return;
    reading.opened.add(url);
    reading.read.add(url);
    ctx.log(`читаю завантажене: ${url}`, "debug");
  }

  /** Мовчазний недобір джерел: половина списку лишилась непрочитаною. */
  private static report(ctx: StepContext, brief: ScriptBrief, reading: Reading): void {
    if (brief.research && !reading.research) ctx.log(`модель не відкрила дослідження «${brief.research.name}»`, "warn");
    const { failed, missed } = References.outcome(brief.refs, reading);
    if (missed.length > 0) ctx.log(`не відкрито ${missed.length} з ${brief.refs.length} джерел: ${missed.join(", ")}`, "warn");
    if (failed.length > 0) {
      ctx.log(
        `не прочиталось ${failed.length} з ${brief.refs.length} джерел: ${failed.map((f) => `${f.url} — ${f.why}`).join("; ")}`,
        "warn",
      );
    }
  }

  /** Модель пише шлях як їй зручно — з будь-якими скісними. */
  private static baseName(file: string): string {
    return (file.split(/[\\/]/).pop() ?? file).toLowerCase();
  }

  private static reasonOf(text: string): string {
    return (text.split("\n").find((line) => line.trim()) ?? "без пояснення").trim().slice(0, 240);
  }
}
