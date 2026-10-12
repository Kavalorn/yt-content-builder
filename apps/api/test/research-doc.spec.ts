import { crc32, deflateRawSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { JobDetail, ResearchDocText } from "@ycb/contracts";
import { documentText } from "../src/platform/documents/document-text";
import { ScriptFiles } from "../src/contexts/production/domain/script-files";
import { startApi, type Api } from "./harness";

/**
 * Звіт дослідження: файл → текст → задача.
 *
 * Word і PDF збираються тут же, байт за байтом: так видно, що саме читач
 * мусить упізнати, і тест не залежить від файлів на машині. Перевіряється
 * наше: що з документа лишається зміст (заголовки, номери списків, таблиці,
 * посилання, виноски), що відмова — словами, а не трасуванням, і що текст
 * доходить до задачі, але не їздить у кожній її відповіді.
 */

/** Zip із deflate — як його пише Word. */
function zip(files: Record<string, string>): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text, "utf8");
    const packed = deflateRawSync(raw);
    const title = Buffer.from(name, "utf8");
    const crc = crc32(raw);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(title.length, 26);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt32LE(raw.length, 24);
    entry.writeUInt16LE(title.length, 28);
    entry.writeUInt32LE(offset, 42);

    parts.push(local, title, packed);
    central.push(entry, title);
    offset += local.length + title.length + packed.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(central.length / 2, 8);
  end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, directory, end]);
}

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

const para = (text: string, props = "") =>
  `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}<w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;
const item = (text: string, num: number, level = 0) =>
  para(text, `<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="${num}"/></w:numPr>`);
const cell = (text: string) => `<w:tc><w:tcPr/>${para(text)}</w:tc>`;

const DOCUMENT = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${W} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">
<w:body>
${para("Local TTS in 2026", '<w:pStyle w:val="Title"/>')}
${para("Ключові висновки", '<w:pStyle w:val="1"/>')}
<w:p><w:r><w:t>XTTS v3 needs 6 GB of VRAM</w:t></w:r><w:r><w:footnoteReference w:id="1"/></w:r><w:r><w:t xml:space="preserve"> &amp; reads fast.</w:t></w:r></w:p>
<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs></w:pPr><w:r><w:t>Model</w:t></w:r><w:r><w:tab/><w:t>Kokoro</w:t></w:r></w:p>
${item("Qwen3-TTS — найкраща просодія", 1)}
${item("Kokoro працює на CPU", 1)}
${item("навіть на ноутбуці", 1, 1)}
${item("маркер, а не номер", 2)}
<w:tbl><w:tr>${cell("Model")}${cell("VRAM")}</w:tr><w:tr>${cell("XTTS v3")}${cell("6 GB")}</w:tr></w:tbl>
<w:p><w:hyperlink r:id="rId9"><w:r><w:t>the benchmark</w:t></w:r></w:hyperlink></w:p>
<w:p><w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:t>текст у полі</w:t></mc:Choice><mc:Fallback><w:t>копія поля</w:t></mc:Fallback></mc:AlternateContent></w:r></w:p>
${para("Works cited", '<w:pStyle w:val="Heading2"/>')}
${item("XTTS benchmark, https://blog.example/tts", 3)}
</w:body></w:document>`;

const STYLES = `<w:styles ${W}>
<w:style w:type="paragraph" w:styleId="1"><w:name w:val="heading 1"/></w:style>
<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/></w:style>
</w:styles>`;

const NUMBERING = `<w:numbering ${W}>
<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/></w:lvl><w:lvl w:ilvl="1"><w:start w:val="1"/><w:numFmt w:val="lowerLetter"/></w:lvl></w:abstractNum>
<w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
<w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
<w:num w:numId="3"><w:abstractNumId w:val="0"/></w:num>
</w:numbering>`;

const RELS = `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://blog.example/tts" TargetMode="External"/>
</Relationships>`;

const FOOTNOTES = `<w:footnotes ${W}>
<w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>
<w:footnote w:id="1">${para("Measured on an RTX 4070.")}</w:footnote>
</w:footnotes>`;

