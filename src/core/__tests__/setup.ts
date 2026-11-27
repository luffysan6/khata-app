import { vi } from 'vitest';

vi.mock('expo-sqlite', () => ({
  openDatabaseSync: () => ({
    execSync: () => undefined,
  }),
}));

vi.mock('drizzle-orm/expo-sqlite/migrator', () => ({
  migrate: async () => undefined,
  useMigrations: () => ({ success: true }),
}));
