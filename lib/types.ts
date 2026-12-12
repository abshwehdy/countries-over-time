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
  name_ar?: string | null;
  description_ar?: string | null;
  lang?: 'ar';
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  name_ar?: string | null;
  description_ar?: string | null;
}

export interface Actor {
  id: string;
  slug?: string;
  name: string;
  description?: string | null;
  name_ar?: string | null;
  description_ar?: string | null;
  lang?: 'ar';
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
  /** Published Arabic text, if any (from event_translations). */
  ar?: EventTranslation | null;
  /** Set on copies prepared for the Arabic site (see localizeData). */
  lang?: 'ar';
  /** Arabic site: true when the Arabic text is shown, false when the English is shown as a fallback. */
  translated?: boolean;
  /** Arabic site, translated entry: fields still shown in English because they have no Arabic yet. */
  en_fields?: string[];
  /** Arabic site: the English text, so search finds entries in either language. */
  search_extra?: string;
}

export interface EventTranslation {
  title: string;
  date_label: string | null;
  short_description: string | null;
  full_description: string | null;
  contested_notes: string | null;
  location: string | null;
  image_caption: string | null;
  updated_at: string;
}

export interface ArchiveData {
  events: TimelineEvent[];
  periods: Period[];
  categories: Category[];
  source: 'supabase' | 'demo';
}
