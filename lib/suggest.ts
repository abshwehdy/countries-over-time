/** Kinds of suggestion (form, emails and admin list). */
export const SUGGESTION_KINDS = [
  { value: 'correction', label: 'A correction to an existing entry', short: 'Correction' },
  { value: 'new_event', label: 'A new event to add', short: 'New event' },
  { value: 'source', label: 'A source or document', short: 'Source' },
  { value: 'other', label: 'Something else', short: 'Other' },
] as const;

export type SuggestionKind = (typeof SUGGESTION_KINDS)[number]['value'];

export const SUBMISSION_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
  { value: 'dismissed', label: 'Dismissed' },
] as const;

export const kindLabel = (v: string) => SUGGESTION_KINDS.find((k) => k.value === v)?.short ?? v;
