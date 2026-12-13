import { useState } from "react";
import { revokeKey } from "@/api/keys";
import type { ApiKey } from "@/api/types";
import { FormError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/error-messages";
import { keysCopy } from "./keys.copy";

interface RevokeKeyDialogProps {
  apiKey: ApiKey;
  onClose: () => void;
  onRevoked: (key: ApiKey) => void;
}

export function RevokeKeyDialog({ apiKey, onClose, onRevoked }: RevokeKeyDialogProps) {
  const copy = keysCopy.revokeDialog;
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function revoke() {
    setSubmitting(true);
    setFormError(null);
    try {
      onRevoked(await revokeKey(apiKey.id));
      onClose();
    } catch (error) {
      setFormError(errorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={onClose}
      title={copy.title(apiKey.name)}
      description={copy.description}
      busy={submitting}
    >
      <FormError message={formError} />
      <DialogFooter>
        <Button variant="outline" disabled={submitting} onClick={onClose}>
          {copy.cancel}
        </Button>
        <Button variant="destructive" disabled={submitting} onClick={() => void revoke()}>
          {submitting ? copy.submitting : copy.submit}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
