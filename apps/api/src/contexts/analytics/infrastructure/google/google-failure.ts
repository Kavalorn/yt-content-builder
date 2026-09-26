import { GoogleFailureKinds, type FailureKind } from "../../domain/failure";

type ErrorBody = {
  error?: {
    message?: string;
    status?: string;
    errors?: { reason?: string }[];
    details?: { reason?: string; metadata?: { activationUrl?: string } }[];
  };
};

const ENABLE_URL = /https:\/\/console\.(?:developers|cloud)\.google\.com\/apis\/[^\s"')]+/;

export class GoogleFailure extends Error {
  override name = "GoogleFailure";

  constructor(
    message: string,
    readonly status: number,
    readonly reason: string | null,
    readonly kind: FailureKind,
    /** Де ввімкнути API — Google дає посилання з номером саме того проєкту. */
    readonly enableUrl: string | null,
  ) {
    super(message);
  }

  static async from(res: Response): Promise<GoogleFailure> {
    const text = await res.text().catch(() => "");
    let message = `Google відповів ${res.status}`;
    let reason: string | null = null;
    let enableUrl: string | null = null;

    try {
      const error = (JSON.parse(text) as ErrorBody).error;
      if (error?.message) message = error.message;
      reason =
        error?.errors?.find((e) => e.reason)?.reason ??
        error?.details?.find((d) => d.reason)?.reason ??
        error?.status ??
        null;
      enableUrl = error?.details?.find((d) => d.metadata?.activationUrl)?.metadata?.activationUrl ?? null;
    } catch {
      if (text.trim()) message = text.trim().slice(0, 300);
    }
    enableUrl ??= ENABLE_URL.exec(message)?.[0] ?? null;

    return new GoogleFailure(message, res.status, reason, GoogleFailureKinds.classify(res.status, reason, message), enableUrl);
  }
}
