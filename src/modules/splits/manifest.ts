import type { ModuleManifest } from '@/core';
import { splitsBackupContributors } from './service';

export const splitsModuleManifest: ModuleManifest = {
  id: 'splits',
  name: 'Splits',
  backupTables: splitsBackupContributors,
};
