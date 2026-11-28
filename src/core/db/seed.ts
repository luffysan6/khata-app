import { moduleRegistry } from '../registry';
import type { AppDatabase } from './client';

/**
 * Runs idempotent module seed contributors on first launch.
 */
export async function seedIfEmpty(db: AppDatabase): Promise<void> {
  await moduleRegistry.runSeedContributors(db);
}
