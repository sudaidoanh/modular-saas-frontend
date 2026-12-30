import { z } from "zod";

export const BlogPostSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  content_md: z.string(),
  seo_title: z.string(),
  seo_description: z.string(),
  cover_image_url: z.string().nullable().optional(),
  author_name: z.string(),
  is_published: z.boolean(),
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
  query_fee_cents: z.number(),
});
export type LookupPreview = z.infer<typeof LookupPreviewSchema>;

export const LookupAdminRecordSchema = z.object({
  id: z.string(),
  record_code: z.string(),
  category: z.string(),
  subject_name: z.string(),
  status_badge: z.string(),
  summary: z.string(),
  details: z.record(z.unknown()),
  query_fee_cents: z.number(),
  version_lock: z.number().int().optional().default(1),
  created_at: z.string(),
});
export type LookupAdminRecord = z.infer<typeof LookupAdminRecordSchema>;
export const LookupRecordSchema = LookupAdminRecordSchema;
export const LookupAdminRecordListSchema = z.array(LookupAdminRecordSchema);

export const JobsResponseSchema = z.object({
  cloud_provider: z.string(),
  jobs: z.array(
    z.object({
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
      created_at: z.string(),
    })
  ),
  dlq: z.object({
    "relay-fast": z.array(z.record(z.unknown())),
    "pdf-batch": z.array(z.record(z.unknown())),
  }),
});
export type JobsResponse = z.infer<typeof JobsResponseSchema>;
