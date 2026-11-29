import { z } from 'zod';
import { safeUrl } from './url';

const optText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : ''));

const httpUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => safeUrl(v) !== null, { message: 'Must be a valid http(s) URL' });

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date');
const uuidOrEmpty = z.union([z.literal(''), z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'Invalid id')]);

export const resourceSchema = z.object({
  title: z.string().trim().min(1, 'Resource title is required').max(300),
  url: httpUrl,
  resource_type: z.enum(['academic', 'news', 'official', 'un', 'book', 'archive', 'multimedia', 'other']),
  publisher: optText(300),
  publication_date: z.union([z.literal(''), isoDate]).optional().transform((v) => v ?? ''),
});

export const eventSchema = z.object({
  id: uuidOrEmpty.optional().transform((v) => v ?? ''),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  event_date: isoDate,
  date_precision: z.enum(['exact', 'month', 'year', 'approximate']),
  date_label: optText(80),
  short_description: optText(600),
  full_description: optText(20000),
  contested_notes: optText(5000),
  period_id: uuidOrEmpty,
  category_id: uuidOrEmpty,
  location: optText(200),
  tags: z.array(z.string().trim().min(1).max(60)).max(30),
  actors: z.array(z.string().trim().min(1).max(200)).max(50),
  resources: z.array(resourceSchema).max(50),
  image_url: z.union([z.literal(''), httpUrl]).optional().transform((v) => v ?? ''),
  image_caption: optText(500),
  image_attribution: optText(500),
  verification_status: z.enum(['verified', 'needs_review', 'placeholder']),
  is_demo: z.boolean(),
  is_featured: z.boolean(),
  status: z.enum(['draft', 'published', 'archived']),
  editorial_notes: optText(10000),
  source_notes: optText(10000),
});
export type EventInput = z.infer<typeof eventSchema>;

export const periodSchema = z.object({
  id: uuidOrEmpty,
  name: z.string().trim().min(2).max(120),
  start_year: z.coerce.number().int().min(1).max(3000),
  end_year: z.union([z.literal(''), z.coerce.number().int().min(1).max(3000)]),
  description: optText(2000),
  color: z.union([z.literal(''), z.string().regex(/^#[0-9a-fA-F]{6}$/)]),
  display_order: z.coerce.number().int().min(0).max(1000),
});

export const categorySchema = z.object({
  id: uuidOrEmpty,
  name: z.string().trim().min(2).max(60),
  description: optText(1000),
  color: z.union([z.literal(''), z.string().regex(/^#[0-9a-fA-F]{6}$/)]),
});

export const actorSchema = z.object({
  id: uuidOrEmpty,
  name: z.string().trim().min(1).max(200),
  description: optText(2000),
});
