import { Injectable } from "@nestjs/common";
import { thumbRefsDir } from "../../../../platform/config";
import { ModelCallService, type CallContext } from "../../../assistant/public-api";
import type { ThumbRunCtx } from "../../../media/public-api";
import { ThumbConcepts, type ThumbComposition, type ThumbVerdict } from "../../domain/thumb/thumb-concepts";
import { ThumbPrompts, type JudgeBrief, type ThumbBrief } from "../prompts/thumb";

/** З теки аппи — щоб перед очима моделі була її конституція. */
export type ThumbCallCtx = CallContext & ThumbRunCtx & { app: { root: string } };

const TIMEOUT_MS = 600_000;

/**
 * Модель за автора промпта мініатюри й за приймальника кадрів — для режиму
 * `авто`, де дивитись на кадр нема кому. Рядки напису повертаються окремо:
 * саме за ними кадр звіряють по літерах.
 */
@Injectable()
export class ThumbCritic {
  constructor(private readonly calls: ModelCallService) {}

  /** З `brief.fixed` (промпт написала людина) — лише варіанти, і порожньо — не помилка. */
  async compose(ctx: ThumbCallCtx, brief: ThumbBrief): Promise<ThumbComposition[]> {
    ctx.log(
      brief.fixed
        ? "Клод складає варіанти мініатюри для A/B-тесту"
        : brief.concepts > 1
          ? `Клод складає ${brief.concepts} концепти мініатюри — головний і для A/B-тесту`
          : "Клод складає промпт мініатюри",
    );
    if (brief.refs.length) ctx.log(`еталони стилю: ${brief.refs.length}`, "debug");
    else ctx.log(`теку еталонів ${thumbRefsDir} не знайдено — стиль тільки словами`, "warn");

    const res = await this.calls.call(ctx, "thumb-compose", null, {
      prompt: ThumbPrompts.compose(brief, this.calls.dialectFor(ctx.jobId, "thumb")),
      profile: "thumb",
      needs: "vision",
      cwd: ctx.app.root,
      // Читання — щоб відкрити еталони; більше нічого.
      tools: "read-only",
      timeoutMs: TIMEOUT_MS,
    });

    const concepts = ThumbConcepts.parse(res.result);
    if (!concepts.length && !brief.fixed) throw new Error("Клод не віддав промпт мініатюри");
    return concepts.slice(0, brief.fixed ? Math.max(0, brief.concepts - 1) : brief.concepts);
  }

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
