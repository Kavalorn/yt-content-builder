export type WavInfo = { durationSec: number; sampleRate: number; channels: number };

const MIN_HEADER_BYTES = 44;

/**
 * Заголовок RIFF: `fmt ` дає частоту й канали, `data` — розмір. Порядок чанків
 * не гарантований, тож ідемо списком, а не фіксованими зсувами.
 */
export class WavHeader {
  static parse(head: DataView, fileBytes: number): WavInfo | null {
    if (head.byteLength < MIN_HEADER_BYTES) return null;
    const tag = (offset: number) =>
      String.fromCharCode(
        head.getUint8(offset),
        head.getUint8(offset + 1),
        head.getUint8(offset + 2),
        head.getUint8(offset + 3),
      );
    if (tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;

    let sampleRate = 0;
    let channels = 0;
    let byteRate = 0;
    for (let cursor = 12; cursor + 8 <= head.byteLength; ) {
      const id = tag(cursor);
      const size = head.getUint32(cursor + 4, true);

      if (id === "fmt " && cursor + 24 <= head.byteLength) {
        channels = head.getUint16(cursor + 10, true);
        sampleRate = head.getUint32(cursor + 12, true);
        byteRate = head.getUint32(cursor + 16, true);
      }
      if (id === "data") {
        if (!byteRate) return null;
        // У треках, обірваних на записі, розмір `data` лишається нульовим — беремо з файлу.
        const actual = fileBytes - (cursor + 8);
        const bytes = size > 0 && size <= actual ? size : actual;
        return { durationSec: bytes / byteRate, sampleRate, channels };
      }
      cursor += 8 + size + (size % 2);
    }
    return null;
  }
}
