import { listMembers } from "@/api/account";
import { PageHeader } from "@/components/page-header";
import { ErrorState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { TableSkeleton } from "@/components/ui/skeleton";
import { Table, Td, Th } from "@/components/ui/table";
import { useResource } from "@/hooks/use-resource";
import { formatDate } from "@/lib/dates";

const copy = {
  title: "Members",
  description: "People who can open this organization in the console.",
  loading: "Loading members",
  retry: "Try again",
  columns: { name: "Name", email: "Email", role: "Role", joined: "Joined" },
};

export function MembersPage() {
  const members = useResource(listMembers);

  return (
    <>
      <PageHeader title={copy.title} description={copy.description} />
      {members.status === "loading" ? <TableSkeleton label={copy.loading} /> : null}
      {members.status === "error" ? (
        <ErrorState message={members.message} retryLabel={copy.retry} onRetry={members.reload} />
      ) : null}
      {members.status === "ready" ? (
        <Table>
          <thead>
            <tr>
              <Th>{copy.columns.name}</Th>
              <Th>{copy.columns.email}</Th>
              <Th>{copy.columns.role}</Th>
              <Th>{copy.columns.joined}</Th>
            </tr>
          </thead>
          <tbody>
            {members.data.items.map((member) => (
              <tr key={member.id}>
                <Td className="whitespace-nowrap font-medium">{member.name}</Td>
                <Td className="text-muted-foreground">{member.email}</Td>
                <Td>
                  <Badge>{member.role_label}</Badge>
                </Td>
                <Td className="whitespace-nowrap">{formatDate(member.joined_at)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : null}
    </>
  );
}