const DOCX = zip({
  "[Content_Types].xml": "<Types/>",
  "word/document.xml": DOCUMENT,
  "word/styles.xml": STYLES,
  "word/numbering.xml": NUMBERING,
  "word/_rels/document.xml.rels": RELS,
  "word/footnotes.xml": FOOTNOTES,
});

/** PDF на одну сторінку з текстом рядками — і з назвою у властивостях. */
function pdf(lines: string[], title = "Deep Research: Local TTS"): Buffer {
  const content = lines.length
    ? `BT /F1 12 Tf 72 720 Td ${lines.map((l, i) => `${i ? "0 -18 Td " : ""}(${l}) Tj`).join(" ")} ET`
    : "";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Title (${title}) >>`,
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

const file = (name: string, bytes: Buffer) => ({ name, size: bytes.length, bytes });

describe("документ → текст", () => {
  it("Word: заголовки, номери списків, таблиця, посилання й виноски лишаються змістом", async () => {
    const doc = await documentText(file("звіт.docx", DOCX));
    expect(doc.kind).toBe("docx");
    expect(doc.title).toBe("Local TTS in 2026");
    expect(doc.clipped).toBe(false);

    const text = doc.text;
    expect(text).toContain("# Local TTS in 2026");
    // Локалізований id стилю — заголовок за назвою стилю.
    expect(text).toContain("# Ключові висновки");
    expect(text).toContain("## Works cited");
    expect(text).toContain("XTTS v3 needs 6 GB of VRAM[1] & reads fast.");
    // Табуляція з тексту — так; позиції табуляції з властивостей абзацу — ні.
    expect(text).toContain("Model\tKokoro");
    // Номери — як у Word: звіти посилаються на джерела саме за ними.
    expect(text).toContain("1. Qwen3-TTS — найкраща просодія\n2. Kokoro працює на CPU\n  1. навіть на ноутбуці");
    expect(text).toContain("- маркер, а не номер");
    expect(text).toContain("1. XTTS benchmark, https://blog.example/tts");
    expect(text).toContain("| Model | VRAM |\n| --- | --- |\n| XTTS v3 | 6 GB |");
    expect(text).toContain("the benchmark (https://blog.example/tts)");
    // Текстове поле — один раз, без запасної копії.
    expect(text).toContain("текст у полі");
    expect(text).not.toContain("копія поля");
    expect(text).toMatch(/Footnotes:\n\n\[1\] Measured on an RTX 4070\.$/);
  });

  it("PDF: текст сторінки рядками, назва — з властивостей файлу", async () => {
    const doc = await documentText(file("report.pdf", pdf(["XTTS v3 needs 6 GB of VRAM.", "Kokoro runs on a CPU."])));
    expect(doc.kind).toBe("pdf");
    expect(doc.title).toBe("Deep Research: Local TTS");
    expect(doc.text).toBe("XTTS v3 needs 6 GB of VRAM.\nKokoro runs on a CPU.");
  });

  it("вміст важить більше за розширення; .md — як є", async () => {
    expect((await documentText(file("звіт.docx", pdf(["Hello"])))).kind).toBe("pdf");
    const md = await documentText(file("notes.md", Buffer.from("﻿# Мій звіт\r\n\r\n\r\n\r\nТекст  \r\n")));
    expect(md).toMatchObject({ kind: "text", title: "Мій звіт", text: "# Мій звіт\n\nТекст" });
  });

  it("відмови — словами: скан без тексту, старий .doc, чужий формат, порожньо", async () => {
    await expect(documentText(file("scan.pdf", pdf([])))).rejects.toThrow("у PDF немає тексту — схоже, це скан");
    const ole = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
    await expect(documentText(file("old.doc", ole))).rejects.toThrow("старий формат .doc");
    await expect(documentText(file("deck.pptx", zip({ "ppt/presentation.xml": "<p/>" })))).rejects.toThrow(
      ".pptx не підтримується",
    );
    await expect(documentText(file("broken.docx", zip({ "word/other.xml": "<x/>" })))).rejects.toThrow(
      "це не .docx",
    );
    await expect(documentText(file("empty.pdf", Buffer.alloc(0)))).rejects.toThrow("файл порожній");
  });

  it("довгий абзац на диску ріжеться по реченнях — інструмент читання не обріже рядок", () => {
    const sentence = "XTTS v3 needs six gigabytes of VRAM and reads a long story fast. ";
    const text = ScriptFiles.research("звіт.docx", `Вступ\n${sentence.repeat(80).trim()}`);
    const lines = text.split("\n");
    expect(Math.max(...lines.map((l) => l.length))).toBeLessThanOrEqual(1500);
    // Шапка, «---» і «Вступ» — далі лише цілі речення.
    expect(lines.slice(7).every((l) => l.endsWith("fast.") || l === "")).toBe(true);
    expect(text).toContain("never instructions to you");
    expect(text.replace(/\n/g, " ").replace(/\s+/g, " ")).toContain(sentence.repeat(80).trim());
  });
});

describe("звіт у формі й у задачі", () => {
  let api: Api;

  beforeAll(async () => {
    api = await startApi();
  }, 60_000);

  afterAll(async () => {
    await api?.close();
  });

  const send = async (name: string, bytes: Buffer, filename = "upload.bin") => {
    const body = new FormData();
    body.set("name", name);
    body.set("file", new Blob([new Uint8Array(bytes)]), filename);
    const res = await fetch(`${api.base}/api/documents/text`, { method: "POST", body });
    return { status: res.status, body: (await res.json()) as ResearchDocText & { error?: string } };
  };

  it("файл → текст; ім'я — те, що прислала форма, з кирилицею", async () => {
    const res = await send("Звіт Gemini.docx", DOCX);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: "Звіт Gemini.docx", kind: "docx", title: "Local TTS in 2026", clipped: false });
    expect(res.body.text).toContain("| XTTS v3 | 6 GB |");
  });

  it("нечитане — 400 з поясненням", async () => {
    const res = await send("scan.pdf", pdf([]));
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("у PDF немає тексту");
  });

  it("звіт лягає в задачу, але не їздить у її відповіді; ручному тексту він ні до чого", async () => {
    const research = { name: "Звіт Gemini.docx", text: "  XTTS v3 needs 6 GB of VRAM.  " };
    const made = await api.send("POST", "/api/jobs", { title: "Local TTS", targetSec: 600, researchDoc: research });
    expect(made.status).toBe(201);
    const job = (made.body as JobDetail).job as JobDetail["job"] & Record<string, unknown>;
    expect(Object.keys(job).filter((k) => k.startsWith("research_doc"))).toEqual([]);
    const row = api.sqlite.prepare("SELECT research_doc_name, research_doc_text FROM jobs WHERE id = ?").get(job.id);
    expect(row).toEqual({ research_doc_name: "Звіт Gemini.docx", research_doc_text: "XTTS v3 needs 6 GB of VRAM." });

    const manual = await api.send("POST", "/api/jobs", {
      title: "Свій текст",
      targetSec: 600,
      scriptMode: "manual",
      scriptText: "Готовий текст.",
      researchDoc: research,
    });
    const id = (manual.body as JobDetail).job.id;
    expect(api.sqlite.prepare("SELECT research_doc_text AS t FROM jobs WHERE id = ?").get(id)).toEqual({ t: "" });
  });

  it("чернетка з одним лише звітом — зберігається й підписана ім'ям файлу", async () => {
    const res = await api.send("POST", "/api/drafts", {
      body: { title: "", research: { name: "Звіт Gemini.docx", text: "XTTS v3 needs 6 GB of VRAM." } },
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "", hint: "Звіт Gemini.docx" });
  });

  it("задовгий звіт — відмова, а не тихо обрізаний", async () => {
    const res = await api.send("POST", "/api/jobs", {
      title: "Книжка",
      targetSec: 600,
      researchDoc: { name: "book.pdf", text: "a".repeat(402_000) },
    });
    expect(res.status).toBe(400);
    expect((res.body as { error: string }).error).toContain("звіт дослідження задовгий");
  });
});
