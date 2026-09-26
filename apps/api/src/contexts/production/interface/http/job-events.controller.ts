import { All, Controller, Param, Req, Res } from "@nestjs/common";
import type { Request, Response } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { ModelCallHistory } from "../../../assistant/public-api";
import { JournalService } from "../../application/journal/journal.service";
import { JobEventRepository } from "../../infrastructure/persistence/job-event.repository";
import { JobRepository } from "../../infrastructure/persistence/job.repository";

const PING_MS = 25_000;

/** Журнал задачі наживо, виклик моделі, що триває, і книга викликів. */
@Controller("api/jobs/:id")
export class JobEventsController {
  constructor(
    private readonly jobs: JobRepository,
    private readonly events: JobEventRepository,
    private readonly journal: JournalService,
    private readonly modelCalls: ModelCallHistory,
  ) {}

  /** Вкладка може відкритись посеред годинного виклику, коли потоку ще нічого не було. */
  @All("live")
  live(@Param("id") id: string, @Res() res: Response) {
    this.known(id);
    // Через `@Res`: Nest на `null` відповів би порожнім тілом, а вкладка читає саме `null`.
    res.json(this.modelCalls.live(id));
  }

  @All("calls")
  calls(@Param("id") id: string) {
    this.known(id);
    return this.modelCalls.calls(id);
  }

  /**
   * Жива стрічка вручну, а не через `@Sse`: формат кадрів — договір із
   * вкладкою. Спершу історія ОДНИМ кадром (тисячі окремих — тисячі
   * перемальовувань), далі потік; номер кадру — номер останньої події.
   */
  @All("events")
  stream(@Param("id") jobId: string, @Req() req: Request, @Res() res: Response) {
    if (!this.jobs.get(jobId)) {
      res.status(404).json({ error: "немає такої задачі" });
      return;
    }
    // `Last-Event-ID` браузер шле сам після обриву — якщо ми нумерували події.
    const after = Number(req.headers["last-event-id"] ?? 0) || Number(qs(req).get("after") ?? 0);

    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive",
      // Проксі не має накопичувати стрічку в буфері.
      "x-accel-buffering": "no",
    });
    res.flushHeaders();

    let unsubscribe = () => {};
    const send = (event: unknown) => {
      const id = (event as { id?: number }).id;
      const line = id !== undefined && id > 0 ? `id: ${id}\n` : "";
      try {
        res.write(`${line}data: ${JSON.stringify(event)}\n\n`);
      } catch {
        unsubscribe();
      }
    };

    const backlog = this.events.list(jobId, after);
    const last = backlog[backlog.length - 1];
    if (last) send({ id: last.id, level: "backlog", message: JSON.stringify(backlog) });
    unsubscribe = this.journal.subscribe(jobId, send);

    const ping = setInterval(() => send({ level: "ping", id: -1 }), PING_MS);
    const close = () => {
      clearInterval(ping);
      unsubscribe();
      res.end();
    };
    req.on("close", close);
    req.on("aborted", close);
  }

  private known(id: string): void {
    if (!this.jobs.get(id)) throw bad("немає такої задачі", 404);
  }
}
