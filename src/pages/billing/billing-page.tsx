import { getBilling } from "@/api/account";
import type { Purchase } from "@/api/types";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { TableSkeleton } from "@/components/ui/skeleton";
import { Table, Td, Th } from "@/components/ui/table";
import { useResource } from "@/hooks/use-resource";
import { useSession } from "@/hooks/use-session";
import { formatDateTime } from "@/lib/dates";
import { formatNanoUsd } from "@/lib/money";

const copy = {
  title: "Billing",
  description: "Prepaid credits of this organization.",
  loading: "Loading billing",
  retry: "Try again",
  balance: "Credit balance",
  purchases: "Purchases",
  noPurchases: "No purchases yet",
  noAccess: {
    title: "You don't have access to billing",
    description: "Ask an owner of the organization to open this page.",
  },
  columns: { date: "Date", amount: "Amount", status: "Status" },
  status: { succeeded: "Paid", refunded: "Refunded", failed: "Failed" } satisfies Record<Purchase["status"], string>,
};

const STATUS_TONE = { succeeded: "success", refunded: "warning", failed: "danger" } as const;

export function BillingPage() {
  const { permissions } = useSession();

  if (!permissions.billing_view) {
    return (
      <>
        <PageHeader title={copy.title} description={copy.description} />
        <EmptyState title={copy.noAccess.title} description={copy.noAccess.description} />
      </>
    );
  }
  return <BillingContent />;
}

function BillingContent() {
  const billing = useResource(getBilling);

  return (
    <>
      <PageHeader title={copy.title} description={copy.description} />
      {billing.status === "loading" ? <TableSkeleton label={copy.loading} /> : null}
      {billing.status === "error" ? (
        <ErrorState message={billing.message} retryLabel={copy.retry} onRetry={billing.reload} />
      ) : null}
      {billing.status === "ready" ? (
        <>
          <div className="mb-8 max-w-xs rounded-surface border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">{copy.balance}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{formatNanoUsd(billing.data.balance_nano)}</p>
          </div>
          <h2 className="mb-3 text-sm font-semibold">{copy.purchases}</h2>
          {billing.data.purchases.length === 0 ? (
            <EmptyState title={copy.noPurchases} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>{copy.columns.date}</Th>
                  <Th className="text-right">{copy.columns.amount}</Th>
                  <Th>{copy.columns.status}</Th>
                </tr>
              </thead>
              <tbody>
                {billing.data.purchases.map((purchase) => (
                  <tr key={purchase.id}>
                    <Td className="whitespace-nowrap">{formatDateTime(purchase.created_at)}</Td>
                    <Td className="text-right tabular-nums">{formatNanoUsd(purchase.amount_nano)}</Td>
                    <Td>
                      <Badge tone={STATUS_TONE[purchase.status]}>{copy.status[purchase.status]}</Badge>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </>
      ) : null}
    </>
  );
}
