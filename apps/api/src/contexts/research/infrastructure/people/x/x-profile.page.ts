import { Injectable } from "@nestjs/common";
import { PeopleReadError } from "../people-read.error";
import { XProfileParser, type XPost, type XProfile } from "./x-profile.parser";

/**
 * Профіль на X — звичайним GET, без входу й без браузера.
 *
 * Пробний запуск 2026-10-18: сторінка `x.com/<handle>` приходить за пів
 * секунди з п'ятьма останніми власними постами всередині (див. парсер), і
 * дев'ять запитів поспіль минули без відмов. Вхід дав би двадцять постів і
 * гортання, але й ризик бану акаунта — поки п'яти досить.
 *
 * Агент — звичайний Chrome: на незнайомий X віддає іншу сторінку.
 */

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const TIMEOUT_MS = 20_000;

export type XRead = { profile: XProfile; posts: XPost[] };

@Injectable()
export class XProfilePage {
  async read(handle: string, signal?: AbortSignal): Promise<XRead> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(`https://x.com/${encodeURIComponent(handle)}`, {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        headers: { "user-agent": USER_AGENT, "accept-language": "en-US,en;q=0.9", accept: "text/html" },
        redirect: "follow",
      });
    } catch (error) {
      const why = timeout.aborted ? `не відповів за ${TIMEOUT_MS / 1000} с` : error instanceof Error ? error.message : String(error);
      throw new PeopleReadError(`x.com: ${why}`, "broken");
    }

    if (res.status === 404) throw new PeopleReadError(`на X немає @${handle}`, "missing");
    if (res.status === 429) throw new PeopleReadError("X обмежив запити — наступний обхід спробує знову", "limited");
    if (!res.ok) throw new PeopleReadError(`x.com відповів ${res.status}`, "broken");

    const page = XProfileParser.parse(await res.text());
    if (!page.profile) throw new PeopleReadError("X віддав сторінку без профілю — схоже, змінилась її будова", "broken");
    if (page.profile.protected) throw new PeopleReadError("акаунт закритий — пости бачать лише підписники", "closed");
    if (!page.timeline) throw new PeopleReadError("X віддав профіль без постів — схоже, змінилась будова сторінки", "broken");
    return { profile: page.profile, posts: page.posts };
  }
}
