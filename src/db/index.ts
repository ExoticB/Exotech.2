import { getMemoryRepositorySingleton } from "@/db/repositories/memory-repository";
import { PostgresRepository } from "@/db/repositories/postgres-repository";
import type { PlatformRepository } from "@/db/repository";
import { getEnv } from "@/lib/env";

const globalForRepo = globalThis as typeof globalThis & {
  __exotechPostgresRepo?: PostgresRepository;
};

/**
 * Returns the active PlatformRepository:
 * - PostgresRepository (Drizzle) when DATABASE_URL is configured (e.g. Supabase).
 * - MemoryRepository singleton for zero-setup local development.
 */
export function getRepository(): PlatformRepository {
  const { databaseUrl } = getEnv();
  if (databaseUrl) {
    if (!globalForRepo.__exotechPostgresRepo) {
      globalForRepo.__exotechPostgresRepo = new PostgresRepository(databaseUrl);
    }
    return globalForRepo.__exotechPostgresRepo;
  }
  return getMemoryRepositorySingleton();
}
