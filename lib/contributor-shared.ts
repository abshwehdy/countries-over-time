/** Shared by the dashboard's server pages and the (client) contributor form. */
export type ContributionInput = { kind: 'site' | 'online' | 'offline'; description: string; description_ar: string; event_id: string; url: string; month: string };
export const emptyContribution = (): ContributionInput => ({ kind: 'site', description: '', description_ar: '', event_id: '', url: '', month: '' });
