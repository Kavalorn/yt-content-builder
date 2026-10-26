/**
 * JSON у кінці відповіді моделі. Модель майже завжди додає абзац поза JSON,
 * тож шукаємо останній об'єкт, який розбирається.
 */

const CONTROL_ESCAPES: Record<string, string> = { "\n": String.raw`\n`, "\r": String.raw`\r`, "\t": String.raw`\t` };

/** Крок назад — явно: `lastIndexOf` з від'ємним індексом зациклився б на нулі. */
export function lastJsonObject(text: string): Record<string, unknown> | null {
  const end = text.lastIndexOf("}");
  if (end < 0) return null;
  for (let start = text.lastIndexOf("{", end); start >= 0; start -= 1) {
    if (text[start] !== "{") continue;
    const slice = text.slice(start, end + 1);
    const value = tryParse(slice) ?? tryParse(escapeControls(slice));
    if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  }
  return null;
}

function tryParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Справжній перенос усередині рядка — формально зламаний JSON, по суті та сама відповідь. */
function escapeControls(raw: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (const ch of raw) {
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    out += inString && CONTROL_ESCAPES[ch] ? CONTROL_ESCAPES[ch] : ch;
  }
  return out;
}
