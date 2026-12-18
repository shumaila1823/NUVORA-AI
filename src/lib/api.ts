export interface ApiResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

/**
 * Safe JSON POST helper that never crashes on HTML error pages (413, 502, timeouts)
 * or empty response bodies.
 */
export async function postJson<T = Record<string, unknown>>(
  url: string,
  payload: unknown
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const rawText = await res.text();
    let parsed: (T & { error?: string }) | null = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as T & { error?: string };
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: parsed,
        error:
          parsed?.error ||
          (res.status === 413
            ? 'Image or request payload is too large. Please upload a smaller image.'
            : `Request failed (HTTP ${res.status}). Please try again.`),
      };
    }

    if (parsed === null) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: 'The server returned an unexpected empty response. Please try again.',
      };
    }

    return { ok: true, status: res.status, data: parsed, error: null };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: 'Unable to reach the server right now. Check your connection and try again.',
    };
  }
}
