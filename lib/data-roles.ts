/** Who is requesting the data (shown on the form and in the admin list). */
export const ROLES = [
  { value: 'student', label: 'Student' },
  { value: 'researcher', label: 'Researcher or academic' },
  { value: 'journalist', label: 'Journalist' },
  { value: 'educator', label: 'Teacher or educator' },
  { value: 'ngo', label: 'NGO or civil society' },
  { value: 'government', label: 'Government or international organisation' },
  { value: 'developer', label: 'Developer or data analyst' },
  { value: 'other', label: 'Other' },
] as const;
