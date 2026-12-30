import { z } from "zod";

export const TranslationsMapSchema = z
  .record(z.string(), z.record(z.string(), z.string()))
  .optional()
  .default({});
export type TranslationsMap = Record<string, Record<string, string>>;

export const MembershipSchema = z.object({
  role: z.string(),
  branch_id: z.string().nullable(),
});

export const UserInfoSchema = z.object({
  id: z.string(),
  email: z.string(),
  full_name: z.string(),
  is_platform_admin: z.boolean(),
  realm: z.enum(["platform", "tenant"]).optional(),
  memberships: z.record(MembershipSchema),
});
export type UserInfo = z.infer<typeof UserInfoSchema>;

export const LoginResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.string(),
  user: UserInfoSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const TeamMemberSchema = z.object({
  user_id: z.string(),
  email: z.string(),
  full_name: z.string(),
  role: z.string(),
  branch_id: z.string().nullable(),
  branch_name: z.string().nullable(),
  is_active: z.boolean().optional().default(true),
});
export type TeamMember = z.infer<typeof TeamMemberSchema>;
export const TeamMemberListSchema = z.array(TeamMemberSchema);
