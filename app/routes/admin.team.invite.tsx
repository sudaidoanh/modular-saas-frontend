import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { TeamInviteView } from "~/domains/team/TeamInviteView";

export function meta() {
  return buildAdminSeoMeta("Invite Team Member");
}

export default function AdminTeamInviteRoute() {
  return <TeamInviteView />;
}
