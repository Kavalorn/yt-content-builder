export class YouTubeError extends Error {
  override name = "YouTubeError";

  constructor(
    message: string,
    readonly status = 0,
    readonly reason: string | null = null,
  ) {
    super(message);
  }

  /** «На сьогодні все», а не `rateLimitExceeded`, що минає за секунди. */
  get isQuotaExceeded(): boolean {
    return this.reason === "quotaExceeded" || this.reason === "dailyLimitExceeded";
  }

  static async fromResponse(res: Response, fallback: string): Promise<YouTubeError> {
    const text = await res.text().catch(() => "");
    let message = fallback;
    let reason: string | null = null;
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string; errors?: { reason?: string }[] } };
      if (parsed.error?.message) message = parsed.error.message;
      reason = parsed.error?.errors?.[0]?.reason ?? null;
    } catch {
      if (text.trim()) message = text.slice(0, 400);
    }
    return new YouTubeError(message, res.status, reason);
  }
}
