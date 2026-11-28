import type { ReactNode } from 'react';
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

export type ModuleBannerSlot = 'capture.top' | 'ledger.top';

export interface ModuleBannerContributor {
  id: string;
  slot: ModuleBannerSlot;
  order: number;
  render: () => ReactNode;
}

export interface ModuleQuickAction {
  id: string;
  title: string;
  icon: string;
  route: string;
  params?: Record<string, string>;
  order: number;
}

export interface ForegroundResumeContext {
  elapsedMs: number;
  cold: boolean;
  refreshDue: boolean;
  navigate: (route: string) => void;
}

export interface NotificationResponseLike {
  actionIdentifier: string;
  userText?: string;
  data?: Record<string, unknown>;
}

export type SeedContributor = (db: unknown) => Promise<void> | void;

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
  clearRows: (tx: unknown) => void | Promise<void>;
  restoreRows: (tx: unknown, rows: unknown[]) => void | Promise<void>;
}

export interface ModuleManifest {
  id: string;
  name: string;
  routes?: ModuleRouteDefinition[];
  tabs?: ModuleTabDefinition[];
  settingsSections?: ModuleSettingsSection[];
  bannerContributors?: ModuleBannerContributor[];
  quickActions?: ModuleQuickAction[];
  onAppReady?: () => Promise<void> | void;
  onForegroundResume?: (ctx: ForegroundResumeContext) => Promise<void> | void;
  onNotificationResponse?: (
    response: NotificationResponseLike,
    navigate: (route: string) => void
  ) => Promise<boolean> | boolean;
  seed?: SeedContributor;
  onEvent?: Partial<{ [K in AppEventName]: AppEventHandler<K> }>;
  notificationSummaryContributor?: NotificationSummaryContributor;
  backupTables?: BackupTableContributor[];
  parserRules?: ParserRuleContributor[];
}

/**
 * Central registry where feature modules register routes, tabs, banners, lifecycle hooks,
 * backup tables, parser rules, seeds, and event handlers.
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

  getBannerContributors(slot: ModuleBannerSlot): ModuleBannerContributor[] {
    return this.getAll()
      .flatMap((mod) => mod.bannerContributors ?? [])
      .filter((item) => item.slot === slot)
      .sort((a, b) => a.order - b.order);
  }

  getQuickActions(): ModuleQuickAction[] {
    return this.getAll()
      .flatMap((mod) => mod.quickActions ?? [])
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

  async runSeedContributors(db: unknown): Promise<void> {
    for (const mod of this.modules.values()) {
      if (mod.seed) {
        await mod.seed(db);
      }
    }
  }

  async runAppReadyHooks(onError?: (moduleId: string, err: unknown) => void): Promise<void> {
    for (const mod of this.modules.values()) {
      if (!mod.onAppReady) {
        continue;
      }
      try {
        await mod.onAppReady();
      } catch (err: unknown) {
        onError?.(mod.id, err);
      }
    }
  }

  async runForegroundResumeHooks(
    ctx: ForegroundResumeContext,
    onError?: (moduleId: string, err: unknown) => void
  ): Promise<void> {
    for (const mod of this.modules.values()) {
      if (!mod.onForegroundResume) {
        continue;
      }
      try {
        await mod.onForegroundResume(ctx);
      } catch (err: unknown) {
        onError?.(mod.id, err);
      }
    }
  }

  async dispatchNotificationResponse(
    response: NotificationResponseLike,
    navigate: (route: string) => void
  ): Promise<boolean> {
    for (const mod of this.modules.values()) {
      if (!mod.onNotificationResponse) {
        continue;
      }
      const handled = await mod.onNotificationResponse(response, navigate);
      if (handled) {
        return true;
      }
    }
    return false;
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
