import { getUsage } from "@/api/account";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { TableSkeleton } from "@/components/ui/skeleton";
import { Table, Td, Th } from "@/components/ui/table";
import { useResource } from "@/hooks/use-resource";
import { formatDate } from "@/lib/dates";
import { formatNanoUsd } from "@/lib/money";

const copy = {
  title: "Usage",
  description: "Requests and cost of the last 7 days. Days are in UTC.",
  loading: "Loading usage",
  retry: "Try again",
  total: "Total cost",
  empty: "No requests in the last 7 days",
  columns: { date: "Date", model: "Model", requests: "Requests", input: "Input tokens", output: "Output tokens", cost: "Cost" },
};

const numberFormat = new Intl.NumberFormat("en-US");

export function UsagePage() {
  const usage = useResource(getUsage);

  return (
    <>
      <PageHeader title={copy.title} description={copy.description} />
      {usage.status === "loading" ? <TableSkeleton label={copy.loading} /> : null}
      {usage.status === "error" ? (
        <ErrorState message={usage.message} retryLabel={copy.retry} onRetry={usage.reload} />
      ) : null}
      {usage.status === "ready" && usage.data.items.length === 0 ? <EmptyState title={copy.empty} /> : null}
      {usage.status === "ready" && usage.data.items.length > 0 ? (
        <>
          <p className="mb-4 text-sm">
            <span className="text-muted-foreground">{copy.total}: </span>
            <span className="font-semibold">{formatNanoUsd(usage.data.total_cost_nano)}</span>
          </p>
          <Table>
            <thead>
              <tr>
                <Th>{copy.columns.date}</Th>
                <Th>{copy.columns.model}</Th>
                <Th className="text-right">{copy.columns.requests}</Th>
                <Th className="text-right">{copy.columns.input}</Th>
                <Th className="text-right">{copy.columns.output}</Th>
                <Th className="text-right">{copy.columns.cost}</Th>
              </tr>
            </thead>
            <tbody>
              {usage.data.items.map((row) => (
                <tr key={`${row.date}-${row.model}`}>
                  <Td className="whitespace-nowrap">{formatDate(`${row.date}T00:00:00Z`)}</Td>
                  <Td className="whitespace-nowrap font-mono text-xs">{row.model}</Td>
                  <Td className="text-right tabular-nums">{numberFormat.format(row.requests)}</Td>
                  <Td className="text-right tabular-nums">{numberFormat.format(row.input_tokens)}</Td>
                  <Td className="text-right tabular-nums">{numberFormat.format(row.output_tokens)}</Td>
                  <Td className="text-right tabular-nums">{formatNanoUsd(row.cost_nano)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      ) : null}
    </>
  );
}
