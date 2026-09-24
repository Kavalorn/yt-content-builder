/**
 * Перевірка тексту інтерфейсу: екран не пояснює себе абзацами.
 *
 * На екрані лишається те, з чим працюють: назви, значення, стан, помилка й
 * наступна дія. Як і чому щось працює, — за іконкою ⓘ (`InfoTip`): хто хоче
 * знати, відкриє, а решті пояснення не заступає самих налаштувань.
 *
 * Правило одне: у розмітці не буває шматка тексту довшого за LIMIT символів
 * поза `InfoTip`. Рахується текст, який видно разом: усі літерали всередині
 * одного елемента, з обох гілок умови — довша. Атрибути теж — окрім тих, що
 * на екран не потрапляють (`className`, `href`) або вже сховані (`title`).
 *
 * Текст, що приходить даними (помилка сервера, назва відео), перевірка не
 * бачить і не повинна: мова про те, що написано в коді інтерфейсу.
 */

import path from "node:path";
import { createRequire } from "node:module";
import type * as TS from "typescript";

const WEB = path.resolve(import.meta.dir, "..", "apps", "web");
const ts = createRequire(path.join(WEB, "package.json"))("typescript") as typeof TS;

/** Довше за це — вже абзац, а не підпис чи стан. */
const LIMIT = 60;

/** Куди текст не заходить: він там схований до кліку. */
const HIDDEN_TAGS = new Set(["InfoTip"]);

/** Атрибути, яких не видно на екрані, — або видно лише за ⓘ чи при наведенні. */
const SILENT_ATTRS = new Set([
  "info",
  "className",
  "style",
  "href",
  "src",
  "alt",
  "d",
  "points",
  "viewBox",
  "transform",
  "id",
  "htmlFor",
  "key",
  "type",
  "rel",
  "target",
  "accept",
  "pattern",
  "title",
  "ariaLabel",
  "value",
  "defaultValue",
]);

type Violation = { file: string; line: number; length: number; sample: string };

const squash = (text: string) => text.replace(/\s+/g, " ");

/**
 * Скільки тексту може показати вираз. З двох гілок умови видно одну — береться
 * довша; з шаблону рахуються його сталі частини.
 */
function literal(expr: TS.Expression | undefined): string {
  if (!expr) return "";
  if (ts.isParenthesizedExpression(expr)) return literal(expr.expression);
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return squash(expr.text);
  if (ts.isTemplateExpression(expr)) {
    return squash(expr.head.text + expr.templateSpans.map((s) => s.literal.text).join(""));
  }
  if (ts.isConditionalExpression(expr)) {
    const a = literal(expr.whenTrue);
    const b = literal(expr.whenFalse);
    return a.length >= b.length ? a : b;
  }
  if (ts.isBinaryExpression(expr)) {
    const op = expr.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken) return literal(expr.right);
    if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
      const a = literal(expr.left);
      const b = literal(expr.right);
      return a.length >= b.length ? a : b;
    }
    if (op === ts.SyntaxKind.PlusToken) return literal(expr.left) + literal(expr.right);
  }
  return "";
}

const tagName = (node: TS.JsxElement | TS.JsxSelfClosingElement): string =>
  (ts.isJsxElement(node) ? node.openingElement.tagName : node.tagName).getText();

function check(file: string, text: string, out: Violation[]) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const report = (node: TS.Node, value: string) => {
    const shown = value.trim();
    if (shown.length <= LIMIT) return;
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    out.push({ file, line: line + 1, length: shown.length, sample: shown.slice(0, 70) });
  };

  const attributes = (attrs: TS.JsxAttributes) => {
    for (const attr of attrs.properties) {
      if (!ts.isJsxAttribute(attr) || !attr.initializer) continue;
      const name = attr.name.getText();
      if (SILENT_ATTRS.has(name) || name.startsWith("aria-") || name.startsWith("data-")) continue;
      const init = attr.initializer;
      const value = ts.isStringLiteral(init)
        ? squash(init.text)
        : ts.isJsxExpression(init)
          ? literal(init.expression)
          : "";
      report(attr, value);
    }
  };

  const visit = (node: TS.Node) => {
    // Розмітка в `info` — теж уміст ⓘ: `<Field info={<p>…</p>} />`.
    if (ts.isJsxAttribute(node) && node.name.getText() === "info") return;

    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      if (HIDDEN_TAGS.has(tagName(node))) return;
      attributes(ts.isJsxElement(node) ? node.openingElement.attributes : node.attributes);
    }

    if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
      let own = "";
      for (const child of node.children) {
        if (ts.isJsxText(child)) own += squash(child.text);
        else if (ts.isJsxExpression(child)) own += literal(child.expression);
      }
      report(node, own);
    }

    ts.forEachChild(node, visit);
  };

  visit(source);
}

const violations: Violation[] = [];
let checked = 0;

for (const dir of ["src", "app"]) {
  for await (const entry of new Bun.Glob("**/*.tsx").scan({ cwd: path.join(WEB, dir) })) {
    const file = `apps/web/${dir}/${entry.replaceAll("\\", "/")}`;
    check(file, await Bun.file(path.join(WEB, dir, entry)).text(), violations);
    checked++;
  }
}

for (const v of violations) console.log(`${v.file}:${v.line}\n    ${v.length} символів: «${v.sample}…»`);

console.log(
  violations.length === 0
    ? `текст інтерфейсу стислий: перевірено ${checked} файлів`
    : `\nабзаців в інтерфейсі: ${violations.length} — пояснення ховаються за InfoTip (apps/web/CLAUDE.md)`,
);

process.exit(violations.length ? 1 : 0);
