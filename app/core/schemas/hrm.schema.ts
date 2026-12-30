import { z } from "zod";

export const EmployeeSchema = z.object({
  id: z.string(),
  branch_id: z.string(),
  branch_name: z.string(),
  employee_code: z.string(),
  full_name: z.string(),
  email: z.string(),
  department: z.string(),
  job_title: z.string(),
  monthly_salary_cents: z.number(),
  status: z.string(),
  version_lock: z.number().int().optional().default(1),
  hired_at: z.string(),
});
export type Employee = z.infer<typeof EmployeeSchema>;
export const EmployeeListSchema = z.array(EmployeeSchema);

export const PayrollRunSchema = z.object({
  id: z.string(),
  branch_id: z.string(),
  branch_name: z.string(),
  pay_month: z.string(),
  employee_count: z.number(),
  total_salary_cents: z.number(),
  journal_entry_id: z.string(),
  entry_number: z.string().optional().default(""),
  status: z.string(),
  run_by_email: z.string(),
  created_at: z.string(),
});
export type PayrollRun = z.infer<typeof PayrollRunSchema>;
export const PayrollRunListSchema = z.array(PayrollRunSchema);
