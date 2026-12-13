import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useResetAfter } from "@/hooks/use-reset-after";

interface CopyButtonProps {
  value: string;
  label: string;
  copiedLabel: string;
  /** The browser refused the clipboard: no permission, or the page is not secure. */
  onCopyFailed: () => void;
}

export function CopyButton({ value, label, copiedLabel, onCopyFailed }: CopyButtonProps) {
  const [copied, markCopied] = useResetAfter(2000);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      onCopyFailed();
      return;
    }
    markCopied();
  }

  return (
    <Button variant="outline" size="sm" onClick={() => void copy()}>
      {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </Button>
  );
}
