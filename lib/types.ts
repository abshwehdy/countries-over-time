export type DatePrecision = 'exact' | 'month' | 'year' | 'approximate';
export type EventStatus = 'draft' | 'published' | 'archived';
export type VerificationStatus = 'verified' | 'needs_review' | 'placeholder';
export type ResourceType = 'academic' | 'news' | 'official' | 'un' | 'book' | 'archive' | 'multimedia' | 'other';

export const RESOURCE_TYPES: { value: ResourceType; label: string }[] = [
  { value: 'academic', label: 'Academic' },
  { value: 'news', label: 'News' },
  { value: 'official', label: 'Official document' },
  { value: 'un', label: 'UN document' },
  { value: 'book', label: 'Book' },
  { value: 'archive', label: 'Archive' },
  { value: 'multimedia', label: 'Multimedia' },
  { value: 'other', label: 'Other' },
];

export const DATE_PRECISIONS: { value: DatePrecision; label: string }[] = [
  { value: 'exact', label: 'Exact date' },
  { value: 'month', label: 'Month and year' },
  { value: 'year', label: 'Year only' },
  { value: 'approximate', label: 'Approximate date' },
];

export const VERIFICATION: Record<VerificationStatus, string> = {
  verified: 'Verified',
  needs_review: 'Needs review',
  placeholder: 'Placeholder',
};

export interface Period {
  id: string;
  slug?: string;
  name: string;
  start_year: number;
  end_year: number | null;
  description: string | null;
  color: string | null;
  display_order: number;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
}

export interface Actor {
  id: string;
  slug?: string;
  name: string;
  description?: string | null;
}

export interface Resource {
  id?: string;
  title: string;
  url: string;
  resource_type: ResourceType;
  publisher: string | null;
  publication_date: string | null;
}

export interface TimelineEvent {
  id: string;
  slug?: string;
  title: string;
  event_date: string; // YYYY-MM-DD
  date_precision: DatePrecision;
  date_label: string | null;
  short_description: string | null;
  full_description: string | null;
  contested_notes: string | null;
  period_id: string | null;
  category_id: string | null;
  location: string | null;
  tags: string[];
  image_url: string | null;
  image_caption: string | null;
  image_attribution: string | null;
  verification_status: VerificationStatus;
  is_demo: boolean;
  is_featured: boolean;
  status: EventStatus;
  created_at: string;
  updated_at: string;
  actors: Actor[];
  resources: Resource[];
}

export interface ArchiveData {
  events: TimelineEvent[];
  periods: Period[];
  categories: Category[];
  source: 'supabase' | 'demo';
}
