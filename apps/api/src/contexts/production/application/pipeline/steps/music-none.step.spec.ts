import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { Job, JobState } from "../../../domain/job";
import type { StepContext } from "../pipeline-step";
import { AssetsStep } from "./assets.step";
import { MusicStep } from "./music.step";

/**
 * Відео без музики: крок «Музика» проходить, не чіпаючи ні каталогу, ні
 * генератора, а крок ассетів кладе голос і не вимагає підкладки.
 */

function setup(state: JobState) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ycb-music-none-"));
  const publicAudio = path.join(dir, "public", "audio");
  const voiceWav = path.join(dir, "voice.wav");
  writeFileSync(voiceWav, "RIFF");
  mkdirSync(path.join(dir, "base_assets"), { recursive: true });

  const logs: string[] = [];
  let artifacts: Record<string, unknown> = {};
  const live: Record<string, unknown> = { videoNo: 7, voiceSec: 95, voiceWav, ...state };
  const ctx = {
    job: { title: "Тиша", description: "", slug: "tysha", music_mode: "none", music_pool_json: "[]" } as Job,
    jobId: "j",
    app: { root: dir, baseAssets: path.join(dir, "base_assets"), publicAudio },
    key: "music",
    signal: new AbortController().signal,
    mode: "auto",
    state: live,
    patch(patch: JobState) {
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined) delete live[key];
        else live[key] = value;
      }
    },
    log: (message: string) => logs.push(message),
    progress: () => {},
    cost: () => {},
    setArtifacts: (a: unknown) => {
      artifacts = a as Record<string, unknown>;
    },
  } as unknown as StepContext;

  // Каталог, сервіси й канали без музики не потрібні: виклик будь-якого з них — помилка тесту.
  const untouchable = new Proxy(
    {},
    {
      get: () => () => {
        throw new Error("музика без музики не має нічого кликати");
      },
    },
  );
  const music = new MusicStep(untouchable as never, untouchable as never, untouchable as never, untouchable as never);
  const assets = new AssetsStep({ forVideo: async () => [] } as never);
  return { ctx, live, publicAudio, logs, music, assets, artifacts: () => artifacts };
}

describe("задача без музики", () => {
  it("крок «Музика» проходить і знімає трек, обраний раніше", async () => {
    const t = setup({ musicWav: "/old/track.wav", musicMp3: "/old/bed.mp3" });
    await t.music.run(t.ctx);
    expect(t.live.musicWav).toBeUndefined();
    expect(t.live.musicMp3).toBeUndefined();
    expect(t.artifacts()).toMatchObject({ mode: "none", neededSec: 95 });
  });

  it("ассети: голос у public/, підкладки немає — і крок вважається зробленим", async () => {
    const t = setup({});
    expect(await t.assets.isDone(t.ctx)).toBe(false);

    await t.assets.run(t.ctx);

    expect(readdirSync(t.publicAudio)).toEqual(["tysha-voice.wav"]);
    expect(t.live.musicMp3).toBeUndefined();
    expect(t.artifacts()).toMatchObject({ voiceStatic: "audio/tysha-voice.wav" });
    expect(t.artifacts()).not.toHaveProperty("bedStatic");
    expect(await t.assets.isDone(t.ctx)).toBe(true);
    expect(existsSync(path.join(t.publicAudio, "tysha-bed.mp3"))).toBe(false);
  });
});
