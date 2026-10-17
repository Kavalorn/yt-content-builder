import { describe, expect, it } from "vitest";
import { ProviderFault } from "./provider-fault";

/** Відмова Groq на ліміті токенів за хвилину — дослівно, з посиланням на billing у кінці. */
const GROQ_TPM =
  '429: {"message":"Rate limit reached for model `openai/gpt-oss-120b` in organization `org_x` service tier `on_demand` on tokens per minute (TPM): Limit 8000, Used 5292, Requested 4555. Please try again in 13.8525s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing","type":"tokens","code":"rate_limit_exceeded"}';

describe("пауза, яку назвав провайдер", () => {
  it("Groq: секунди з дробом", () => {
    expect(ProviderFault.waitHint(GROQ_TPM)).toBe(13_853);
  });

  it("складена тривалість і мілісекунди", () => {
    expect(ProviderFault.waitHint("Please try again in 1m26.4s.")).toBe(86_400);
    expect(ProviderFault.waitHint("Please try again in 450ms")).toBe(450);
    expect(ProviderFault.waitHint("try again in 2h3m")).toBe(7_380_000);
  });

  it("словами", () => {
    expect(ProviderFault.waitHint("Please retry in 30 seconds")).toBe(30_000);
    expect(ProviderFault.waitHint("retry after 2 minutes")).toBe(120_000);
  });

  it("не сказав — не вигадуємо", () => {
    expect(ProviderFault.waitHint("429 rate limit exceeded for free models")).toBeNull();
    expect(ProviderFault.waitHint("quota exceeded, resets at 3pm")).toBeNull();
  });
});
