import { z } from "zod";

export const JournalEntrySchema = z.object({
  id: z.string(),
  entry_number: z.string(),
  reference_type: z.string(),
  description: z.string(),
  entry_date: z.string(),
  branch_id: z.string().nullable().optional(),
  branch_name: z.string().nullable().optional().default(null),
  total_debit_cents: z.number(),
  total_credit_cents: z.number(),
});
export type JournalEntry = z.infer<typeof JournalEntrySchema>;
export const JournalEntryListSchema = z.array(JournalEntrySchema);

export const TrialBalanceSchema = z.object({
  balanced: z.boolean(),
  total_debit_cents: z.number(),
  total_credit_cents: z.number(),
  trial_balance: z.array(
    z.object({
      code: z.string(),
      name: z.string(),
      account_type: z.string(),
      total_debit_cents: z.number(),
      total_credit_cents: z.number(),
      net_balance_cents: z.number(),
    })
  ),
  recent_entries: z.array(JournalEntrySchema),
});
export type TrialBalance = z.infer<typeof TrialBalanceSchema>;

export const StatementAccountLineSchema = z.object({
  code: z.string(),
  name: z.string(),
  account_type: z.string(),
  debit_cents: z.number(),
  credit_cents: z.number(),
  balance_cents: z.number(),
});
export type StatementAccountLine = z.infer<typeof StatementAccountLineSchema>;

export const FinancialStatementsSchema = z.object({
  branch_id: z.string().nullable(),
  date_from: z.string().nullable(),
  date_to: z.string().nullable(),
  profit_and_loss: z.object({
    revenue_accounts: z.array(StatementAccountLineSchema),
    expense_accounts: z.array(StatementAccountLineSchema),
    total_revenue_cents: z.number(),
    total_expense_cents: z.number(),
    net_income_cents: z.number(),
  }),
  balance_sheet: z.object({
    asset_accounts: z.array(StatementAccountLineSchema),
    liability_accounts: z.array(StatementAccountLineSchema),
    equity_accounts: z.array(StatementAccountLineSchema),
    total_assets_cents: z.number(),
    total_liabilities_cents: z.number(),
    total_equity_cents: z.number(),
    net_income_cents: z.number(),
    total_equity_plus_net_income_cents: z.number(),
    balanced: z.boolean(),
  }),
});
export type FinancialStatements = z.infer<typeof FinancialStatementsSchema>;

export const AccountingPeriodLockSchema = z.object({
  id: z.string(),
  period_month: z.string(),
  locked_by_email: z.string(),
  locked_at: z.string(),
});
export type AccountingPeriodLock = z.infer<typeof AccountingPeriodLockSchema>;
export const AccountingPeriodLockListSchema = z.array(AccountingPeriodLockSchema);
