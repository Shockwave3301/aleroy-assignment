import type { ApiKey } from "@/api/types";
import { brand } from "@/brands";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, Td, Th } from "@/components/ui/table";
import { formatDate } from "@/lib/dates";
import { formatNanoUsd } from "@/lib/money";
import { keysCopy } from "./keys.copy";

interface KeysTableProps {
  keys: ApiKey[];
  canEdit: boolean;
  canRevoke: boolean;
  onEdit: (key: ApiKey) => void;
  onRevoke: (key: ApiKey) => void;
}

export function KeysTable({ keys, canEdit, canRevoke, onEdit, onRevoke }: KeysTableProps) {
  const { columns } = keysCopy;
  const showActions = canEdit || canRevoke;
  const showSpend = brand.features.spendLimits;

  return (
    <Table>
      <thead>
        <tr>
          <Th>{columns.name}</Th>
          <Th>{columns.key}</Th>
          <Th>{columns.createdBy}</Th>
          <Th>{columns.created}</Th>
          <Th>{columns.lastUsed}</Th>
          {showSpend ? (
            <>
              <Th className="text-right">{columns.spent}</Th>
              <Th className="text-right">{columns.limit}</Th>
            </>
          ) : null}
          <Th>{columns.status}</Th>
          {showActions ? <Th className="text-right">{columns.actions}</Th> : null}
        </tr>
      </thead>
      <tbody>
        {keys.map((key) => (
          <tr key={key.id}>
            <Td className="max-w-56 truncate font-medium">{key.name}</Td>
            <Td className="whitespace-nowrap font-mono text-xs text-muted-foreground">{key.prefix}…</Td>
            <Td className="whitespace-nowrap">{key.created_by.name}</Td>
            <Td className="whitespace-nowrap">{formatDate(key.created_at)}</Td>
            <Td className="whitespace-nowrap">
              {key.last_used_at ? formatDate(key.last_used_at) : keysCopy.neverUsed}
            </Td>
            {showSpend ? <SpendCells apiKey={key} /> : null}
            <Td>
              <Badge tone={key.status === "active" ? "success" : "neutral"}>{keysCopy.status[key.status]}</Badge>
            </Td>
            {showActions ? (
              <Td className="whitespace-nowrap text-right">
                {key.status === "active" ? (
                  <KeyActions
                    apiKey={key}
                    canEdit={canEdit}
                    canRevoke={canRevoke}
                    onEdit={onEdit}
                    onRevoke={onRevoke}
                  />
                ) : null}
              </Td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function SpendCells({ apiKey }: { apiKey: ApiKey }) {
  return (
    <>
      <Td className="whitespace-nowrap text-right tabular-nums">{formatNanoUsd(apiKey.spent_this_month_nano)}</Td>
      <Td className="whitespace-nowrap text-right tabular-nums">
        {apiKey.monthly_limit_nano ? formatNanoUsd(apiKey.monthly_limit_nano) : keysCopy.noLimit}
      </Td>
    </>
  );
}

interface KeyActionsProps {
  apiKey: ApiKey;
  canEdit: boolean;
  canRevoke: boolean;
  onEdit: (key: ApiKey) => void;
  onRevoke: (key: ApiKey) => void;
}

function KeyActions({ apiKey, canEdit, canRevoke, onEdit, onRevoke }: KeyActionsProps) {
  return (
    <>
      {canEdit ? (
        <Button
          variant="ghost"
          size="sm"
          aria-label={keysCopy.editLabel(apiKey.name)}
          onClick={() => onEdit(apiKey)}
        >
          {keysCopy.edit}
        </Button>
      ) : null}
      {canRevoke ? (
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive"
          aria-label={keysCopy.revokeLabel(apiKey.name)}
          onClick={() => onRevoke(apiKey)}
        >
          {keysCopy.revoke}
        </Button>
      ) : null}
    </>
  );
}
