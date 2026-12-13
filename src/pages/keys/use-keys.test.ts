import { describe, expect, it } from "vitest";
import type { ApiKey } from "@/api/types";
import { appendNewKeys } from "./use-keys";

function apiKey(id: string): ApiKey {
  return {
    id,
    name: id,
    prefix: "pk_live_3f9a",
    status: "active",
    created_at: "2026-12-01T09:30:00Z",
    last_used_at: null,
    created_by: { id: "u_olivia", name: "Olivia Hart" },
    monthly_limit_nano: null,
    spent_this_month_nano: "0",
  };
}

describe("appendNewKeys", () => {
  it("appends the page after the shown keys", () => {
    const ids = appendNewKeys([apiKey("a"), apiKey("b")], [apiKey("c")]).map((key) => key.id);
    expect(ids).toEqual(["a", "b", "c"]);
  });

  it("skips keys the list already shows", () => {
    const ids = appendNewKeys([apiKey("a"), apiKey("b")], [apiKey("b"), apiKey("c")]).map((key) => key.id);
    expect(ids).toEqual(["a", "b", "c"]);
  });
});
