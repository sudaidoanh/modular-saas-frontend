import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { TeamAdminView } from "~/domains/team/TeamAdminView";

export function meta() {
  return buildAdminSeoMeta("Team & Access");
}

export default function AdminTeamRoute() {
  return <TeamAdminView />;
}
