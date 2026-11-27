export interface TransactionEventPayload {
  id: string;
  type: 'expense' | 'income' | 'transfer';
  amountMinor: number;
  accountId: string;
  categoryId: string | null;
  note?: string;
  occurredAt: number;
}

export interface AppEventMap {
  'transaction.created': TransactionEventPayload;
  'transaction.updated': TransactionEventPayload;
  'transaction.deleted': { id: string };
  'transactions.bulkChanged': { reason: string };
  'account.updated': { id: string };
  'category.updated': { id: string };
  'budget.updated': { id: string };
  'tag.updated': { id: string };
  'settings.updated': { key: string };
  'notification.refreshRequested': { reason: string };
}

export type AppEventName = keyof AppEventMap;
export type AppEventHandler<K extends AppEventName> = (
  payload: AppEventMap[K]
) => void | Promise<void>;

/**
 * Lightweight synchronous/async in-process event bus decoupling modules.
 */
export class EventBus {
  private listeners = new Map<AppEventName, Set<AppEventHandler<never>>>();

  on<K extends AppEventName>(event: K, handler: AppEventHandler<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const typedHandler = handler as AppEventHandler<never>;
    set.add(typedHandler);

    return () => {
      set?.delete(typedHandler);
      if (set && set.size === 0) {
        this.listeners.delete(event);
      }
    };
  }

  async emit<K extends AppEventName>(event: K, payload: AppEventMap[K]): Promise<void> {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) {
      return;
    }

    const handlers = Array.from(set) as AppEventHandler<K>[];
    for (const handler of handlers) {
      await handler(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const eventBus = new EventBus();
