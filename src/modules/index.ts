import { moduleRegistry } from '@/core';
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

let registered = false;

/**
 * Registers all active feature modules into the central ModuleRegistry.
 * Adding or removing a module takes one import + register call here.
 */
export function registerModules(): () => void {
  if (!registered) {
    moduleRegistry.register(accountsModuleManifest);
    moduleRegistry.register(categoriesModuleManifest);
    moduleRegistry.register(transactionsModuleManifest);
    moduleRegistry.register(budgetsModuleManifest);
    moduleRegistry.register(recurringModuleManifest);
    moduleRegistry.register(tagsModuleManifest);
    moduleRegistry.register(splitsModuleManifest);
    moduleRegistry.register(insightsModuleManifest);
    moduleRegistry.register(exportModuleManifest);
    moduleRegistry.register(importerModuleManifest);
    moduleRegistry.register(captureModuleManifest);
    moduleRegistry.register(parserModuleManifest);
    moduleRegistry.register(notificationModuleManifest);
    moduleRegistry.register(settingsModuleManifest);
    registered = true;
  }
  return moduleRegistry.wireEvents();
}
