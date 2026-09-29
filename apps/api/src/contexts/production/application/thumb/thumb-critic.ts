import { Injectable } from "@nestjs/common";
import { ModelCallService, type CallContext } from "../../../assistant/public-api";
import { ThumbConcepts, type ThumbVerdict } from "../../domain/thumb/thumb-concepts";
import { ThumbPrompts, type JudgeBrief } from "../prompts/thumb";

/** З теки каналу — щоб перед очима моделі була його конституція. */
export type ThumbCallCtx = CallContext & { app: { root: string }; log: (message: string) => void };

const TIMEOUT_MS = 600_000;

/**
 * Модель за приймальника кадрів — для режиму `авто` з перевіркою напису, де
 * дивитись на кадр нема кому. Промпт шаблону вона не пише й не править.
 */
@Injectable()
export class ThumbCritic {
  constructor(private readonly calls: ModelCallService) {}

  /** Порожній `pick` означає рівно одне — цю пачку викидаємо. */
  async judge(ctx: ThumbCallCtx, brief: JudgeBrief): Promise<ThumbVerdict> {
    ctx.log(`Клод дивиться ${brief.files.length} кадрів пачки ${brief.round}/${brief.rounds}`);
    const res = await this.calls.call(ctx, "thumb-judge", null, {
      prompt: ThumbPrompts.judge(brief, this.calls.dialectFor(ctx.jobId, "thumb")),
      profile: "thumb",
      needs: "vision",
      cwd: ctx.app.root,
      tools: "read-only",
      timeoutMs: TIMEOUT_MS,
    });
    return ThumbConcepts.verdict(res.result, brief.files.length);
  }
}
