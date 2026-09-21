import { readdir } from "node:fs/promises";
import path from "node:path";
import { bfile } from "../../../platform/bunfile";

/**
 * Довідник `src/shared/` — назва, призначення, пропси.
 *
 * Промпт колись просив «перед використанням відкрий файл і подивись справжній
 * підпис». Порада правильна — два числових аргументи в неправильному порядку
 * проходять перевірку типів і падають на рендері, — але ціна виявилась дикою:
 * у сорока девʼяти файлах двісті кілобайт коду, і модель вичитувала їх пачками
 * по десять, а потім перечитувала ті самі знову, бо перший дамп уже загубився
 * серед іншого. Десяток звернень на те, що механічно дістається за мілісекунду.
 *
 * Тому підписи збираються тут і їдуть у промпт готовою таблицею. Порада
 * лишається, але виконувати її більше не треба: підпис уже перед очима.
 *
 * Розбір навмисно текстовий, а не через TypeScript. Файли писані за одним
 * шаблоном (`export const X: React.FC<{…}>`), справжній компілятор коштував би
 * секунд на старті кроку, а виграш був би нульовий: нам потрібен рівно той
 * рядок, який і так видно очима.
 */

export type SharedExport = {
  file: string;
  name: string;
  /** Перший рядок JSDoc — навіщо воно. */
  doc: string;
  /** Пропси компонента або підпис функції, у рядок. */
  signature: string;
};

/** Перше речення JSDoc над оголошенням. Решта — подробиці, тут вони зайві. */
function docAbove(lines: string[], at: number): string {
  let i = at - 1;
  while (i >= 0 && lines[i]!.trim() === "") i--;
  if (i < 0 || !lines[i]!.trim().startsWith("*/")) return "";

  const body: string[] = [];
  for (i--; i >= 0; i--) {
    const line = lines[i]!.trim();
    if (line.startsWith("/**")) break;
    body.unshift(line.replace(/^\*\s?/, ""));
  }

  const text = body.join(" ").replace(/\s+/g, " ").trim();
  const stop = text.search(/\.\s|\.$/);
  return stop === -1 ? text : text.slice(0, stop + 1);
}

/**
 * Тіло `<{ … }>` від відкритої дужки. Рахуємо вкладеність, бо серед пропсів
 * трапляються об'єкти й `React.CSSProperties`-літерали, і наївний пошук `}>`
 * обрізав би підпис на першому вкладеному.
 */
function propsBlock(text: string, from: number): string {
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return text.slice(from + 1, i);
    }
  }
  return "";
}

/** `children?: React.ReactNode; delay?: number` → `children?, delay?: number`. */
function tidy(props: string): string {
  return props
    .split("\n")
    .map((l) => l.replace(/\/\/.*$/, "").trim())
    .filter((l) => l && !l.startsWith("*") && !l.startsWith("/*"))
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/;\s*$/, "");
}

const FC = /export const (\w+): React\.FC<\s*\{/g;
const FN = /export (?:const (\w+) = (\([^)]*\))|function (\w+)(\([^)]*\)))/g;
const TYPE = /export type (\w+) = \{/g;
/** `export const C = {` — палітра, шрифти, easing: цінні самі ключі, не тіло. */
const CONST = /export const (\w+)(?::\s*[^=]+)? = \{/g;

export function parseSharedFile(file: string, text: string): SharedExport[] {
  const lines = text.split("\n");
  const lineAt = (index: number) => text.slice(0, index).split("\n").length - 1;
  const out: SharedExport[] = [];

  for (const m of text.matchAll(FC)) {
    const open = m.index! + m[0].length - 1;
    out.push({
      file,
      name: m[1]!,
      doc: docAbove(lines, lineAt(m.index!)),
      signature: `{ ${tidy(propsBlock(text, open))} }`,
    });
  }

  for (const m of text.matchAll(FN)) {
    const name = m[1] ?? m[3]!;
    // React.FC вже зібрано вище — інакше компонент потрапив би сюди вдруге.
    if (out.some((e) => e.name === name)) continue;
    out.push({
      file,
      name,
      doc: docAbove(lines, lineAt(m.index!)),
      signature: (m[2] ?? m[4] ?? "()").replace(/\s+/g, " "),
    });
  }

  for (const m of text.matchAll(CONST)) {
    const name = m[1]!;
    if (out.some((e) => e.name === name)) continue;
    const keys = [...propsBlock(text, m.index! + m[0].length - 1).matchAll(/^\s{2}(\w+):/gm)].map(
      (k) => k[1]!,
    );
    if (keys.length === 0) continue;
    out.push({
      file,
      name,
      doc: docAbove(lines, lineAt(m.index!)),
      signature: `{ ${keys.join(", ")} }`,
    });
  }

  for (const m of text.matchAll(TYPE)) {
    const open = m.index! + m[0].length - 1;
    out.push({
      file,
      name: m[1]!,
      doc: docAbove(lines, lineAt(m.index!)),
      signature: `type { ${tidy(propsBlock(text, open))} }`,
    });
  }

  return out;
}

/** Усі підписи `src/shared/`, готові до вставки в промпт. */
export async function sharedApi(dir: string): Promise<string> {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    // Довідник — зручність, а не умова роботи: без нього промпт просто
    // повертається до «відкрий файл сам».
    return "";
  }

  const files = names.filter((n) => /\.tsx?$/.test(n)).sort();
  const blocks: string[] = [];

  for (const name of files) {
    const text = await bfile(path.join(dir, name)).text();
    const exports = parseSharedFile(name, text);
    if (exports.length === 0) continue;

    const rows = exports.map((e) => {
      const doc = e.doc ? ` — ${e.doc}` : "";
      return `  ${e.name} ${e.signature}${doc}`;
    });
    blocks.push(`${name}\n${rows.join("\n")}`);
  }

  return blocks.join("\n\n");
}
