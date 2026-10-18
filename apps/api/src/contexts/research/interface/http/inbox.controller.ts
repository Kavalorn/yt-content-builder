import { Body, Controller, Get, HttpCode, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { bad } from "../../../../platform/http/errors";
import { qs } from "../../../../platform/http/request";
import { InboxService, type InboxRef } from "../../application/inbox/inbox.service";
import { ResearchOwner } from "./research-owner";

/** Найбільше позначок за раз: сторінка підписок — п'ятдесят. */
const MAX_ITEMS = 500;

const isRef = (raw: unknown): raw is InboxRef => {
  const item = raw as { kind?: unknown; id?: unknown } | null;
  return (
    typeof item === "object" &&
    item !== null &&
    (item.kind === "post" || item.kind === "story") &&
    typeof item.id === "string" &&
    item.id.length > 0
  );
};

/** Підписки: що принесли люди й джерела каналу — і що з того вже прочитане. */
@Controller("api/inbox")
export class InboxController {
  constructor(
    private readonly owners: ResearchOwner,
    private readonly inbox: InboxService,
  ) {}

  /** `limit=0` — лише лічильники: так питає смуга розділів. */
  @Get()
  board(@Req() req: Request) {
    const params = qs(req);
    const number = (name: string): number | undefined => {
      const raw = params.get(name);
      if (raw === null) return undefined;
      const value = Number(raw);
      return Number.isFinite(value) ? value : undefined;
    };
    return this.inbox.board(this.owners.of(params.get("owner")), {
      limit: number("limit"),
      offset: number("offset"),
    });
  }

  @Post("read")
  @HttpCode(200)
  read(@Body() body: { items?: unknown; owner?: unknown } | undefined) {
    const items = Array.isArray(body?.items) ? body.items : null;
    if (!items || items.length === 0 || items.length > MAX_ITEMS || !items.every(isRef)) {
      throw bad(`потрібен список items: [{ kind: "post" | "story", id }], до ${MAX_ITEMS}`);
    }
    this.inbox.read(this.owners.of(body?.owner), items);
    return { ok: true };
  }

  /** `upTo` — межа з відповіді підписок: принесене пізніше лишається непрочитаним. */
  @Post("read-all")
  @HttpCode(200)
  readAll(@Body() body: { upTo?: unknown; owner?: unknown } | undefined) {
    if (typeof body?.upTo !== "number" || !Number.isFinite(body.upTo)) throw bad("потрібне поле upTo");
    return { read: this.inbox.readAll(this.owners.of(body.owner), body.upTo) };
  }
}
