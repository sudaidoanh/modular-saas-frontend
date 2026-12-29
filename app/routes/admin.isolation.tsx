import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { IsolationProofView } from "~/domains/isolation/IsolationProofView";

export function meta() {
  return buildAdminSeoMeta("3-Layer Isolation Proof");
}

export default function AdminIsolationRoute() {
  return <IsolationProofView />;
}
