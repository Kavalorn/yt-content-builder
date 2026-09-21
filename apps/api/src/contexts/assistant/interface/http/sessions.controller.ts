import { All, Controller, Req, Res } from "@nestjs/common";
import { createReadStream } from "node:fs";
import type { Request, Response } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { callLog, profiles } from "../../deps";
import { locateSession, readSession } from "../../infrastructure/transcripts/session-reader";

/**
 * Перегляд стрічки розмови з моделлю.
 *
 * Стрічки лежать у `~/.claude`, а не в керованих проєктах, тож перевірка
 * шляхів тут не годиться. Єдиний ключ — «цей ідентифікатор є в нашій базі»:
 * його або завела задача, або він лишився в книзі викликів. Без цієї перевірки
 * ендпоінт читав би будь-яку чужу розмову на машині.
 */
@Controller("api/sessions")
export class SessionsController {
  private ours(sid: string): boolean {
    return profiles.knowsSession(sid) || callLog.knowsSession(sid);
  }

  @All(":sid")
  async page(@Req() req: Request) {
    const sid = req.params.sid as string;
    if (!this.ours(sid)) throw bad("невідома сесія", 403);

    const params = qs(req);
    const before = params.get("before");
    const page = await readSession(sid, {
      before: before === null ? undefined : Number(before),
      limit: Number(params.get("limit") ?? 400),
    });

    if (!page) throw bad("стрічку не знайдено на диску", 404);
    return page;
  }

  @All(":sid/raw")
  async raw(@Req() req: Request, @Res() res: Response) {
    const sid = req.params.sid as string;
    if (!this.ours(sid)) throw bad("невідома сесія", 403);

    const file = await locateSession(sid);
    if (!file) throw bad("стрічку не знайдено на диску", 404);

    res.setHeader("content-type", "application/x-ndjson");
    createReadStream(file).pipe(res);
  }
}
