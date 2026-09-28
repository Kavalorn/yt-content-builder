import { describe, expect, it } from "vitest";
import { SpeechAudio } from "./speech-audio";
import { WavHeader } from "./wav-header";

describe("SpeechAudio", () => {
  it("MP3 лишається MP3, PCM стає WAV із частотою з заголовка", () => {
    expect(SpeechAudio.format("audio/mpeg")).toEqual({ ext: "mp3", pcm: null });
    expect(SpeechAudio.format("audio/pcm;rate=16000;channels=2")).toEqual({
      ext: "wav",
      pcm: { rate: 16000, channels: 2 },
    });
    // Без параметрів — як у Gemini та OpenAI.
    expect(SpeechAudio.format("audio/pcm")).toEqual({ ext: "wav", pcm: { rate: 24000, channels: 1 } });
    expect(SpeechAudio.format("application/json")).toBeNull();
    expect(SpeechAudio.format(null)).toBeNull();
  });

  it("без зрозумілого Content-Type впізнає файл за першими байтами", () => {
    const mp3 = Buffer.from("fff364c4001a292a", "hex");
    expect(SpeechAudio.format("application/octet-stream", mp3)).toEqual({ ext: "mp3", pcm: null });
    expect(SpeechAudio.format(null, Buffer.from("RIFF....WAVE"))).toEqual({ ext: "wav", pcm: null });
    expect(SpeechAudio.format(null, Buffer.from("hello"))).toBeNull();
  });

  it("заголовок WAV читається нашим же розбором: секунда моно 24 кГц", () => {
    const wav = SpeechAudio.wav(Buffer.alloc(48_000), 24_000, 1);
    const info = WavHeader.parse(new DataView(wav.buffer, wav.byteOffset, wav.byteLength), wav.length);
    expect(info).toEqual({ durationSec: 1, sampleRate: 24_000, channels: 1 });
  });
});
