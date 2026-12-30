import { Link } from "react-router";
import { Badge, Button, Group, Paper, Table, Text, Title } from "@mantine/core";
import { Pencil, Trash2, Users } from "lucide-react";
import { adminTeamMemberEditPath } from "~/core/constants";
import { useLocale } from "~/core/i18n/LocaleContext";
import type { TeamMember } from "~/core/schemas";
import { StatusBadge } from "~/core/ui/StatusBadge";

interface TeamMembersTableProps {
  members: TeamMember[];
  totalMembers?: number;
  branchNameById: Map<string, string>;
  currentUserId: string | undefined;
  busyUserId: string | null;
  onRequestRevoke: (member: TeamMember) => void;
}

export function TeamMembersTable({
  members,
  totalMembers,
  branchNameById,
  currentUserId,
  busyUserId,
  onRequestRevoke,
}: TeamMembersTableProps) {
  const { t } = useLocale();

  return (
    <Paper withBorder radius="md" p="lg" component="section">
      <Group justify="space-between" mb="sm">
        <Group gap="xs">
          <Users className="h-4 w-4 opacity-60" aria-hidden="true" />
          <Title order={2} size="h5">
            {t.teamTitle} ({totalMembers ?? members.length})
          </Title>
        </Group>
      </Group>

      <Table.ScrollContainer minWidth={600}>
        <Table highlightOnHover verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t.colMember}</Table.Th>
              <Table.Th>{t.colRole}</Table.Th>
              <Table.Th>{t.branchScopeBadge}</Table.Th>
              <Table.Th ta="right">{t.colActions}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {members.length === 0 ? (
              <Table.Tr>
                <Table.Td colSpan={4} ta="center" py="lg">
                  <Text size="xs" c="dimmed">
                    —
                  </Text>
                </Table.Td>
              </Table.Tr>
            ) : (
              members.map((member) => {
                const scopeLabel =
                  member.branch_name ||
                  (member.branch_id ? branchNameById.get(member.branch_id) : null) ||
                  t.teamScopeAllBranches;
                const isSelf = member.user_id === currentUserId;
                const isRowBusy = busyUserId === member.user_id;

                return (
                  <Table.Tr key={member.user_id} data-testid={`member-row-${member.user_id}`}>
                    <Table.Td>
                      <Text size="xs" fw={600}>
                        {member.full_name}
                      </Text>
                      <Text size="xs" ff="monospace" c="dimmed">
                        {member.email}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <span data-testid={`member-role-badge-${member.user_id}`}>
                        <StatusBadge value={member.role} kind="role" size="sm" />
                      </span>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        data-testid={`member-scope-badge-${member.user_id}`}
                        variant="light"
                        color="gray"
                        size="sm"
                        ff="monospace"
                      >
                        {scopeLabel}
                      </Badge>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Group justify="flex-end" gap="xs" wrap="nowrap">
                        <Button
                          component={Link}
                          to={adminTeamMemberEditPath(member.user_id)}
                          data-testid={`edit-member-${member.user_id}`}
                          variant="default"
                          size="compact-xs"
                          leftSection={<Pencil className="h-3 w-3" aria-hidden="true" />}
                        >
                          {t.editRecord}
                        </Button>
                        <Button
                          type="button"
                          data-testid={`revoke-member-${member.user_id}`}
                          variant="light"
                          color="red"
                          size="compact-xs"
                          disabled={isSelf || isRowBusy}
                          leftSection={<Trash2 className="h-3 w-3" aria-hidden="true" />}
                          onClick={() => onRequestRevoke(member)}
                        >
                          {t.teamRevoke}
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  );
}
