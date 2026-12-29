import { buildAdminSeoMeta } from "~/core/seo/buildMeta";
import { AccountingLedgerView } from "~/domains/accounting/AccountingLedgerView";

export function meta() {
  return buildAdminSeoMeta("Double-Entry Accounting");
}

export default function AdminAccountingRoute() {
  return <AccountingLedgerView />;
}
