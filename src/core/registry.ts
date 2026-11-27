import { AppEventHandler, AppEventMap, AppEventName, EventBus, eventBus } from './event-bus';

export interface ModuleRouteDefinition {
  path: string;
  title: string;
}

export interface ModuleTabDefinition {
  id: string;
  label: string;
  route: string;
  order: number;
  icon: string;
}

export interface ModuleSettingsSection {
  id: string;
  title: string;
  subtitle?: string;
  route: string;
  order: number;
}

export type NotificationSummaryContributor = () => Promise<string | null> | string | null;

export interface ParserRuleContributor {
  id: string;
  apply: (draft: never, context: never) => unknown;
}

export interface BackupTableContributor {
  key: string;
  order: number;
  exportRows: () => Promise<unknown[]>;
  validateRows: (
    rows: unknown[],
    coreIds: { accountIds: ReadonlySet<string>; categoryIds: ReadonlySet<string>; transactionIds: ReadonlySet<string> }
  ) => { ok: true; data: unknown[] } | { ok: false; error: string };
  clearRows: (tx: unknown) => Promise<void>;
  restoreRows: (tx: unknown, rows: unknown[]) => Promise<void>;
}

export interface ModuleManifest {
  id: string;
  name: string;
  routes?: ModuleRouteDefinition[];
  tabs?: ModuleTabDefinition[];
  settingsSections?: ModuleSettingsSection[];
  onEvent?: Partial<{ [K in AppEventName]: AppEventHandler<K> }>;
  notificationSummaryContributor?: NotificationSummaryContributor;
  backupTables?: BackupTableContributor[];
  parserRules?: ParserRuleContributor[];
}

/**
 * Central registry where feature modules register routes, tabs, settings, backup tables, and event handlers.
 * Adding or removing a module requires only registering or removing it in one place.
 */
export class ModuleRegistry {
  private modules = new Map<string, ModuleManifest>();

  register(manifest: ModuleManifest): void {
    if (this.modules.has(manifest.id)) {
      throw new Error(`Module "${manifest.id}" is already registered`);
    }
    this.modules.set(manifest.id, manifest);
  }

  getAll(): ModuleManifest[] {
    return Array.from(this.modules.values());
  }

  get(id: string): ModuleManifest | undefined {
    return this.modules.get(id);
  }

  getTabs(): ModuleTabDefinition[] {
    return this.getAll()
      .flatMap((mod) => mod.tabs ?? [])
      .sort((a, b) => a.order - b.order);
  }

  getSettingsSections(): ModuleSettingsSection[] {
    return this.getAll()
      .flatMap((mod) => mod.settingsSections ?? [])
      .sort((a, b) => a.order - b.order);
  }

  getNotificationSummaryContributors(): NotificationSummaryContributor[] {
    return this.getAll()
      .map((mod) => mod.notificationSummaryContributor)
      .filter((fn): fn is NotificationSummaryContributor => typeof fn === 'function');
  }

  getBackupTableContributors(): BackupTableContributor[] {
    return this.getAll()
      .flatMap((mod) => mod.backupTables ?? [])
      .sort((a, b) => a.order - b.order);
  }

  getParserRuleContributors(): ParserRuleContributor[] {
    return this.getAll().flatMap((mod) => mod.parserRules ?? []);
  }

  wireEvents(bus: EventBus = eventBus): () => void {
    const unsubscribers: Array<() => void> = [];

    for (const mod of this.modules.values()) {
      if (!mod.onEvent) {
        continue;
      }
      for (const [eventName, handler] of Object.entries(mod.onEvent)) {
        if (!handler) {
          continue;
        }
        const key = eventName as AppEventName;
        const unsub = bus.on(key, handler as AppEventHandler<typeof key>);
        unsubscribers.push(unsub);
      }
    }

    return () => {
      for (const unsub of unsubscribers) {
        unsub();
      }
    };
  }

  clear(): void {
    this.modules.clear();
  }
}

export const moduleRegistry = new ModuleRegistry();
export type { AppEventMap };
