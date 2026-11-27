export interface DiagnosticEntry {
  timestamp: number;
  scope: string;
  message: string;
}

const MAX_ENTRIES = 50;
const entries: DiagnosticEntry[] = [];

/**
 * Formats an unknown error cleanly and records it into a local-only ring buffer
 * so user-facing or background failures are never silently swallowed.
 */
export function recordDiagnostic(scope: string, error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unexpected error';

  entries.push({
    timestamp: Date.now(),
    scope,
    message,
  });

  if (entries.length > MAX_ENTRIES) {
    entries.splice(0, entries.length - MAX_ENTRIES);
  }

  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[ledger:${scope}] ${message}`);
  }

  return message;
}

export function getRecentDiagnostics(): readonly DiagnosticEntry[] {
  return [...entries];
}

export function clearDiagnostics(): void {
  entries.length = 0;
}
