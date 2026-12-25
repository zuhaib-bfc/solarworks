export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type Options = Omit<RequestInit, "body"> & { json?: unknown; /** Multipart upload; the browser sets the content type. */ form?: FormData };

/** Browser-side fetch for our own API: unwraps `{ data }` and throws `ApiError` with the server message. */
export async function api<T>(url: string, { json, form, headers, ...init }: Options = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...(form ? {} : { "Content-Type": "application/json" }), ...headers },
    body: form ?? (json === undefined ? undefined : JSON.stringify(json)),
  });
  const body = (await res.json().catch(() => null)) as { data?: T; error?: { message: string }; message?: string } | null;
  if (!res.ok) throw new ApiError(body?.error?.message ?? body?.message ?? "Request failed", res.status);
  return body?.data as T;
}
