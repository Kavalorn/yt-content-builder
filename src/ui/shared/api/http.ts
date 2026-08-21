/**
 * Один вхід до сервера.
 *
 * Помилка приходить полем `error` у тілі відповіді, і саме її має бачити
 * людина, а не «500 Internal Server Error»: за нею стоїть текст на кшталт
 * «крок у стані waiting, підтверджувати нічого».
 */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "content-type": "application/json" } : undefined,
  });

  const payload: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      (payload as { error?: string } | null)?.error ?? res.statusText ?? "запит не вдався";
    throw new ApiError(message, res.status);
  }

  return payload as T;
}

export const http = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body?: unknown) =>
    request<T>(url, { method: "POST", body: JSON.stringify(body ?? {}) }),
  put: <T>(url: string, body: unknown) =>
    request<T>(url, { method: "PUT", body: JSON.stringify(body) }),
  patch: <T>(url: string, body: unknown) =>
    request<T>(url, { method: "PATCH", body: JSON.stringify(body) }),
  del: <T>(url: string) => request<T>(url, { method: "DELETE" }),
};

/** Файли з керованих проєктів ходять окремим ендпоінтом — він єдиний знає корені. */
export const fileUrl = (path: string) => `/api/file?path=${encodeURIComponent(path)}`;

export async function fetchText(path: string): Promise<string> {
  const res = await fetch(fileUrl(path));
  if (!res.ok) throw new ApiError("файл не читається", res.status);
  return res.text();
}
