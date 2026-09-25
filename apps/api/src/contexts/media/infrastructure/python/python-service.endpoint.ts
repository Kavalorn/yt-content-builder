import path from "node:path";
import { config, REPO_ROOT } from "../../../../platform/config";
import type { ServiceHealth, ServiceName } from "./python-service.types";

/** Адреса, тека й HTTP-ручки одного Python-сервісу. */
export class PythonServiceEndpoint {
  static url(name: ServiceName): string {
    return `http://127.0.0.1:${config.services[name].port}`;
  }

  static app(name: ServiceName): string {
    return path.join(REPO_ROOT, "apps", name);
  }

  static async health(name: ServiceName, timeoutMs = 1500): Promise<ServiceHealth | null> {
    try {
      const res = await fetch(`${PythonServiceEndpoint.url(name)}/health`, { signal: AbortSignal.timeout(timeoutMs) });
      return res.ok ? ((await res.json()) as ServiceHealth) : null;
    } catch {
      return null;
    }
  }

  static async cancel(name: ServiceName): Promise<void> {
    await fetch(`${PythonServiceEndpoint.url(name)}/cancel`, {
      method: "POST",
      signal: AbortSignal.timeout(2000),
    }).catch(() => {});
  }

  static async unload(name: ServiceName): Promise<void> {
    await fetch(`${PythonServiceEndpoint.url(name)}/unload`, {
      method: "POST",
      signal: AbortSignal.timeout(60_000),
    });
  }
}
