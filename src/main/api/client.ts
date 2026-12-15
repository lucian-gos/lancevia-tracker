import { REQUEST_TIMEOUT_MS } from "../../shared/limits";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null
  ) {
    super(`Request failed with status ${status}`);
  }
}

export type ApiClient = {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
};

type AccessToken = (options?: { renewed: boolean }) => Promise<string>;

export function createApiClient(
  baseUrl: URL,
  accessToken: AccessToken,
  observeDate: (dateHeader: string | null) => void,
  timeoutMs = REQUEST_TIMEOUT_MS
): ApiClient {
  async function send(path: string, token: string, init: RequestInit) {
    const response = await fetch(new URL(path, baseUrl), {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
      headers: { ...init.headers, Authorization: `Bearer ${token}` },
    });
    observeDate(response.headers.get("date"));
    return response;
  }

  async function request<T>(path: string, init: RequestInit) {
    let response = await send(path, await accessToken(), init);
    if (response.status === 401) {
      response = await send(path, await accessToken({ renewed: true }), init);
    }
    const body = (await response.json().catch(() => null)) as { data?: T; code?: string } | null;
    if (!response.ok) throw new ApiError(response.status, body?.code ?? null);
    return body?.data as T;
  }

  return {
    get: <T>(path: string) => request<T>(path, {}),
    post: <T>(path: string, body?: unknown) =>
      request<T>(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
  };
}
