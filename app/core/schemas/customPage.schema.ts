import { z } from "zod";
import { CUSTOM_PAGE_SECTION_TYPES, RESERVED_PAGE_SLUGS } from "../constants";

export const CUSTOM_PAGE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const CustomPageSectionTypeSchema = z.enum(CUSTOM_PAGE_SECTION_TYPES);
export type CustomPageSectionType = z.infer<typeof CustomPageSectionTypeSchema>;

export const CustomPageSectionItemSchema = z.object({
  title: z.string().default(""),
  title_vi: z.string().optional(),
  description: z.string().default(""),
  description_vi: z.string().optional(),
});
export type CustomPageSectionItem = z.infer<typeof CustomPageSectionItemSchema>;

export const CustomPageSectionSchema = z.object({
  id: z.string(),
  type: CustomPageSectionTypeSchema,
  heading: z.string().default(""),
  heading_vi: z.string().optional(),
  body: z.string().default(""),
  body_vi: z.string().optional(),
  cta_label: z.string().optional(),
  cta_label_vi: z.string().optional(),
  cta_href: z.string().optional(),
  category_slug: z.string().optional(),
  items: z.array(CustomPageSectionItemSchema).optional(),
});
export type CustomPageSection = z.infer<typeof CustomPageSectionSchema>;

export const CustomPageSchema = z.object({
  id: z.string(),
  slug: z
    .string()
    .regex(CUSTOM_PAGE_SLUG_REGEX)
    .refine((s) => !RESERVED_PAGE_SLUGS.has(s), { message: "Reserved page slug" }),
  title: z.string(),
  title_vi: z.string().optional(),
  subtitle: z.string().optional(),
  subtitle_vi: z.string().optional(),
  seo_title: z.string().optional(),
  seo_title_vi: z.string().optional(),
  seo_description: z.string().optional(),
  seo_description_vi: z.string().optional(),
  published: z.boolean().default(true),
  sections: z.array(CustomPageSectionSchema).default([]),
});
export type CustomPage = z.infer<typeof CustomPageSchema>;
