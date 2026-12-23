// Whitelist field per resource: hanya field ini yang boleh ditulis dari panel admin.
export const RESOURCES = {
  experiences: {
    model: 'experience',
    fields: ['company', 'roleEn', 'roleId', 'startYear', 'endYear', 'bulletsEn', 'bulletsId', 'order'],
  },
  educations: {
    model: 'education',
    fields: ['institution', 'degreeEn', 'degreeId', 'startYear', 'endYear', 'order'],
  },
  'skill-groups': {
    model: 'skillGroup',
    fields: ['nameEn', 'nameId', 'items', 'order'],
  },
  projects: {
    model: 'project',
    fields: ['titleEn', 'titleId', 'bulletsEn', 'bulletsId', 'techs', 'url', 'imageKey', 'screenshots', 'order'],
  },
  languages: {
    model: 'language',
    fields: ['nameEn', 'nameId', 'levelEn', 'levelId', 'order'],
  },
} as const;

export type ResourceName = keyof typeof RESOURCES;

export const PROFILE_FIELDS = [
  'name', 'titleEn', 'titleId', 'summaryEn', 'summaryId', 'location', 'phone', 'email',
  'linkedin', 'github', 'interestsEn', 'interestsId', 'photoKey', 'cvPdfEnKey', 'cvPdfIdKey',
] as const;

export function pick(body: Record<string, unknown>, fields: readonly string[]) {
  return Object.fromEntries(Object.entries(body ?? {}).filter(([k]) => fields.includes(k)));
}
