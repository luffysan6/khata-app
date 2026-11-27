export function openDatabaseSync() {
  return {
    execSync: () => undefined,
  };
}
