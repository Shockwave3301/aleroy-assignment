import { useId, useRef, useState, type FormEvent } from "react";
import { ApiError } from "@/api/client";
import { createKey } from "@/api/keys";
import type { ApiKeyWithSecret } from "@/api/types";
import { CopyButton } from "@/components/copy-button";
import { FormError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { errorMessage, fieldMessage } from "@/lib/error-messages";
import { keysCopy } from "./keys.copy";

interface CreateKeyDialogProps {
  onClose: () => void;
  onCreated: () => void;
}

export function CreateKeyDialog({ onClose, onCreated }: CreateKeyDialogProps) {
  const copy = keysCopy.createDialog;
  const nameId = useId();
  const errorId = useId();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<ApiKeyWithSecret | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  // The name the current attempt sent, and its Idempotency-Key.
  const attempt = useRef<{ name: string; key: string } | null>(null);

  // Another name is another request: with the old key, the API returns the first key, old name included.
  function attemptKeyFor(keyName: string): string {
    if (attempt.current?.name !== keyName) attempt.current = { name: keyName, key: crypto.randomUUID() };
    return attempt.current.key;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setNameError(undefined);
    setFormError(null);
    try {
      setCreated(await createKey(name, attemptKeyFor(name)));
      onCreated();
    } catch (error) {
      // A definite answer from the server ends the attempt. The key is kept
      // only when we can't tell whether the request arrived, so that a retry
      // can't create a second key.
      const lost = error instanceof ApiError && error.code === "network";
      if (!lost) attempt.current = null;

      const field = error instanceof ApiError ? fieldMessage(error.fields.name) : undefined;
      if (field) setNameError(field);
      else setFormError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <Dialog open onOpenChange={onClose} title={copy.createdTitle} description={copy.createdDescription}>
        <div className="space-y-2">
          <p className="text-sm font-medium">{copy.secretLabel}</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 select-all break-all rounded-control bg-muted px-3 py-2 font-mono text-xs">
              {created.secret}
            </code>
            <CopyButton
              value={created.secret}
              label={copy.copy}
              copiedLabel={copy.copied}
              onCopyFailed={() => setCopyError(copy.copyFailed)}
            />
          </div>
          <FormError message={copyError} />
        </div>
        <DialogFooter>
          <Button onClick={onClose}>{copy.done}</Button>
        </DialogFooter>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={onClose} title={copy.title} description={copy.description} busy={submitting}>
      <form noValidate onSubmit={(event) => void submit(event)} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={nameId}>{copy.nameLabel}</Label>
          <Input
            id={nameId}
            value={name}
            placeholder={copy.namePlaceholder}
            autoComplete="off"
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? errorId : undefined}
            onChange={(event) => setName(event.target.value)}
          />
          <FormError id={errorId} message={nameError ?? null} />
        </div>
        <FormError message={formError} />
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
