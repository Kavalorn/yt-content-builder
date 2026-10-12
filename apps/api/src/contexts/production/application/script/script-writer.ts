import { Injectable } from "@nestjs/common";
import { ModelCallService } from "../../../assistant/public-api";
import { References, type RefReading } from "../../domain/refs";
import type { StepContext } from "../pipeline/pipeline-step";
import { ScriptPrompt, type ScriptBrief } from "../prompts/script";

type Reading = { opened: Set<string>; read: Set<string>; failed: Map<string, string>; research: boolean };
type ToolResult = { ok: boolean; text: string };

/** Що модель зробила з джерелами — і чи відкрила звіт дослідження. */
export type ScriptReading = RefReading & { research: boolean };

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
    return reading;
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
      const research = brief.research;
      if (file && research && ScriptWriter.baseName(file) === ScriptWriter.baseName(research.file)) {
        if (result.ok && !reading.research) ctx.log(`читаю дослідження: ${research.name}`, "debug");
        reading.research ||= result.ok;
        return;
      }
      const url = file ? byFile.get(ScriptWriter.baseName(file)) : undefined;
      if (!url || !result.ok || reading.read.has(url)) return;
      reading.opened.add(url);
      reading.read.add(url);
      ctx.log(`читаю завантажене: ${url}`, "debug");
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
