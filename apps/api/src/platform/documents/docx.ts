import { readZip, type ZipEntries } from "./zip";

/**
 * Текст документа Word — так, як його прочитає модель.
 *
 * Розмітка лишається там, де вона несе зміст: заголовки — `#`, списки — з
 * номерами (звіти дослідників посилаються на джерела саме за номером у списку
 * «Works cited»), таблиці — рядками з `|`, посилання — адресою в дужках поруч
 * із текстом, виноски — `[n]` у тексті й списком наприкінці. Решта — шрифти,
 * кольори, картинки — не потрібна нікому, хто пише з документа сценарій.
 */

export type DocxText = { text: string; title: string | null };

export class DocxError extends Error {
  override name = "DocxError";
}

const TOKEN = /<(\/?)([\w:.-]+)((?:\s[^>]*?)?)(\/?)>|<[?!][^>]*>|([^<]+)/g;

/** Довший перший рядок — уже абзац, а не назва. */
const TITLE_MAX = 160;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, body: string) => {
    if (body[0] !== "#") return ENTITIES[body] ?? whole;
    const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
    try {
      return String.fromCodePoint(code);
    } catch {
      return whole;
    }
  });
}

function attr(attrs: string, name: string): string | null {
  const found = new RegExp(`\\s${name}="([^"]*)"`).exec(attrs);
  return found ? decode(found[1]!) : null;
}

/** Зв'язки документа: `rId7` → адреса посилання. */
function relations(xml: string | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of (xml ?? "").matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const id = attr(m[1]!, "Id");
    const target = attr(m[1]!, "Target");
    if (id && target && /^(?:https?:|mailto:)/i.test(target)) out.set(id, target);
  }
  return out;
}

const HEADING_NAME = /^(?:heading|заголовок)\s*(\d)$/i;

/** Рівень заголовка зі стилю: `Heading2`, «heading 2», «Заголовок 2», `Title`. */
function levelOfName(name: string): number {
  const heading = HEADING_NAME.exec(name.trim());
  if (heading) return Math.min(6, Math.max(1, Number(heading[1])));
  return /^title$/i.test(name.trim()) ? 1 : 0;
}

/**
 * Стилі абзаців, що є заголовками. Id стилю буває будь-яким («1» у
 * локалізованому Word), тож дивимось і на його назву, і на рівень структури.
 */
function headingStyles(xml: string | undefined): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of (xml ?? "").matchAll(/<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g)) {
    const id = attr(m[1]!, "w:styleId");
    if (!id) continue;
    const name = /<w:name\b([^>]*)\/?>/.exec(m[2]!);
    const outline = /<w:outlineLvl\b([^>]*)\/?>/.exec(m[2]!);
    const byOutline = outline ? Number(attr(outline[1]!, "w:val")) + 1 : 0;
    const level = Math.max(levelOfName(id), name ? levelOfName(attr(name[1]!, "w:val") ?? "") : 0) || (byOutline <= 6 ? byOutline : 0);
    if (level > 0) out.set(id, level);
  }
  return out;
}

type Level = { format: string; start: number };

/** Формат кожного рівня кожного списку: маркер чи номер, і з чого номер починається. */
function numbering(xml: string | undefined): Map<string, Level[]> {
  const abstract = new Map<string, Level[]>();
  for (const m of (xml ?? "").matchAll(/<w:abstractNum\b([^>]*)>([\s\S]*?)<\/w:abstractNum>/g)) {
    const id = attr(m[1]!, "w:abstractNumId");
    if (id === null) continue;
    const levels: Level[] = [];
    for (const lvl of m[2]!.matchAll(/<w:lvl\b([^>]*)>([\s\S]*?)<\/w:lvl>/g)) {
      const at = Number(attr(lvl[1]!, "w:ilvl") ?? 0);
      const format = /<w:numFmt\b([^>]*)\/?>/.exec(lvl[2]!);
      const start = /<w:start\b([^>]*)\/?>/.exec(lvl[2]!);
      levels[at] = {
        format: format ? (attr(format[1]!, "w:val") ?? "decimal") : "decimal",
        start: start ? Number(attr(start[1]!, "w:val") ?? 1) : 1,
      };
    }
    abstract.set(id, levels);
  }

  const out = new Map<string, Level[]>();
  for (const m of (xml ?? "").matchAll(/<w:num\b([^>]*)>([\s\S]*?)<\/w:num>/g)) {
    const id = attr(m[1]!, "w:numId");
    const ref = /<w:abstractNumId\b([^>]*)\/?>/.exec(m[2]!);
    const levels = ref ? abstract.get(attr(ref[1]!, "w:val") ?? "") : undefined;
    if (id && levels) out.set(id, levels);
  }
  return out;
}

