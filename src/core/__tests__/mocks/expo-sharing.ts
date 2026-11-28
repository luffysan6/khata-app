let lastSharedUri: string | null = null;

export async function isAvailableAsync() {
  return true;
}

export async function shareAsync(uri: string) {
  lastSharedUri = uri;
}

export function __getLastSharedUri(): string | null {
  return lastSharedUri;
}

export function __resetTestSharing(): void {
  lastSharedUri = null;
}
