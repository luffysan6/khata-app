import { moduleRegistry, type ModuleManifest } from '@/core';
import { accountsModuleManifest } from '@/modules/accounts';
import { budgetsModuleManifest } from '@/modules/budgets';
import { captureModuleManifest } from '@/modules/capture';
import { categoriesModuleManifest } from '@/modules/categories';
import { exportModuleManifest } from '@/modules/export';
import { importerModuleManifest } from '@/modules/importer';
import { insightsModuleManifest } from '@/modules/insights';
import { notificationModuleManifest } from '@/modules/notification';
import { parserModuleManifest } from '@/modules/parser';
import { recurringModuleManifest } from '@/modules/recurring';
import { settingsModuleManifest } from '@/modules/settings';
import { splitsModuleManifest } from '@/modules/splits';
import { tagsModuleManifest } from '@/modules/tags';
import { transactionsModuleManifest } from '@/modules/transactions';

export const MODULE_MANIFESTS: readonly ModuleManifest[] = [
  settingsModuleManifest,
  accountsModuleManifest,
  categoriesModuleManifest,
  transactionsModuleManifest,
  budgetsModuleManifest,
  recurringModuleManifest,
  tagsModuleManifest,
  splitsModuleManifest,
  insightsModuleManifest,
  exportModuleManifest,
  importerModuleManifest,
  parserModuleManifest,
  notificationModuleManifest,
  captureModuleManifest,
];

/**
 * Registers all active feature modules into the central ModuleRegistry idempotently
 * and wires their EventBus handlers.
 */
export function registerModules(): () => void {
  for (const manifest of MODULE_MANIFESTS) {
    if (!moduleRegistry.get(manifest.id)) {
      moduleRegistry.register(manifest);
    }
  }
  return moduleRegistry.wireEvents();
}
