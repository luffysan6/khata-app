let suppressCount = 0;

/**
 * Temporarily prevents AppState return-from-background from resetting /capture
 * while native modals (camera, photo library, document picker, biometric prompt) are open.
 */
export async function withWarmResetSuppressed<T>(fn: () => Promise<T>): Promise<T> {
  suppressCount += 1;
  try {
    return await fn();
  } finally {
    // Keep suppressed briefly across Android Activity resume callback delivery.
    setTimeout(() => {
      suppressCount = Math.max(0, suppressCount - 1);
    }, 600);
  }
}

export function isWarmResetSuppressed(): boolean {
  return suppressCount > 0;
}
