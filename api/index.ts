type Primitive = string | number | boolean;

export type CustomFetchOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | Record<string, unknown> | null;
  queryParams?: Record<string, Primitive | null | undefined>;
  timeoutMs?: number;
};

function withQueryParams(
  rawUrl: string,
  queryParams?: CustomFetchOptions["queryParams"],
): string {
  if (!queryParams || Object.keys(queryParams).length === 0) {
    return rawUrl;
  }

  const url = new URL(rawUrl, typeof window === "undefined" ? "http://localhost" : window.location.origin);

  for (const [key, value] of Object.entries(queryParams)) {
    if (value === null || value === undefined) {
      continue;
    }
    url.searchParams.set(key, String(value));
  }

  if (/^https?:\/\//i.test(rawUrl)) {
    return url.toString();
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

export async function customFetch(url: string, options: CustomFetchOptions = {}) {
  const {
    body,
    headers,
    queryParams,
    signal,
    timeoutMs = 15000,
    ...restOptions
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort("Request timeout"), timeoutMs);

  if (signal) {
    signal.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
  }

  const requestHeaders = new Headers(headers ?? {});
  let requestBody: BodyInit | undefined;

  if (body === null || body === undefined) {
    requestBody = undefined;
  } else if (
    typeof body === "string" ||
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body)
  ) {
    requestBody = body as BodyInit;
  } else {
    if (!requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }
    requestBody = JSON.stringify(body);
  }

  try {
    return await fetch(withQueryParams(url, queryParams), {
      ...restOptions,
      body: requestBody,
      headers: requestHeaders,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
