import { Injectable } from "@nestjs/common";
import type { QuotaOp } from "../../domain/quota";
import { ChannelAuth } from "../google-auth/channel-auth";
import { QuotaLedger } from "../persistence/quota-ledger.repository";
import { YouTubeError } from "./youtube.error";
import type { Spend } from "./youtube.types";

/**
 * Виклик до API каналу — одне місце, де рахується квота й розбираються
 * відмови: від того, чи це «квоти немає», залежить, чекати до півночі чи
 * показати людині проблему.
 */
@Injectable()
export class YouTubeApiClient {
  constructor(
    private readonly auth: ChannelAuth,
    private readonly ledger: QuotaLedger,
  ) {}

  async get<T>(url: string, op: QuotaOp, init?: RequestInit, spend: Spend = {}): Promise<T> {
    const auth = await this.auth.authFor(spend.channel);
    return this.withToken<T>(auth.token, url, op, init, { ...spend, project: auth.project });
  }

  /** Запит із уже відомим токеном — для миті, коли канал ще не записаний. */
  async withToken<T>(token: string, url: string, op: QuotaOp, init: RequestInit | undefined, spend: Spend): Promise<T> {
    const res = await fetch(url, { ...init, headers: { ...(init?.headers ?? {}), authorization: `Bearer ${token}` } });
    if (!res.ok) {
      const error = await YouTubeError.fromResponse(res, `YouTube відповів ${res.status}`);
      this.account(op, spend, error);
      throw error;
    }
    this.account(op, spend);
    return (await res.json()) as T;
  }

  /** Відмова через вичерпану квоту квоти не коштує, але означає, що наш підрахунок відстав. */
  account(op: QuotaOp, spend: Spend, error?: YouTubeError): void {
    if (error?.isQuotaExceeded) this.ledger.markExhausted(spend.note ?? op, spend.project ?? null);
    else this.ledger.charge(op, spend);
  }
}
