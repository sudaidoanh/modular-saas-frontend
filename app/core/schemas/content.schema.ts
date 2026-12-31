import { z } from "zod";
import { TranslationsMapSchema } from "./auth.schema";

export const BlogPostSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  content_md: z.string(),
  seo_title: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  seo_description: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? ""),
  cover_image_url: z.string().nullable().optional(),
  author_name: z.string(),
  is_published: z.boolean(),
  translations: TranslationsMapSchema,
  version_lock: z.number().int().optional().default(1),
  published_at: z.string(),
});
export type BlogPost = z.infer<typeof BlogPostSchema>;
export const PublicBlogPostSchema = BlogPostSchema;
export const BlogPostListSchema = z.array(BlogPostSchema);

export const LookupPreviewSchema = z.object({
  record_code: z.string(),
  category: z.string(),
  subject_name: z.string(),
  status_badge: z.string(),
  summary: z.string(),
  description: z.string().optional().default(""),
  query_fee_cents: z.number(),
  translations: TranslationsMapSchema,
});
export type LookupPreview = z.infer<typeof LookupPreviewSchema>;
export const LookupPreviewListSchema = z.array(LookupPreviewSchema);

export const LookupAdminRecordSchema = z.object({
  id: z.string(),
  record_code: z.string(),
  category: z.string(),
  subject_name: z.string(),
  status_badge: z.string(),
  summary: z.string(),
  description: z.string().optional().default(""),
  details: z.record(z.unknown()),
  query_fee_cents: z.number(),
  translations: TranslationsMapSchema,
  version_lock: z.number().int().optional().default(1),
  created_at: z.string(),
});
export type LookupAdminRecord = z.infer<typeof LookupAdminRecordSchema>;
export const LookupRecordSchema = LookupAdminRecordSchema;
export const LookupAdminRecordListSchema = z.array(LookupAdminRecordSchema);

export const AsyncJobSchema = z.object({
  id: z.string(),
  job_type: z.string(),
  status: z.string(),
  cloud_provider: z.string(),
  storage_bucket: z.string(),
  storage_key: z.string(),
  queue_lane: z.string(),
  message_id: z.string(),
  summary_json: z.record(z.unknown()),
  error_message: z.string(),
  request_id: z.string().nullable().optional().default(null),
  created_at: z.string(),
});
export type AsyncJob = z.infer<typeof AsyncJobSchema>;

export const JobsResponseSchema = z.object({
  cloud_provider: z.string(),
  jobs: z.array(AsyncJobSchema),
  dlq: z.object({
    "relay-fast": z.array(z.record(z.unknown())),
    "pdf-batch": z.array(z.record(z.unknown())),
  }),
});
export type JobsResponse = z.infer<typeof JobsResponseSchema>;
