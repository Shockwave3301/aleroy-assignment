import type { ApiKey } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, Td, Th } from "@/components/ui/table";
import { formatDate } from "@/lib/dates";
import { keysCopy } from "./keys.copy";

interface KeysTableProps {
  keys: ApiKey[];
  canRename: boolean;
  canRevoke: boolean;
  onRename: (key: ApiKey) => void;
  onRevoke: (key: ApiKey) => void;
}

export function KeysTable({ keys, canRename, canRevoke, onRename, onRevoke }: KeysTableProps) {
  const { columns } = keysCopy;
  const showActions = canRename || canRevoke;

  return (
    <Table>
      <thead>
        <tr>
          <Th>{columns.name}</Th>
          <Th>{columns.key}</Th>
          <Th>{columns.createdBy}</Th>
          <Th>{columns.created}</Th>
          <Th>{columns.lastUsed}</Th>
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
            <Td>
              <Badge tone={key.status === "active" ? "success" : "neutral"}>{keysCopy.status[key.status]}</Badge>
            </Td>
            {showActions ? (
              <Td className="whitespace-nowrap text-right">
                {key.status === "active" ? (
                  <KeyActions
                    apiKey={key}
                    canRename={canRename}
                    canRevoke={canRevoke}
                    onRename={onRename}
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

interface KeyActionsProps {
  apiKey: ApiKey;
  canRename: boolean;
  canRevoke: boolean;
  onRename: (key: ApiKey) => void;
  onRevoke: (key: ApiKey) => void;
}

function KeyActions({ apiKey, canRename, canRevoke, onRename, onRevoke }: KeyActionsProps) {
  return (
    <>
      {canRename ? (
        <Button
          variant="ghost"
          size="sm"
          aria-label={keysCopy.renameLabel(apiKey.name)}
          onClick={() => onRename(apiKey)}
        >
          {keysCopy.rename}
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
