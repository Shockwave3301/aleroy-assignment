import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/client";
import { errorMessage, fieldMessage } from "./error-messages";

describe("errorMessage", () => {
  it("maps a known code to text", () => {
    expect(errorMessage(new ApiError(409, "key_name_taken"))).toBe("An active key with this name already exists.");
  });

  it("maps the spend limit codes", () => {
    expect(errorMessage(new ApiError(422, "limit_below_spend"))).toBe(
      "The limit can't be lower than what this key spent this month.",
    );
    expect(errorMessage(new ApiError(403, "feature_not_enabled"))).toBe(
      "Spend limits aren't available for your organization.",
    );
  });

  it("never shows an unknown code", () => {
    expect(errorMessage(new ApiError(500, "internal"))).toBe("Something went wrong. Try again.");
    expect(errorMessage(new Error("boom"))).toBe("Something went wrong. Try again.");
  });
});

describe("fieldMessage", () => {
  it("maps field reasons", () => {
    expect(fieldMessage("too_long")).toBe("Use 40 characters or fewer.");
    expect(fieldMessage(undefined)).toBeUndefined();
  });

  it("maps the spend limit reasons", () => {
    expect(fieldMessage("invalid_format")).toBe("Enter an amount like 250 or 250.50.");
    expect(fieldMessage("too_small")).toBe("Enter at least $1.00.");
    expect(fieldMessage("too_large")).toBe("Enter at most $100,000.00.");
  });
});
