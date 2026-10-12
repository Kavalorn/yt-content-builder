/**
 * Текст PDF — через pdf.js (`unpdf` несе його збірку для сервера, без полотна
 * й залежностей). Сторінки йдуть підряд, розділені порожнім рядком; рядки
 * лишаються такими, як їх зверстано: модель їх і так зшиває.
 *
 * Пакет вантажиться лише тут, при першому PDF: pdf.js важить мегабайти, а
 * сервер стартує й без нього.
 */

export type PdfText = { text: string; title: string | null; pages: number };

export async function pdfText(bytes: Buffer): Promise<PdfText> {
  const { extractText, getDocumentProxy, getMeta } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  try {
    const { totalPages, text } = await extractText(pdf, { mergePages: false });
    const meta = await getMeta(pdf).catch(() => null);
    const info = (meta?.info ?? {}) as { Title?: unknown };
    const title = typeof info.Title === "string" ? info.Title.replace(/\s+/g, " ").trim() : "";
    return {
      text: text
        .map((page) => page.replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").trim())
        .filter(Boolean)
        .join("\n\n"),
      title: title || null,
      pages: totalPages,
    };
  } finally {
    await pdf.loadingTask.destroy();
  }
}
