import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { TeamMemberEditView } from "~/domains/team/TeamMemberEditView";

export function meta() {
  return buildAdminSeoMeta("Edit Team Member");
}

export default function AdminTeamMemberEditRoute() {
  return <TeamMemberEditView />;
}
