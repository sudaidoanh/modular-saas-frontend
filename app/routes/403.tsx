import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { ForbiddenView } from "~/domains/identity/ForbiddenView";

export function meta() {
  return buildAdminSeoMeta("403 — Access Denied");
}

export default function ForbiddenRoute() {
  return <ForbiddenView />;
}
