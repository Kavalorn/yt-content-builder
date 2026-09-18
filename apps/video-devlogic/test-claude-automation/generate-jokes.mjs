#!/usr/bin/env node
// Headless-виклик Claude Code: 5 жартів у структурованому JSON → jokes.json.
//
//   node generate-jokes.mjs
//   CLAUDE_BIN="C:\path\claude.cmd" node generate-jokes.mjs

import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { text } from "node:stream/consumers";
import { fileURLToPath } from "node:url";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "jokes.json");
const TIMEOUT_MS = 120_000;

const PROMPT = "Write exactly 5 short jokes about software development.";

// Контракт описаний один раз і тут: --json-schema змушує CLI повернути
// саме цю структуру, тому перевіряти поля вручну вже не треба.
const SCHEMA = {
  type: "object",
  properties: {
    jokes: {
      type: "array",
      minItems: 5,
      maxItems: 5,
      items: {
        type: "object",
        properties: { id: { type: "number" }, joke: { type: "string" } },
        required: ["id", "joke"],
        additionalProperties: false,
      },
    },
  },
  required: ["jokes"],
  additionalProperties: false,
};

// І cmd.exe, і sh розуміють \" всередині лапок — одне екранування на обидві платформи.
const quote = (value) => `"${value.replaceAll('"', '\\"')}"`;

async function runClaude(prompt, schema) {
  const bin = process.env.CLAUDE_BIN ?? "claude";

  // Команда одним рядком, бо на Windows `claude` — це .cmd, який без shell не
  // запуститься. Промпт іде через stdin, щоб не екранувати ще й його.
  const child = spawn(
    `${quote(bin)} -p --output-format json --tools "" --json-schema ${quote(JSON.stringify(schema))}`,
    { shell: true, windowsHide: true, signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  child.stdin.end(prompt);

  const [stdout, stderr, [code]] = await Promise.all([
    text(child.stdout),
    text(child.stderr),
    once(child, "close"),
  ]);

  if (code !== 0) throw new Error(stderr.trim() || `claude завершився з кодом ${code}`);

  const envelope = JSON.parse(stdout);
  if (envelope.is_error) throw new Error(envelope.result);

  return JSON.parse(envelope.result);
}

try {
  const { jokes } = await runClaude(PROMPT, SCHEMA);
  await writeFile(OUT, JSON.stringify(jokes, null, 2) + "\n");
  console.log(`✓ ${jokes.length} жартів → ${OUT}`);
} catch (err) {
  const reason =
    err.name === "AbortError" ? `claude не відповів за ${TIMEOUT_MS / 1000} с` : err.message;
  console.error(`✗ ${reason}`);
  process.exitCode = 1;
}
