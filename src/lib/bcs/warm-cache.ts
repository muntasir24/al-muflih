/**
 * Lightweight per-warm-instance seed & settings caches to eliminate redundant
 * Neon Postgres round-trips across repeated route transitions, while allowing
 * explicit invalidation whenever settings or resets mutate those tables.
 */

export const seededConstitutionUsers = new Set<string>();
export const seededUttoronRoutineUsers = new Set<string>();
export const seededMapUsersDay = new Map<string, string>();

export function invalidateConstitutionWarmCache(userId: string) {
  seededConstitutionUsers.delete(userId);
}

export function invalidateUttoronWarmCache(userId: string) {
  seededUttoronRoutineUsers.delete(userId);
}

export function invalidateMapsWarmCache(userId: string) {
  seededMapUsersDay.delete(userId);
}

export function invalidateAllBcsWarmCaches(userId: string) {
  seededConstitutionUsers.delete(userId);
  seededUttoronRoutineUsers.delete(userId);
  seededMapUsersDay.delete(userId);
}
