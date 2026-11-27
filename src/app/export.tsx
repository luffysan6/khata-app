import { ExportImportScreen } from '@/modules/export';
import { AppLockGate } from '@/modules/settings';

export default function ExportRoute() {
  return (
    <AppLockGate>
      <ExportImportScreen />
    </AppLockGate>
  );
}
