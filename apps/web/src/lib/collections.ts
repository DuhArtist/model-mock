/**
 * The four collections from the Phase 2 WordPress migration.
 * DB slugs (`value`) are stable — labels are display-only and can change.
 * Source: apps/api/scripts/collections.json (historical artifact).
 */
export const COLLECTIONS = [
  { value: 'pin-ups', label: 'Pin-ups' },
  { value: 'flower-girls', label: 'Flower Girls' },
  { value: 'subtles', label: 'Subtles' },
  { value: 'collaborative', label: 'Collaboratives' },
] as const;

export type CollectionSlug = (typeof COLLECTIONS)[number]['value'];