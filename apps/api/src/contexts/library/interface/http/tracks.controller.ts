import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Put, Query } from "@nestjs/common";
import { bad } from "../../../../platform/http/errors";
import { MusicBenchService, type BenchStatus } from "../../application/music-bench.service";
import { MusicPoolService } from "../../application/music-pool.service";
import { TrackLibraryService } from "../../application/track-library.service";

type BenchRequest = {
  name?: string;
  prompt?: string;
  durationSec?: number;
  bpm?: number;
  vocal?: boolean;
  /** Довша версія названого треку: рецепт береться з нього. */
  longerThan?: string;
};

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

@Controller("api/tracks")
export class TracksController {
  constructor(
    private readonly library: TrackLibraryService,
    private readonly pool: MusicPoolService,
    private readonly bench: MusicBenchService,
  ) {}

  @Get()
  list(@Query("needed") needed?: string) {
    return this.library.list(Number(needed ?? 0));
  }

  @Patch()
  async rename(@Body() body: { path?: string; name?: string }) {
    if (!body.path || !body.name) throw bad("потрібні шлях і нове ім'я");
    try {
      return { ok: true, path: await this.library.rename(body.path, body.name) };
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete()
  async remove(@Query("path") target?: string) {
    if (!target) throw bad("потрібен шлях треку");
    try {
      return { ok: true, ...(await this.library.remove(target)) };
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Get("pool")
  getPool() {
    return this.pool.pool();
  }

  @Put("pool")
  setPool(@Body() body: { tracks?: unknown }) {
    return this.pool.replace(body?.tracks);
  }

  @Get("bench")
  benchStatus(): BenchStatus {
    return this.bench.status();
  }

  @Post("bench")
  @HttpCode(200)
  async startBench(@Body() body: BenchRequest): Promise<BenchStatus> {
    try {
      if (typeof body.longerThan === "string" && body.longerThan) {
        return await this.bench.longer({
          source: body.longerThan,
          durationSec: Number(body.durationSec),
          prompt: body.prompt,
        });
      }
      return await this.bench.generate({
        name: body.name,
        prompt: body.prompt,
        durationSec: Number(body.durationSec),
        bpm: body.bpm,
        vocal: body.vocal,
      });
    } catch (error) {
      throw bad(message(error));
    }
  }

  @Delete("bench")
  cancelBench(): BenchStatus {
    this.bench.cancel();
    return this.bench.status();
  }
}
