export type SpeechFormat = {
  ext: string;
  /** Сирі зразки без заголовка — їм потрібен WAV-заголовок, щоб браузер їх заграв. */
  pcm: { rate: number; channels: number } | null;
};

/** Gemini й OpenAI віддають PCM саме так; інше постачальник пише в `Content-Type`. */
const PCM_RATE = 24_000;
const PCM_CHANNELS = 1;
const PCM_BITS = 16;

const EXT: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "audio/opus": "opus",
  "audio/aac": "aac",
  "audio/flac": "flac",
};

/**
 * Звук, що повернула `/audio/speech`: тіло — байти без JSON, а що в них, каже
 * лише `Content-Type`. MP3 кладеться як є; PCM (`audio/pcm;rate=24000;channels=1`)
 * — це голі 16-бітні зразки, і без заголовка його не відкриє жоден програвач.
 */
export class SpeechAudio {
  /**
   * Формат за `Content-Type`, а коли він порожній чи дивний — за першими
   * байтами: за звук уже заплачено, і викидати його через заголовок шкода.
   */
  static format(contentType: string | null, head?: Buffer): SpeechFormat | null {
    return SpeechAudio.byType(contentType) ?? (head ? SpeechAudio.sniff(head) : null);
  }

  private static sniff(head: Buffer): SpeechFormat | null {
    const tag = head.subarray(0, 4).toString("latin1");
    if (tag === "RIFF") return { ext: "wav", pcm: null };
    if (tag === "OggS") return { ext: "ogg", pcm: null };
    if (tag === "fLaC") return { ext: "flac", pcm: null };
    // ID3 на початку або синхрослово кадру MPEG — одинадцять одиниць поспіль.
    if (tag.startsWith("ID3") || (head[0] === 0xff && ((head[1] ?? 0) & 0xe0) === 0xe0)) return { ext: "mp3", pcm: null };
    return null;
  }

  private static byType(contentType: string | null): SpeechFormat | null {
    const [type = "", ...rest] = (contentType ?? "").toLowerCase().split(";").map((s) => s.trim());
    if (type === "audio/pcm" || type === "audio/l16") {
      const params = new Map(rest.map((p) => p.split("=").map((s) => s.trim()) as [string, string]));
      const rate = Number(params.get("rate") ?? params.get("sample_rate"));
      const channels = Number(params.get("channels"));
      return {
        ext: "wav",
        pcm: {
          rate: Number.isInteger(rate) && rate > 0 ? rate : PCM_RATE,
          channels: Number.isInteger(channels) && channels > 0 ? channels : PCM_CHANNELS,
        },
      };
    }
    const ext = EXT[type];
    return ext ? { ext, pcm: null } : null;
  }

  /**
   * Відповідь `/audio/speech` → файл, який заграє програвач. PCM без заголовка
   * за байтами не впізнати — але якщо його й просили (`fellBack`), це він.
   */
  static playable(contentType: string | null, bytes: Buffer, fellBack: boolean): { ext: string; bytes: Buffer } {
    const format = SpeechAudio.format(contentType, bytes) ?? (fellBack ? SpeechAudio.format("audio/pcm") : null);
    if (!format) throw new Error(`незнайомий формат звуку: ${contentType ?? "без Content-Type"}`);
    return {
      ext: format.ext,
      bytes: format.pcm ? SpeechAudio.wav(bytes, format.pcm.rate, format.pcm.channels) : bytes,
    };
  }

  /** 16-бітний PCM → WAV: заголовок на 44 байти поперед тих самих зразків. */
  static wav(samples: Buffer, rate: number, channels: number): Buffer {
    return Buffer.concat([SpeechAudio.wavHeader(samples.length, rate, channels), samples]);
  }

  /** Сам заголовок — для файлу, що пишеться шматками й дізнається свій розмір наприкінці. */
  static wavHeader(dataBytes: number, rate: number, channels: number): Buffer {
    const blockAlign = channels * (PCM_BITS / 8);
    const head = Buffer.alloc(44);
    head.write("RIFF", 0, "ascii");
    head.writeUInt32LE(36 + dataBytes, 4);
    head.write("WAVE", 8, "ascii");
    head.write("fmt ", 12, "ascii");
    head.writeUInt32LE(16, 16);
    head.writeUInt16LE(1, 20);
    head.writeUInt16LE(channels, 22);
    head.writeUInt32LE(rate, 24);
    head.writeUInt32LE(rate * blockAlign, 28);
    head.writeUInt16LE(blockAlign, 32);
    head.writeUInt16LE(PCM_BITS, 34);
    head.write("data", 36, "ascii");
    head.writeUInt32LE(dataBytes, 40);
    return head;
  }

  /** `fish-audio/s2.1-pro` → `fish-audio__s2.1-pro`: тека на модель. */
  static folder(model: string): string {
    return model.replace(/[^a-z0-9._-]+/gi, "__");
  }
}
