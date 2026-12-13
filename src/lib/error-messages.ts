import { ApiError } from "@/api/client";

// Text for every error code the console can show. Customers never see a raw
// code or the server's `message`.
const MESSAGES: Record<string, string> = {
  unauthenticated: "Your session has ended. Sign in again.",
  forbidden: "You don't have permission to do this.",
  validation_failed: "Check the highlighted fields.",
  key_not_found: "This key no longer exists. Reload the page.",
  key_name_taken: "An active key with this name already exists.",
  key_revoked: "This key is revoked and can't be changed.",
  feature_not_enabled: "Spend limits aren't available for your organization.",
  // Not in the contract; the API answers it when a limit is below this month's spend.
  limit_below_spend: "The limit can't be lower than what this key spent this month.",
  network: "Can't reach the server. Check your connection.",
};

const FALLBACK = "Something went wrong. Try again.";

const FIELD_MESSAGES: Record<string, string> = {
  required: "Enter a value.",
  too_long: "Use 40 characters or fewer.",
  invalid_format: "Enter an amount like 250 or 250.50.",
  too_small: "Enter at least $1.00.",
  too_large: "Enter at most $100,000.00.",
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? FALLBACK;
  return FALLBACK;
}

export function fieldMessage(reason: string | undefined): string | undefined {
  if (!reason) return undefined;
  return FIELD_MESSAGES[reason] ?? "This value is not valid.";
}
