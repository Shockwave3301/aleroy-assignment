import { useId, useState, type FormEvent } from "react";
import { ApiError } from "@/api/client";
import { updateKey } from "@/api/keys";
import type { ApiKey, UpdateKeyRequest } from "@/api/types";
import { brand } from "@/brands";
import { FormError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { errorMessage, fieldMessage } from "@/lib/error-messages";
import { formatNanoUsd, parseUsdToNano } from "@/lib/money";
import { keysCopy } from "./keys.copy";

const LIMIT_ERROR_CODES = new Set(["limit_below_spend", "forbidden"]);

interface FormErrors {
  name?: string;
  limit?: string;
  form?: string;
}

interface EditKeyDialogProps {
  apiKey: ApiKey;
  onClose: () => void;
  onSaved: (key: ApiKey) => void;
}

export function EditKeyDialog({ apiKey, onClose, onSaved }: EditKeyDialogProps) {
  const copy = keysCopy.editDialog;
  const nameId = useId();
  const nameErrorId = useId();
  const [name, setName] = useState(apiKey.name);
  const [limit, setLimit] = useState(formatLimitInput(apiKey.monthly_limit_nano));
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  async function submit(event: FormEvent) {
    event.preventDefault();
    const limitNano = parseLimitInput(limit);
    if (limitNano === undefined) {
      setErrors({ limit: fieldMessage("invalid_format") });
      return;
    }
    const changes = buildChanges(apiKey, name, limitNano);
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      onSaved(await updateKey(apiKey.id, changes));
      onClose();
    } catch (error) {
      setErrors(mapUpdateError(error, "monthly_limit_nano" in changes));
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={onClose} title={copy.title} busy={submitting}>
      <form noValidate onSubmit={(event) => void submit(event)} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={nameId}>{copy.nameLabel}</Label>
          <Input
            id={nameId}
            value={name}
            autoComplete="off"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? nameErrorId : undefined}
            onChange={(event) => setName(event.target.value)}
          />
          <FormError id={nameErrorId} message={errors.name} />
        </div>
        {brand.features.spendLimits ? (
          <SpendLimitField
            value={limit}
            error={errors.limit}
            spentNano={apiKey.spent_this_month_nano}
            onChange={setLimit}
          />
        ) : null}
        <FormError message={errors.form} />
        <DialogFooter>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            {copy.cancel}
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? copy.submitting : copy.submit}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

interface SpendLimitFieldProps {
  value: string;
  error?: string;
  spentNano: string;
  onChange: (value: string) => void;
}

function SpendLimitField({ value, error, spentNano, onChange }: SpendLimitFieldProps) {
  const copy = keysCopy.editDialog;
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  return (
    <div className="space-y-1.5">
      <Label htmlFor={inputId}>{copy.limitLabel}</Label>
      <Input
        id={inputId}
        value={value}
        inputMode="decimal"
        autoComplete="off"
        placeholder={copy.limitPlaceholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={hintId} className="text-sm text-muted-foreground">
        {copy.limitHint(formatNanoUsd(spentNano))}
      </p>
      <FormError id={errorId} message={error} />
    </div>
  );
}

/** The field's text for a limit: "$500.00", or empty for no limit. */
function formatLimitInput(nano: string | null): string {
  return nano ? formatNanoUsd(nano) : "";
}

/** Empty text removes the limit (`null`). `undefined` when the text is not an amount. */
function parseLimitInput(text: string): string | null | undefined {
  if (text.trim() === "") return null;
  return parseUsdToNano(text) ?? undefined;
}

// Only changed fields: the API checks limit rights whenever the limit is in the body, even unchanged.
function buildChanges(apiKey: ApiKey, name: string, limitNano: string | null): UpdateKeyRequest {
  const changes: UpdateKeyRequest = {};
  if (name !== apiKey.name) changes.name = name;
  if (limitNano !== apiKey.monthly_limit_nano) changes.monthly_limit_nano = limitNano;
  return changes;
}

function mapUpdateError(error: unknown, limitSent: boolean): FormErrors {
  if (!(error instanceof ApiError)) return { form: errorMessage(error) };
  const name = fieldMessage(error.fields.name);
  const limit = fieldMessage(error.fields.monthly_limit_nano);
  if (name || limit) return { name, limit };
  // With a limit in the body, `forbidden` can mean: may rename, may not change the limit (API: owners only).
  if (limitSent && LIMIT_ERROR_CODES.has(error.code)) return { limit: errorMessage(error) };
  return { form: errorMessage(error) };
}
