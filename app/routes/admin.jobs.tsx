import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { AsyncJobsView } from "~/domains/async_jobs/AsyncJobsView";

export function meta() {
  return buildAdminSeoMeta("Async Jobs & DLQ");
}

export default function AdminJobsRoute() {
  return <AsyncJobsView />;
}
