import { request } from "@/api/client";
import type { ApiKey, ApiKeyList, ApiKeyWithSecret, UpdateKeyRequest } from "@/api/types";

export function listKeys(
  params: { search?: string; cursor?: string | null },
  signal?: AbortSignal,
): Promise<ApiKeyList> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.cursor) query.set("cursor", params.cursor);
  const suffix = query.size > 0 ? `?${query}` : "";
  return request<ApiKeyList>(`/v1/keys${suffix}`, { signal });
}

/**
 * `idempotencyKey` identifies one attempt to create a key. Send the same value
 * when the user retries after a failed or lost request.
 */
export function createKey(name: string, idempotencyKey: string): Promise<ApiKeyWithSecret> {
  return request<ApiKeyWithSecret>("/v1/keys", {
    method: "POST",
    body: { name },
    headers: { "idempotency-key": idempotencyKey },
  });
}

/** Send only the fields that changed: the contract rejects an empty body. */
export function updateKey(id: string, changes: UpdateKeyRequest): Promise<ApiKey> {
  return request<ApiKey>(`/v1/keys/${encodeURIComponent(id)}`, { method: "PATCH", body: changes });
}

export function revokeKey(id: string): Promise<ApiKey> {
  return request<ApiKey>(`/v1/keys/${encodeURIComponent(id)}/revoke`, { method: "POST" });
}
