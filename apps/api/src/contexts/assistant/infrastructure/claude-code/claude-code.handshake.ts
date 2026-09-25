import { Injectable } from "@nestjs/common";
import { spawn, type ChildProcess } from "node:child_process";
import os from "node:os";
import { config } from "../../../../platform/config";
import type { CliModel, CliModels } from "../../domain/claude-code/cli-models";
import { Shell } from "./shell";

type Json = Record<string, unknown>;

const DEFAULT_TIMEOUT_MS = 45_000;
const STDERR_KEEP_CHARS = 2_000;
const INITIALIZE = JSON.stringify({
  type: "control_request",
  request_id: "models",
  request: { subtype: "initialize", hooks: null },
});

/**
 * Список моделей акаунта — рукостисканням `initialize` протоколу stream-json,
 * тим самим, яким меню `/model` будує свій список. Модель не викликається,
 * ліміт підписки не витрачається, сесії на диску не лишається.
 */
@Injectable()
export class ClaudeCodeHandshake {
  listModels(timeoutMs = DEFAULT_TIMEOUT_MS): Promise<CliModels> {
    return new Promise((resolve, reject) => {
      let child: ChildProcess;
      try {
        child = spawn(ClaudeCodeHandshake.command(), {
          shell: true,
          cwd: os.tmpdir(),
          windowsHide: true,
          stdio: ["pipe", "pipe", "pipe"],
        });
      } catch (error) {
        reject(error);
        return;
      }

      let pending = "";
      let stderr = "";
      let settled = false;

      const finish = (settle: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          child.stdin?.end();
        } catch {
          // уже закритий
        }
        Shell.killTree(child);
        settle();
      };

      const timer = setTimeout(
        () => finish(() => reject(new Error(`Claude Code не відповів за ${Math.round(timeoutMs / 1000)} с`))),
        timeoutMs,
      );

      child.stdout?.setEncoding("utf8");
      child.stdout?.on("data", (chunk: string) => {
        pending += chunk;
        for (let nl = pending.indexOf("\n"); nl >= 0; nl = pending.indexOf("\n")) {
          const answer = ClaudeCodeHandshake.answerOf(pending.slice(0, nl).trim());
          pending = pending.slice(nl + 1);
          if (!answer) continue;
          finish(() => (answer instanceof Error ? reject(answer) : resolve(answer)));
          return;
        }
      });

      child.stderr?.setEncoding("utf8");
      child.stderr?.on("data", (chunk: string) => {
        stderr = (stderr + chunk).slice(-STDERR_KEEP_CHARS);
      });

      child.on("error", (error) => finish(() => reject(error)));
      child.on("close", (code) => finish(() => reject(ClaudeCodeHandshake.exitedWithout(code, stderr))));

      child.stdin?.write(`${INITIALIZE}\n`);
    });
  }

  private static command(): string {
    return [
      Shell.quote(config.claude.bin),
      "-p",
      "--input-format stream-json",
      "--output-format stream-json",
      "--verbose",
      "--strict-mcp-config",
    ].join(" ");
  }

  /** Пошта акаунта теж приходить у відповіді, але нікуди не береться. */
  private static answerOf(line: string): CliModels | Error | null {
    if (!line.startsWith("{")) return null;
    let message: { type?: string; response?: Json };
    try {
      message = JSON.parse(line);
    } catch {
      return null;
    }
    if (message.type !== "control_response") return null;

    const response = message.response ?? {};
    if (response.subtype !== "success") {
      const why = typeof response.error === "string" ? response.error : "відмова без пояснень";
      return new Error(`Claude Code не дав списку моделей: ${why}`);
    }

    const body = (response.response ?? {}) as Json;
    const account = (body.account ?? {}) as Json;
    return {
      models: ClaudeCodeHandshake.modelsOf(body.models),
      unavailable: ClaudeCodeHandshake.modelsOf(body.unavailable_models),
      plan: typeof account.subscriptionType === "string" ? account.subscriptionType : null,
    };
  }

  private static modelsOf(raw: unknown): CliModel[] {
    if (!Array.isArray(raw)) return [];
    return raw.filter((m): m is CliModel => !!m && typeof (m as CliModel).value === "string");
  }

  private static exitedWithout(code: number | null, stderr: string): Error {
    const tail = stderr.trim() ? `: ${stderr.trim().split("\n").slice(-3).join(" ")}` : "";
    return new Error(`Claude Code вийшов (код ${code ?? "?"}) без списку моделей${tail}`);
  }
}