type Para = { parts: string[]; style: string | null; outline: number; list: { num: string; level: number } | null };
type Table = { rows: string[][]; row: string[] | null; cell: string[] | null };
type Block = { text: string; list: boolean; heading: number };

/** Абзаци, списки й таблиці одного шматка XML — тіла документа чи однієї виноски. */
class Body {
  readonly blocks: Block[] = [];
  private readonly paras: Para[] = [];
  private readonly tables: Table[] = [];
  private readonly links: { url: string | null; from: number }[] = [];
  private readonly counters = new Map<string, number[]>();
  private runs = 0;
  private skip = 0;
  private inText = false;
  private inProps = false;

  constructor(
    private readonly rels: Map<string, string>,
    private readonly styles: Map<string, number>,
    private readonly lists: Map<string, Level[]>,
  ) {}

  feed(xml: string): this {
    for (const m of xml.matchAll(TOKEN)) {
      if (m[5] !== undefined) {
        if (this.inText && !this.skip) this.push(decode(m[5]));
        continue;
      }
      if (m[2] === undefined) continue;
      if (m[1]) this.close(m[2]);
      else {
        this.open(m[2], m[3] ?? "");
        if (m[4]) this.close(m[2]);
      }
    }
    return this;
  }

  private get para(): Para | undefined {
    return this.paras[this.paras.length - 1];
  }

  private push(text: string): void {
    this.para?.parts.push(text);
  }

  private open(name: string, attrs: string): void {
    // Запасна копія текстового поля: те саме, що й основна, вдруге.
    if (name === "mc:Fallback") this.skip++;
    if (this.skip) return;

    const para = this.para;
    switch (name) {
      case "w:p":
        this.paras.push({ parts: [], style: null, outline: 0, list: null });
        return;
      case "w:pPr":
        this.inProps = true;
        return;
      case "w:pStyle":
        if (para && this.inProps) para.style = attr(attrs, "w:val");
        return;
      case "w:outlineLvl": {
        const level = Number(attr(attrs, "w:val") ?? 9) + 1;
        if (para && this.inProps && level <= 6) para.outline = level;
        return;
      }
      case "w:ilvl":
        if (para && this.inProps) para.list = { num: para.list?.num ?? "", level: Number(attr(attrs, "w:val") ?? 0) };
        return;
      case "w:numId":
        if (para && this.inProps) para.list = { num: attr(attrs, "w:val") ?? "", level: para.list?.level ?? 0 };
        return;
      case "w:r":
        this.runs++;
        return;
      case "w:t":
        this.inText = true;
        return;
      case "w:tab":
        if (this.runs) this.push("\t");
        return;
      case "w:br":
      case "w:cr":
        if (this.runs) this.push("\n");
        return;
      case "w:noBreakHyphen":
        this.push("-");
        return;
      case "w:footnoteReference":
      case "w:endnoteReference":
        this.push(`[${attr(attrs, "w:id") ?? "?"}]`);
        return;
      case "w:hyperlink": {
        const id = attr(attrs, "r:id");
        this.links.push({ url: id ? (this.rels.get(id) ?? null) : null, from: para?.parts.join("").length ?? 0 });
        return;
      }
      case "w:tbl":
        this.tables.push({ rows: [], row: null, cell: null });
        return;
      case "w:tr": {
        const table = this.tables[this.tables.length - 1];
        if (table) table.row = [];
        return;
      }
      case "w:tc": {
        const table = this.tables[this.tables.length - 1];
        if (table) table.cell = [];
        return;
      }
    }
  }

  private close(name: string): void {
    if (name === "mc:Fallback") {
      if (this.skip) this.skip--;
      return;
    }
    if (this.skip) return;

    switch (name) {
      case "w:p": {
        const para = this.paras.pop();
        if (para) this.finish(para);
        return;
      }
      case "w:pPr":
        this.inProps = false;
        return;
      case "w:r":
        if (this.runs) this.runs--;
        return;
      case "w:t":
        this.inText = false;
        return;
      case "w:hyperlink": {
        const link = this.links.pop();
        const para = this.para;
        if (!link?.url || !para) return;
        // Адреса — поруч із текстом посилання, якщо текст сам нею не є.
        const said = para.parts.join("").slice(link.from);
        if (said.trim() && !said.includes(link.url)) para.parts.push(` (${link.url})`);
        return;
      }
      case "w:tc": {
        const table = this.tables[this.tables.length - 1];
        if (table?.row && table.cell) table.row.push(table.cell.join(" ").replace(/\s+/g, " ").replace(/\|/g, "\\|").trim());
        if (table) table.cell = null;
        return;
      }
      case "w:tr": {
        const table = this.tables[this.tables.length - 1];
        if (table?.row && table.row.some(Boolean)) table.rows.push(table.row);
        if (table) table.row = null;
        return;
      }
      case "w:tbl": {
        const table = this.tables.pop();
        if (table?.rows.length) this.emit({ text: Body.table(table.rows), list: false, heading: 0 });
        return;
      }
    }
  }

