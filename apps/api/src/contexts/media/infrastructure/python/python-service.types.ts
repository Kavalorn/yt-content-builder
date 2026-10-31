import type { ServiceName } from "../../../../platform/config";

export type { ServiceName };

/** Протокол подій сервісу — той самий, що був у stdout-скриптів. */
export type PyEvent =
  | { event: "log"; message: string; level?: "info" | "warn" | "error" }
  | {
      event: "progress";
      stage: string;
      done: number;
      total: number;
      eta_sec?: number;
      message?: string;
      [k: string]: unknown;
    }
  | { event: "artifact"; key: string; path: string }
  | { event: "result"; [k: string]: unknown }
  | { event: "error"; message: string }
  | { event: string; [k: string]: unknown };

export type ServiceCallOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Типово так: тоді сусідні сервіси вивантажують моделі, а паралельна задача чекає черги. */
  gpu?: boolean;
  onEvent?: (e: PyEvent) => void;
  onLine?: (line: string, stream: "stdout" | "stderr") => void;
};

export type ServiceHealth = { ok: boolean; loaded: boolean; busy: boolean; op: string | null; pid: number };

export type ServiceStatus = (ServiceHealth & { url: string }) | { ok: false; url: string };

export const SERVICES: ServiceName[] = ["tts", "music", "enhance"];
