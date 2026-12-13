import { PlusIcon, SearchIcon } from "lucide-react";
import { useState } from "react";
import type { ApiKey } from "@/api/types";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, FormError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-session";
import { CreateKeyDialog } from "./create-key-dialog";
import { EditKeyDialog } from "./edit-key-dialog";
import { keysCopy } from "./keys.copy";
import { KeysTable } from "./keys-table";
import { RevokeKeyDialog } from "./revoke-key-dialog";
import { useKeys } from "./use-keys";

// Contract: `search` maxLength 40. No key name is longer, so a longer search can't match.
const SEARCH_MAX_LENGTH = 40;

export function KeysPage() {
  const { permissions } = useSession();
  const [search, setSearch] = useState("");
  const { state, reload, loadMore, replaceKey } = useKeys(search);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ApiKey | null>(null);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);

  return (
    <>
      <PageHeader
        title={keysCopy.title}
        description={keysCopy.description}
        action={
          permissions.keys_create ? (
            <Button onClick={() => setCreating(true)}>
              <PlusIcon aria-hidden="true" />
              {keysCopy.create}
            </Button>
          ) : null
        }
      />

      <div className="relative mb-4 max-w-sm">
        <SearchIcon
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          className="pl-9"
          aria-label={keysCopy.searchLabel}
          placeholder={keysCopy.searchPlaceholder}
          maxLength={SEARCH_MAX_LENGTH}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {state.status === "loading" ? <TableSkeleton label={keysCopy.loading} /> : null}

      {state.status === "error" ? (
        <ErrorState message={state.message} retryLabel={keysCopy.retry} onRetry={reload} />
      ) : null}

      {state.status === "ready" && state.items.length === 0 ? (
        search ? (
          <EmptyState title={keysCopy.noMatches(search)} description={keysCopy.noMatchesHint} />
        ) : (
          <EmptyState title={keysCopy.empty.title} description={keysCopy.empty.description} />
        )
      ) : null}

      {state.status === "ready" && state.items.length > 0 ? (
        <>
          <KeysTable
            keys={state.items}
            canEdit={permissions.keys_update}
            canRevoke={permissions.keys_revoke}
            onEdit={setEditing}
            onRevoke={setRevoking}
          />
          {state.nextCursor ? (
            <div className="mt-4 flex flex-col items-center gap-2 text-center">
              <FormError message={state.loadMoreError} />
              <Button variant="outline" disabled={state.loadingMore} onClick={loadMore}>
                {keysCopy.loadMore}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}

      {creating ? <CreateKeyDialog onClose={() => setCreating(false)} onCreated={reload} /> : null}
      {editing ? (
        <EditKeyDialog key={editing.id} apiKey={editing} onClose={() => setEditing(null)} onSaved={replaceKey} />
      ) : null}
      {revoking ? (
        <RevokeKeyDialog key={revoking.id} apiKey={revoking} onClose={() => setRevoking(null)} onRevoked={replaceKey} />
      ) : null}
    </>
  );
}