  private finish(para: Para): void {
    const text = para.parts
      .join("")
      .replace(/[ \t]*\n[ \t]*/g, "\n")
      .trim();
    if (!text) return;

    const heading = (para.style ? (this.styles.get(para.style) ?? levelOfName(para.style)) : 0) || para.outline;
    const marker = !heading && para.list?.num && para.list.num !== "0" ? this.marker(para.list.num, para.list.level) : null;
    if (heading) return this.emit({ text: `${"#".repeat(heading)} ${text.replace(/\s+/g, " ")}`, list: false, heading });
    if (marker !== null) return this.emit({ text: `${"  ".repeat(para.list!.level)}${marker}${text}`, list: true, heading: 0 });
    this.emit({ text, list: false, heading: 0 });
  }

  /** Номер чи маркер пункту — з тим самим лічильником, що й у Word. */
  private marker(num: string, level: number): string {
    const format = this.lists.get(num)?.[level] ?? { format: "bullet", start: 1 };
    if (format.format === "none") return "";
    const counts = this.counters.get(num) ?? [];
    counts[level] = (counts[level] ?? format.start - 1) + 1;
    // Новий пункт верхнього рівня починає вкладені спочатку.
    counts.length = level + 1;
    this.counters.set(num, counts);
    return format.format === "bullet" ? "- " : `${counts[level]}. `;
  }

  /** Абзац у клітинці таблиці — частина клітинки, а не окремий абзац. */
  private emit(block: Block): void {
    const table = this.tables[this.tables.length - 1];
    if (table?.cell) {
      table.cell.push(block.text);
      return;
    }
    this.blocks.push(block);
  }

  private static table(rows: string[][]): string {
    const width = Math.max(...rows.map((r) => r.length));
    const line = (cells: string[]) => `| ${Array.from({ length: width }, (_, i) => cells[i] ?? "").join(" | ")} |`;
    const [head, ...rest] = rows;
    return [line(head!), line(Array.from({ length: width }, () => "---")), ...rest.map(line)].join("\n");
  }
}

function joined(blocks: Block[]): string {
  return blocks
    .map((b, i) => (i === 0 ? "" : b.list && blocks[i - 1]!.list ? "\n" : "\n\n") + b.text)
    .join("");
}

/** Виноски — наприкінці, з тим самим номером, що стоїть у тексті. */
function footnotes(zip: ZipEntries, styles: Map<string, number>, lists: Map<string, Level[]>): string {
  const xml = zip.get("word/footnotes.xml")?.().toString("utf8");
  if (!xml) return "";
  const rels = relations(zip.get("word/_rels/footnotes.xml.rels")?.().toString("utf8"));
  const notes: string[] = [];
  for (const m of xml.matchAll(/<w:footnote\b([^>]*)>([\s\S]*?)<\/w:footnote>/g)) {
    if (attr(m[1]!, "w:type")) continue;
    const text = joined(new Body(rels, styles, lists).feed(m[2]!).blocks).replace(/\s+/g, " ").trim();
    if (text) notes.push(`[${attr(m[1]!, "w:id") ?? "?"}] ${text}`);
  }
  return notes.length ? `\n\n---\n\nFootnotes:\n\n${notes.join("\n")}` : "";
}

function coreTitle(zip: ZipEntries): string | null {
  const xml = zip.get("docProps/core.xml")?.().toString("utf8") ?? "";
  const title = /<dc:title>([\s\S]*?)<\/dc:title>/.exec(xml);
  return title ? decode(title[1]!).replace(/\s+/g, " ").trim() || null : null;
}

export function docxText(bytes: Buffer): DocxText {
  const zip = readZip(bytes);
  const document = zip.get("word/document.xml");
  if (!document) throw new DocxError("у файлі немає тексту Word — це не .docx");

  const read = (name: string) => zip.get(name)?.().toString("utf8");
  const styles = headingStyles(read("word/styles.xml"));
  const lists = numbering(read("word/numbering.xml"));
  const body = new Body(relations(read("word/_rels/document.xml.rels")), styles, lists).feed(document().toString("utf8"));

  return {
    text: joined(body.blocks) + footnotes(zip, styles, lists),
    title: coreTitle(zip) ?? opening(body.blocks),
  };
}

/** Назва документа — його перший рядок, якщо це заголовок чи короткий рядок, а не абзац. */
function opening(blocks: Block[]): string | null {
  const first = blocks[0];
  if (!first || first.list) return null;
  const text = first.text.replace(/^#+\s*/, "").trim();
  return first.heading > 0 || (text.length <= TITLE_MAX && !text.includes("\n")) ? text : null;
}
