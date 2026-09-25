import type { ProviderId } from "@ycb/contracts";

/**
 * Підписка вже оплачена, тариф Groq безкоштовний — дозволу питають лише там,
 * де вибір справді відкриває рахунок.
 */
export class PaidModelPolicy {
  static needsConfirmation(model: { provider: ProviderId; free: boolean }): boolean {
    return model.provider === "openrouter" && !model.free;
  }
}
