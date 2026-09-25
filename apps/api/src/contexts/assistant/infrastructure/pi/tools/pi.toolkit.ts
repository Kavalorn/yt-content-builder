import { Injectable } from "@nestjs/common";
import { importEsm } from "../../../../../platform/esm";
import type { ToolKit } from "../../../domain/engine/model-engine";
import type { Pi } from "../pi.runtime";
import { WebFetchTool } from "./web-fetch.tool";

type CodingAgent = typeof import("@earendil-works/pi-coding-agent");

/**
 * Інструменти моделі під pi — перелічені явно, а не знайдені в `~/.pi`:
 * сервер працює ночами, і озброєння моделі не має залежати від чийогось профілю.
 */
@Injectable()
export class PiToolkit {
  async build(pi: Pi, kit: ToolKit, cwd: string, web: boolean): Promise<unknown[]> {
    if (kit === "none" && !web) return [];

    const agent = await importEsm<CodingAgent>("@earendil-works/pi-coding-agent");
    const tools: unknown[] = [];

    if (kit === "read-only") tools.push(...agent.createReadOnlyTools(cwd));
    if (kit === "coding") {
      // Пошук треба додати руками, інакше модель шукає файли оболонкою й витрачає ходи.
      tools.push(
        ...agent.createCodingTools(cwd),
        agent.createGrepTool(cwd),
        agent.createFindTool(cwd),
        agent.createLsTool(cwd),
      );
    }
    if (web) tools.push(WebFetchTool.create(pi));
    return tools;
  }
}
