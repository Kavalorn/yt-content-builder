import { Injectable } from "@nestjs/common";
import type { LiveCall } from "@ycb/contracts";

/** Знімок виклику, що триває, — по одному на задачу, лише в пам'яті. */
@Injectable()
export class LiveCallRegistry {
  private readonly calls = new Map<string, LiveCall>();

  get(jobId: string): LiveCall | null {
    return this.calls.get(jobId) ?? null;
  }

  set(call: LiveCall): void {
    this.calls.set(call.jobId, call);
  }

  clear(jobId: string): void {
    this.calls.delete(jobId);
  }
}
