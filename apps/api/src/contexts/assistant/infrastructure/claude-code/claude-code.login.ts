import { Injectable } from "@nestjs/common";
import { spawn, type ChildProcess } from "node:child_process";
import os from "node:os";
import { config } from "../../../../platform/config";
import { ClaudeLoginOutput, type LoginOutcome, type LoginProcess } from "../../domain/claude-code/claude-login";
import { Shell } from "./shell";

const OUTPUT_KEEP_CHARS = 8_000;

/**
 * `claude auth login` без термінала. Посилання він друкує сам, браузер на
 * цій машині відкриває сам, а код зі сторінки входу читає рядком зі stdin —
 * тож stdin лишається відкритим, поки CLI не вийде.
 */
@Injectable()
export class ClaudeCodeLogin {
  start(): LoginProcess {
    const child = spawn(`${Shell.quote(config.claude.bin)} auth login --claudeai`, {
      shell: true,
      cwd: os.tmpdir(),
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let output = "";
    let pending = "";
    let gotUrl: (url: string) => void = () => {};
    let noUrl: (error: Error) => void = () => {};
    const url = new Promise<string>((resolve, reject) => {
      gotUrl = resolve;
      noUrl = reject;
    });
    // Посилання можуть і не чекати: тоді відмова не має валити процес.
    url.catch(() => {});

    const keep = (chunk: string) => {
      output = (output + chunk).slice(-OUTPUT_KEEP_CHARS);
    };

    // Посилання береться лише з цілого рядка: шматок потоку міг обірвати його посередині.
    child.stdout?.setEncoding("utf8");
    child.stdout?.on("data", (chunk: string) => {
      keep(chunk);
      pending += chunk;
      for (let nl = pending.indexOf("\n"); nl >= 0; nl = pending.indexOf("\n")) {
        const found = ClaudeLoginOutput.urlOf(pending.slice(0, nl));
        pending = pending.slice(nl + 1);
        if (found) gotUrl(found);
      }
    });
    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", keep);

    const done = new Promise<LoginOutcome>((resolve) => {
      child.on("error", (error) => {
        noUrl(error);
        resolve({ ok: false, output: error.message });
      });
      child.on("close", (code) => {
        noUrl(new Error(ClaudeLoginOutput.failureOf(output)));
        resolve({ ok: code === 0, output });
      });
    });

    return {
      url,
      done,
      submit: (code) => ClaudeCodeLogin.write(child, `${code.trim()}\n`),
      cancel: () => Shell.killTree(child),
    };
  }

  private static write(child: ChildProcess, line: string): void {
    if (child.stdin?.writable) child.stdin.write(line);
  }
}
